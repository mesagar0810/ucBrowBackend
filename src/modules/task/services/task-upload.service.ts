import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import {
  Task,
  TaskMode,
  TaskStatus,
  TaskPriority,
} from '../entities/task.entity';
import { TaskRepository } from '../repositories/task.repository';
import { Farm } from '../../farm/entities/farm.entity';
import { TaskCategory } from '../../task-category/entities/task-category.entity';
import { User } from '../../user/entities/user.entity';
import { Crop } from '../../crop/entities/crop.entity';
import { Plot } from '../../plot/entities/plot.entity';
import { ParsedTaskRow } from '../utils/csv-parser.util';
import { redisConnection } from '../../../config/redis.config';
import { ChangeLogService } from '../../changelog/services/changelog.service';
import {
  ChangeAction,
  TriggeredBy,
} from '../../changelog/entities/changelog.entity';
import { UploadStatusDto, RowError } from '../dto/upload-csv-response.dto';
import { UploadService } from '../../upload/upload.service';

// ── Resolved row: names already mapped to entity IDs ─────────────────────────
// Carried inside BullMQ job data so processBatch never re-resolves names.
export interface ResolvedTaskRow {
  farmId:        string;
  categoryId:    string;
  assigneeId:    string;
  cropId?:       string;
  plotId?:       string;
  scheduledDate: string;
  description?:  string;
  instructions?: string;
  priority?:     string;
  // Keep original names for error messages
  farmName:      string;
  categoryName:  string;
  assigneeName:  string;
}

@Injectable()
export class TaskUploadService {
  private logger = new Logger(TaskUploadService.name);

  constructor(
    @InjectRepository(Task)
    private readonly taskRepository: TaskRepository,
    private readonly em: EntityManager,
    private readonly changelogService: ChangeLogService,
    private readonly uploadService: UploadService,
  ) { }

  private normalizeLookupValue(value?: string | null): string {
    return value?.trim().toLowerCase() ?? '';
  }

  private buildLookupMap<T>(
    entities: T[],
    getKey: (entity: T) => string | undefined | null,
  ): Map<string, T[]> {
    const lookup = new Map<string, T[]>();

    for (const entity of entities) {
      const key = this.normalizeLookupValue(getKey(entity));
      if (!key) continue;
      const matches = lookup.get(key);
      if (matches) {
        matches.push(entity);
      } else {
        lookup.set(key, [entity]);
      }
    }

    return lookup;
  }

  private buildPlotLookupMap(plots: Plot[]): Map<string, Plot[]> {
    const lookup = new Map<string, Plot[]>();

    for (const plot of plots) {
      const normalizedPlotName = this.normalizeLookupValue(plot.name);
      if (!normalizedPlotName) continue;

      const key = `${plot.farm.id}::${normalizedPlotName}`;
      const matches = lookup.get(key);
      if (matches) {
        matches.push(plot);
      } else {
        lookup.set(key, [plot]);
      }
    }

    return lookup;
  }

  private resolveLookup<T>(
    lookup: Map<string, T[]>,
    value?: string,
  ): { entity?: T; ambiguous: boolean } {
    const normalizedValue = this.normalizeLookupValue(value);
    if (!normalizedValue) return { ambiguous: false };

    const matches = lookup.get(normalizedValue) ?? [];
    if (matches.length === 1) return { entity: matches[0], ambiguous: false };
    return { ambiguous: matches.length > 1 };
  }

  private resolvePlotLookup(
    lookup: Map<string, Plot[]>,
    farmId: string,
    value?: string,
  ): { entity?: Plot; ambiguous: boolean } {
    const normalizedValue = this.normalizeLookupValue(value);
    if (!normalizedValue) return { ambiguous: false };

    const matches = lookup.get(`${farmId}::${normalizedValue}`) ?? [];
    if (matches.length === 1) return { entity: matches[0], ambiguous: false };
    return { ambiguous: matches.length > 1 };
  }

  // ── OPTIMISED processBatch ────────────────────────────────────────────────
  // Receives ResolvedTaskRow[] — entity IDs already embedded.
  // No entity reload. Batch duplicate check (1 query per batch vs N queries).
  async processBatch(
    batch: ResolvedTaskRow[],
    uploadId: string,
    userId: string,
    batchStartRow: number = 0,
  ): Promise<{ created: number; updated: number; errors: number }> {
    let created = 0;
    let updated = 0;
    let errors  = 0;

    await this.em.transactional(async (em) => {
      // Fetch creator user (one query, not repeated per batch)
      const creator = await em.findOne(
        User,
        { id: userId, deletedAt: null },
        { populate: false },
      );
      if (!creator) {
        throw new NotFoundException(`Creator user with ID ${userId} not found`);
      }

      // ── Batch duplicate check (1 query for entire batch) ─────────────────
      // Build a composite key set for fast in-memory lookup after the query.
      // Key: "farmId::categoryId::date::plotId::cropId"
      const makeKey = (
        farmId: string,
        categoryId: string,
        date: string,
        plotId?: string | null,
        cropId?: string | null,
      ) => `${farmId}::${categoryId}::${date}::${plotId ?? ''}::${cropId ?? ''}`;

      // Collect all (farmId, categoryId, scheduledDate) combos in the batch
      const batchDates = batch.map((r) => new Date(r.scheduledDate));
      const batchFarmIds     = [...new Set(batch.map((r) => r.farmId))];
      const batchCategoryIds = [...new Set(batch.map((r) => r.categoryId))];

      // One IN-query for the whole batch
      const existingTasks = await em.find(
        Task,
        {
          farm:     { $in: batchFarmIds },
          category: { $in: batchCategoryIds },
          deletedAt: null,
        },
        { populate: false },
      );

      // Build in-memory lookup: composite key → existing Task
      const existingMap = new Map<string, Task>();
      for (const t of existingTasks) {
        const k = makeKey(
          (t.farm as any)?.id ?? (t as any).farm_id,
          (t.category as any)?.id ?? (t as any).category_id,
          t.scheduledDate ? t.scheduledDate.toISOString().split('T')[0] : '',
          (t.plot as any)?.id ?? (t as any).plot_id ?? null,
          (t.crop as any)?.id ?? (t as any).crop_id ?? null,
        );
        existingMap.set(k, t);
      }

      // ── Process each row using entity references (no DB lookup) ───────────
      const tasksToCreate: Task[] = [];
      const tasksToUpdate: Task[] = [];

      for (let i = 0; i < batch.length; i++) {
        const row       = batch[i];
        const rowNumber = batchStartRow + i + 1;

        // Use em.getReference() — creates a proxy, zero DB queries
        const farm     = em.getReference(Farm, row.farmId);
        const category = em.getReference(TaskCategory, row.categoryId);
        const assignee = em.getReference(User, row.assigneeId);
        const crop     = row.cropId ? em.getReference(Crop, row.cropId) : undefined;
        const plot     = row.plotId ? em.getReference(Plot, row.plotId) : undefined;

        const scheduledDate = new Date(row.scheduledDate);
        const dateStr       = scheduledDate.toISOString().split('T')[0];
        const dupKey        = makeKey(
          row.farmId,
          row.categoryId,
          dateStr,
          row.plotId ?? null,
          row.cropId ?? null,
        );

        const existingTask = existingMap.get(dupKey);

        if (existingTask) {
          // UPDATE path
          const oldData = {
            description:  existingTask.description,
            instructions: existingTask.instructions,
            priority:     existingTask.priority,
            cropId:       existingTask.crop?.id,
            plotId:       existingTask.plot?.id,
          };

          existingTask.description  = row.description || existingTask.description;
          existingTask.instructions = row.instructions || existingTask.instructions;
          existingTask.priority     = (row.priority?.toUpperCase() || existingTask.priority) as TaskPriority;
          existingTask.scheduledDate = scheduledDate;
          if (crop) existingTask.crop = crop;
          if (plot) existingTask.plot = plot;

          tasksToUpdate.push(existingTask);

          try {
            await this.changelogService.logChange({
              entityType: 'Task',
              entityId:   existingTask.id,
              action:     ChangeAction.UPDATE,
              oldData,
              newData: {
                description:  existingTask.description,
                instructions: existingTask.instructions,
                priority:     existingTask.priority,
                cropId:       existingTask.crop?.id,
                plotId:       existingTask.plot?.id,
              },
              triggeredBy: TriggeredBy.USER,
              userId,
            });
          } catch (error) {
            this.logger.error(`Failed to log task update: ${error.message}`);
          }

          updated++;
        } else {
          // CREATE path
          const task        = new Task(row.categoryName, category, creator);
          task.farm         = farm;
          task.assignee     = assignee;
          task.description  = row.description || undefined;
          task.instructions = row.instructions || undefined;
          task.priority     = (row.priority?.toUpperCase() || TaskPriority.MEDIUM) as TaskPriority;
          task.mode         = TaskMode.PUBLISHED;
          task.status       = TaskStatus.TODO;
          task.assignedAt   = new Date();
          task.scheduledDate = scheduledDate;
          if (crop) task.crop = crop;
          if (plot) task.plot = plot;

          tasksToCreate.push(task);
          created++;
        }
      }

      // Persist
      if (tasksToCreate.length > 0) await em.persistAndFlush(tasksToCreate);
      if (tasksToUpdate.length > 0) await em.flush();

      // Bulk upload changelog entry
      if (tasksToCreate.length > 0 || tasksToUpdate.length > 0) {
        try {
          await this.changelogService.logChange({
            entityType: 'Task',
            entityId:   uploadId,
            action:     ChangeAction.CREATE,
            newData: {
              created: tasksToCreate.length,
              updated: tasksToUpdate.length,
              uploadId,
            },
            triggeredBy: TriggeredBy.USER,
            userId,
            metadata: { bulkUpload: true, uploadId },
          });
        } catch (error) {
          this.logger.error(`Failed to log bulk task creation: ${error.message}`);
        }
      }

      this.logger.log(
        `Batch processed: ${created} created, ${updated} updated, ${errors} errors`,
      );
    });

    return { created, updated, errors };
  }

  async recordMultipleErrors(
    uploadId: string,
    rowNumber: number,
    errors: string[],
  ): Promise<void> {
    const key = `task-upload:${uploadId}`;
    const statusStr = await redisConnection.get(key);

    if (statusStr) {
      const status: UploadStatusDto = JSON.parse(statusStr);
      const existingErrorIndex = status.errors.findIndex(
        (e) => e.row === rowNumber,
      );

      if (existingErrorIndex >= 0) {
        status.errors[existingErrorIndex].errors.push(...errors);
      } else {
        status.errors.push({ row: rowNumber, errors });
      }

      await redisConnection.setex(key, 3600, JSON.stringify(status));
    }
  }

  async initializeUpload(
    uploadId: string,
    totalRecords: number,
    fileName: string,
    userId: string,
  ): Promise<void> {
    const status: UploadStatusDto = {
      uploadId,
      progress: 0,
      totalRecords,
      processedRecords: 0,
      errors: [],
      status: 'processing',
      fileName,
      userId,
    };

    await redisConnection.setex(
      `task-upload:${uploadId}`,
      3600,
      JSON.stringify(status),
    );
  }

  async updateProgress(
    uploadId: string,
    recordsProcessed: number,
  ): Promise<void> {
    const key = `task-upload:${uploadId}`;
    const statusStr = await redisConnection.get(key);

    if (statusStr) {
      const status: UploadStatusDto = JSON.parse(statusStr);
      status.processedRecords += recordsProcessed;
      status.progress = Math.round(
        (status.processedRecords / status.totalRecords) * 100,
      );

      if (status.processedRecords >= status.totalRecords) {
        status.status = 'completed';
        status.progress = 100;
        await this.onUploadComplete(uploadId, status);
      }

      await redisConnection.setex(key, 3600, JSON.stringify(status));
    }
  }

  private async onUploadComplete(
    uploadId: string,
    status: UploadStatusDto,
  ): Promise<void> {
    this.logger.log(
      `Upload ${uploadId} completed: ${status.processedRecords}/${status.totalRecords} records processed, ${status.errors.length} errors`,
    );
  }

  async recordError(
    uploadId: string,
    rowNumber: number,
    error: string,
  ): Promise<void> {
    const key = `task-upload:${uploadId}`;
    const statusStr = await redisConnection.get(key);

    if (statusStr) {
      const status: UploadStatusDto = JSON.parse(statusStr);
      status.errors.push({ row: rowNumber, errors: [error] });
      await redisConnection.setex(key, 3600, JSON.stringify(status));
    }
  }

  async getUploadStatus(uploadId: string): Promise<UploadStatusDto | null> {
    const key = `task-upload:${uploadId}`;
    const statusStr = await redisConnection.get(key);
    if (!statusStr) return null;
    return JSON.parse(statusStr);
  }

  // ── OPTIMISED validateEntities ────────────────────────────────────────────
  // Loads all entities ONCE, resolves names → IDs, returns ResolvedTaskRow[].
  // processBatch() never needs to reload these entities.
  async validateEntities(
    records: ParsedTaskRow[],
  ): Promise<{ valid: ResolvedTaskRow[]; errors: RowError[] }> {
    const errors: RowError[]       = [];
    const validRecords: ResolvedTaskRow[] = [];

    // Single DB pass — load all lookup entities once
    const [farms, categories, users, crops, plots] = await Promise.all([
      this.em.find(Farm, { deletedAt: null }, { populate: false }),
      this.em.find(TaskCategory, { deletedAt: null }, { populate: false }),
      this.em.find(User, { deletedAt: null }, { populate: false }),
      this.em.find(Crop, { deletedAt: null }, { populate: false }),
      this.em.find(Plot, { deletedAt: null }, { populate: ['farm'] }),
    ]);

    const farmMap     = this.buildLookupMap(farms,      (f) => f.name);
    const categoryMap = this.buildLookupMap(categories, (c) => c.name);
    const userMap     = this.buildLookupMap(users,      (u) => u.username);
    const cropMap     = this.buildLookupMap(crops,      (c) => c.name);
    const plotMap     = this.buildPlotLookupMap(plots);

    records.forEach((record, index) => {
      const rowNumber = index + 2;
      const rowErrors: string[] = [];

      const farmLookup     = this.resolveLookup(farmMap,     record.farm);
      const categoryLookup = this.resolveLookup(categoryMap, record.taskCategory);
      const userLookup     = this.resolveLookup(userMap,     record.assignee);
      const cropLookup     = this.resolveLookup(cropMap,     record.crop);
      const plotLookup     =
        record.plot && farmLookup.entity
          ? this.resolvePlotLookup(plotMap, farmLookup.entity.id, record.plot)
          : { ambiguous: false };

      if (record.farm && farmLookup.ambiguous) {
        rowErrors.push(`Farm "${record.farm}" matches multiple farms`);
      } else if (record.farm && !farmLookup.entity) {
        rowErrors.push(`Farm "${record.farm}" does not exist`);
      }

      if (record.taskCategory && categoryLookup.ambiguous) {
        rowErrors.push(`Task Category "${record.taskCategory}" matches multiple categories`);
      } else if (record.taskCategory && !categoryLookup.entity) {
        rowErrors.push(`Task Category "${record.taskCategory}" does not exist`);
      }

      if (record.assignee && userLookup.ambiguous) {
        rowErrors.push(`User "${record.assignee}" matches multiple users`);
      } else if (record.assignee && !userLookup.entity) {
        rowErrors.push(`User "${record.assignee}" does not exist`);
      }

      if (record.crop && cropLookup.ambiguous) {
        rowErrors.push(`Crop "${record.crop}" matches multiple crops`);
      } else if (record.crop && !cropLookup.entity) {
        rowErrors.push(`Crop "${record.crop}" does not exist`);
      }

      if (record.plot && farmLookup.entity && plotLookup.ambiguous) {
        rowErrors.push(
          `Plot "${record.plot}" matches multiple plots in farm "${farmLookup.entity.name}"`,
        );
      } else if (record.plot && farmLookup.entity && !plotLookup.entity) {
        rowErrors.push(
          `Plot "${record.plot}" does not exist in farm "${farmLookup.entity.name}"`,
        );
      }

      if (rowErrors.length > 0) {
        errors.push({ row: rowNumber, errors: rowErrors });
      } else {
        // Embed resolved IDs into the row — processBatch uses these directly
        validRecords.push({
          farmId:       farmLookup.entity!.id,
          categoryId:   categoryLookup.entity!.id,
          assigneeId:   userLookup.entity!.id,
          cropId:       cropLookup.entity?.id,
          plotId:       plotLookup.entity?.id,
          scheduledDate: record.scheduledDate,
          description:  record.description,
          instructions: record.instructions,
          priority:     record.priority,
          farmName:     farmLookup.entity!.name,
          categoryName: categoryLookup.entity!.name,
          assigneeName: userLookup.entity!.username,
        });
      }
    });

    return { valid: validRecords, errors };
  }

  async uploadFileToS3(
    file: Express.Multer.File,
    username: string,
  ): Promise<string> {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const folder    = `task-uploads/${username}/${timestamp}`;
      const uploaded  = await this.uploadService.uploadFile(file, folder);
      return uploaded.key;
    } catch (error) {
      this.logger.error(`Failed to upload file to S3: ${error.message}`);
      throw error;
    } 
  }
}
