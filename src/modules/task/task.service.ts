import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager, FilterQuery } from '@mikro-orm/core';
import { raw } from '@mikro-orm/postgresql';
import { TaskRepository } from './repositories/task.repository';
import { Task, TaskStatus, TaskPriority } from './entities/task.entity';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { User } from '../user/entities/user.entity';
import { TaskCategory } from '../task-category/entities/task-category.entity';
import { Farm } from '../farm/entities/farm.entity';
import { Plot } from '../plot/entities/plot.entity';
import { CropPlan } from '../crop-plan/entities/crop-plan.entity';
import { Cultivation } from '../cultivation/entities/cultivation.entity';
import { Crop } from '../crop/entities/crop.entity';
import { Activity } from '../activity/entities/activity.entity';
import { ActivityRepository } from '../activity/repositories/activity.repository';
import { ChangeLogService } from '../changelog/services/changelog.service';
import {
  ChangeAction,
  TriggeredBy,
} from '../changelog/entities/changelog.entity';
import {
  sanitizeForChangelog,
  calculateDiff,
} from '../changelog/utils/diff.util';
import { SortOrder } from '../../common/constants/sort-order.enum';
import { getEndOfToday, INDIA_TIMEZONE } from '../../common/utils/date.utils';

interface TaskFilters {
  timelineContextFrom?: string;
  timelineContextTo?: string;
  status?: TaskStatus | TaskStatus[];
  priority?: TaskPriority | TaskPriority[];
  assigneeId?: string | string[];
  farmId?: string | string[];
  plotId?: string | string[];
  categoryId?: string | string[];
  cultivationId?: string | string[];
  cropId?: string | string[];
  cropPlanId?: string | string[];
  createdFrom?: string;
  createdTo?: string;
  assignedFrom?: string;
  assignedTo?: string;
  scheduledFrom?: string;
  scheduledTo?: string;
  completedFrom?: string;
  completedTo?: string;
  cancelledFrom?: string;
  cancelledTo?: string;
}

@Injectable()
export class TaskService {
  constructor(
    @InjectRepository(Task)
    private readonly taskRepository: TaskRepository,
    @InjectRepository(Activity)
    private readonly activityRepository: ActivityRepository,
    private readonly em: EntityManager,
    private readonly changelogService: ChangeLogService,
  ) { }

  async create(createTaskDto: CreateTaskDto, currentUser: User): Promise<Task> {
    const category = await this.em.findOne(TaskCategory, {
      id: createTaskDto.categoryId,
    });
    if (!category) {
      throw new NotFoundException(
        `Task Category with ID ${createTaskDto.categoryId} not found`,
      );
    }

    // Duplicate check: farm + plot + crop + category + scheduledDate
    if (createTaskDto.scheduledDate) {
      const scheduledDate = new Date(createTaskDto.scheduledDate);
      const existingTask = await this.taskRepository.findOne(
        {
          category: createTaskDto.categoryId,
          scheduledDate,
          farm: createTaskDto.farmId ?? null,
          plot: createTaskDto.plotId ?? null,
          crop: createTaskDto.cropId ?? null,
          deletedAt: null,
        },
        {
          populate: [
            'category',
            'createdBy',
            'assignee',
            'farm',
            'plot',
            'cropPlan',
            'cultivation',
            'crop',
          ],
        },
      );

      if (existingTask) {
        const oldData = sanitizeForChangelog({ ...existingTask });

        if (createTaskDto.title !== undefined) {
          existingTask.title = createTaskDto.title;
        }
        if (createTaskDto.description !== undefined) {
          existingTask.description = createTaskDto.description;
        }
        if (createTaskDto.mode !== undefined) {
          existingTask.mode = createTaskDto.mode;
        }
        if (createTaskDto.priority !== undefined) {
          existingTask.priority = createTaskDto.priority;
        }
        if (createTaskDto.dueDate !== undefined) {
          existingTask.dueDate = createTaskDto.dueDate
            ? new Date(createTaskDto.dueDate)
            : undefined;
        }
        if (createTaskDto.instructions !== undefined) {
          existingTask.instructions = createTaskDto.instructions;
        }
        if (createTaskDto.metadata !== undefined) {
          existingTask.metadata = createTaskDto.metadata;
        }
        if (createTaskDto.attachments !== undefined) {
          existingTask.attachments = createTaskDto.attachments;
        }
        if (createTaskDto.equipmentRequirement !== undefined) {
          existingTask.equipmentRequirement =
            createTaskDto.equipmentRequirement;
        }
        if (createTaskDto.inputRequirement !== undefined) {
          existingTask.inputRequirement = createTaskDto.inputRequirement;
        }
        if (createTaskDto.personnelRequirement !== undefined) {
          existingTask.personnelRequirement =
            createTaskDto.personnelRequirement;
        }
        if (createTaskDto.timeRequirement !== undefined) {
          existingTask.timeRequirement = createTaskDto.timeRequirement;
        }

        if (createTaskDto.assigneeId) {
          const assignedUser = await this.em.findOne(User, {
            id: createTaskDto.assigneeId,
          });
          if (!assignedUser) {
            throw new NotFoundException(
              `User with ID ${createTaskDto.assigneeId} not found`,
            );
          }
          existingTask.assignee = assignedUser;
          existingTask.assignedAt = createTaskDto.assignedAt
            ? new Date(createTaskDto.assignedAt)
            : new Date();
        }

        if (createTaskDto.cropPlanId) {
          const cropPlan = await this.em.findOne(CropPlan, {
            id: createTaskDto.cropPlanId,
          });
          if (!cropPlan) {
            throw new NotFoundException(
              `Crop Plan with ID ${createTaskDto.cropPlanId} not found`,
            );
          }
          existingTask.cropPlan = cropPlan;
        }

        if (createTaskDto.cultivationId) {
          const cultivation = await this.em.findOne(Cultivation, {
            id: createTaskDto.cultivationId,
          });
          if (!cultivation) {
            throw new NotFoundException(
              `Cultivation with ID ${createTaskDto.cultivationId} not found`,
            );
          }
          existingTask.cultivation = cultivation;
        }

        await this.em.flush();

        try {
          const newData = sanitizeForChangelog({ ...existingTask });
          const changes = calculateDiff(oldData, newData);
          await this.changelogService.logChange({
            entityType: 'Task',
            entityId: existingTask.id,
            action: ChangeAction.UPDATE,
            oldData,
            newData,
            changes,
            triggeredBy: TriggeredBy.USER,
            userId: currentUser.id,
          });
        } catch (error) {
          console.error('Failed to log task update to changelog:', error);
        }

        return existingTask;
      }
    }

    const taskTitle = createTaskDto.title?.trim() || category.name;
    const task = new Task(taskTitle, category, currentUser);

    // Assign optional fields
    if (createTaskDto.assigneeId) {
      const assignedUser = await this.em.findOne(User, {
        id: createTaskDto.assigneeId,
      });
      if (!assignedUser) {
        throw new NotFoundException(
          `User with ID ${createTaskDto.assigneeId} not found`,
        );
      }
      task.assignee = assignedUser;
    }

    if (createTaskDto.farmId) {
      const farm = await this.em.findOne(Farm, { id: createTaskDto.farmId });
      if (!farm) {
        throw new NotFoundException(
          `Farm with ID ${createTaskDto.farmId} not found`,
        );
      }
      task.farm = farm;
    }

    if (createTaskDto.plotId) {
      const plot = await this.em.findOne(Plot, { id: createTaskDto.plotId });
      if (!plot) {
        throw new NotFoundException(
          `Plot with ID ${createTaskDto.plotId} not found`,
        );
      }
      task.plot = plot;
    }

    if (createTaskDto.cropPlanId) {
      const cropPlan = await this.em.findOne(CropPlan, {
        id: createTaskDto.cropPlanId,
      });
      if (!cropPlan) {
        throw new NotFoundException(
          `Crop Plan with ID ${createTaskDto.cropPlanId} not found`,
        );
      }
      task.cropPlan = cropPlan;
    }

    if (createTaskDto.cultivationId) {
      const cultivation = await this.em.findOne(Cultivation, {
        id: createTaskDto.cultivationId,
      });
      if (!cultivation) {
        throw new NotFoundException(
          `Cultivation with ID ${createTaskDto.cultivationId} not found`,
        );
      }
      task.cultivation = cultivation;
    }

    if (createTaskDto.cropId) {
      const crop = await this.em.findOne(Crop, { id: createTaskDto.cropId });
      if (!crop) {
        throw new NotFoundException(
          `Crop with ID ${createTaskDto.cropId} not found`,
        );
      }
      task.crop = crop;
    }

    const assignedAt =
      createTaskDto.assignedAt != null
        ? new Date(createTaskDto.assignedAt)
        : createTaskDto.assigneeId
          ? new Date()
          : undefined;

    Object.assign(task, {
      description: createTaskDto.description,
      mode: createTaskDto.mode,
      priority: createTaskDto.priority,
      dueDate: createTaskDto.dueDate
        ? new Date(createTaskDto.dueDate)
        : undefined,
      assignedAt,
      scheduledDate: createTaskDto.scheduledDate
        ? new Date(createTaskDto.scheduledDate)
        : undefined,
      instructions: createTaskDto.instructions,
      metadata: createTaskDto.metadata,
      attachments: createTaskDto.attachments,
      equipmentRequirement: createTaskDto.equipmentRequirement,
      inputRequirement: createTaskDto.inputRequirement,
      personnelRequirement: createTaskDto.personnelRequirement,
      timeRequirement: createTaskDto.timeRequirement,
    });

    await this.em.persistAndFlush(task);

    // Log to changelog (non-blocking, errors won't fail the request)
    try {
      await this.changelogService.logChange({
        entityType: 'Task',
        entityId: task.id,
        action: ChangeAction.CREATE,
        newData: sanitizeForChangelog(task),
        triggeredBy: TriggeredBy.USER,
        userId: currentUser.id,
      });
    } catch (error) {
      console.error('Failed to log task creation to changelog:', error);
    }

    return task;
  }

  async findAll(
    filters: TaskFilters = {},
    page: number = 1,
    limit: number = 10,
    sort?: string,
    order?: SortOrder,
  ): Promise<{ data: Task[]; total: number; page: number; limit: number }> {
    const where: FilterQuery<Task> = {
      deletedAt: null,
    };

    this.applyFilters(where, filters);

    const [data, total] = await this.taskRepository.findAndCountWithOptions(
      where,
      {
        populate: [
          'category',
          'createdBy',
          'assignee',
          'farm',
          'plot',
          'cropPlan',
          'cultivation',
          'crop',
        ],
        limit,
        offset: (page - 1) * limit,
      },
      sort && order ? { sort, order } : undefined,
    );

    return { data, total, page, limit };
  }

  async findMyTasks(
    user: User,
    filters: Omit<TaskFilters, 'assigneeId'> = {},
    page: number = 1,
    limit: number = 10,
    sort?: string,
    order?: SortOrder,
  ): Promise<{ data: Task[]; total: number; page: number; limit: number }> {
    const where: FilterQuery<Task> = {
      assignee: { id: user.id },
      deletedAt: null,
    };

    this.applyFilters(where, filters);

    const [data, total] = await this.taskRepository.findAndCountWithOptions(
      where,
      {
        populate: [
          'category',
          'createdBy',
          'assignee',
          'farm',
          'plot',
          'cropPlan',
          'cultivation',
          'crop',
        ],
        limit,
        offset: (page - 1) * limit,
      },
      sort && order ? { sort, order } : undefined,
    );

    return { data, total, page, limit };
  }

  async getMetrics(
    filters: TaskFilters = {},
  ): Promise<{
    overview: {
      totalTasks: number;
      statusBreakdown: Record<TaskStatus, number>;
    };
    timeRangeMetrics?: {
      tasksStarted: number;
      tasksCompleted: number;
      tasksCancelled: number;
      tasksScheduled: number;
      tasksPending: number;
      tasksOnHold: number;
    };
  }> {
    return this.executeMetricsQuery(filters);
  }

  async getMyTasksMetrics(
    user: User,
    filters: Omit<TaskFilters, 'assigneeId'> = {},
  ): Promise<{
    overview: {
      totalTasks: number;
      statusBreakdown: Record<TaskStatus, number>;
    };
    timeRangeMetrics?: {
      tasksStarted: number;
      tasksCompleted: number;
      tasksCancelled: number;
      tasksScheduled: number;
      tasksPending: number;
      tasksOnHold: number;
    };
  }> {
    return this.executeMetricsQuery(filters, {
      assignee: { id: user.id },
    });
  }

  private async executeMetricsQuery(
    filters: TaskFilters | Omit<TaskFilters, 'assigneeId'>,
    baseWhere: FilterQuery<Task> = {},
  ): Promise<{
    overview: {
      totalTasks: number;
      statusBreakdown: Record<TaskStatus, number>;
    };
    timeRangeMetrics?: {
      tasksStarted: number;
      tasksCompleted: number;
      tasksCancelled: number;
      tasksScheduled: number;
      tasksPending: number;
      tasksOnHold: number;
    };
  }> {
    const where: FilterQuery<Task> = {
      ...(baseWhere as Record<string, unknown>),
      deletedAt: null,
    } as FilterQuery<Task>;
    this.applyFilters(where, filters as TaskFilters);

    const qb = this.taskRepository.createQueryBuilder('t');
    qb.where(where as any);

    const rawExpressions: ReturnType<typeof raw>[] = [
      raw('COUNT(*)::int AS total'),
      raw(`COUNT(*) FILTER (WHERE "t"."status" = '${TaskStatus.TODO}')::int AS todo`),
      raw(`COUNT(*) FILTER (WHERE "t"."status" = '${TaskStatus.IN_PROGRESS}')::int AS in_progress`),
      raw(`COUNT(*) FILTER (WHERE "t"."status" = '${TaskStatus.ON_HOLD}')::int AS on_hold`),
      raw(`COUNT(*) FILTER (WHERE "t"."status" = '${TaskStatus.IN_REVIEW}')::int AS in_review`),
      raw(`COUNT(*) FILTER (WHERE "t"."status" = '${TaskStatus.COMPLETED}')::int AS completed`),
      raw(`COUNT(*) FILTER (WHERE "t"."status" = '${TaskStatus.CANCELLED}')::int AS cancelled`),
    ];

    const hasWindow =
      filters.timelineContextFrom && filters.timelineContextTo;
    if (hasWindow) {
      const from = new Date(filters.timelineContextFrom!);
      const to = new Date(filters.timelineContextTo!);
      rawExpressions.push(
        raw(`COUNT(*) FILTER (WHERE "t"."started_at" >= ? AND "t"."started_at" <= ?)::int AS started_in_window`, [from, to]),
        raw(`COUNT(*) FILTER (WHERE "t"."completed_at" >= ? AND "t"."completed_at" <= ?)::int AS completed_in_window`, [from, to]),
        raw(`COUNT(*) FILTER (WHERE "t"."cancelled_at" >= ? AND "t"."cancelled_at" <= ?)::int AS cancelled_in_window`, [from, to]),
        raw(`COUNT(*) FILTER (WHERE "t"."scheduled_date" >= ? AND "t"."scheduled_date" <= ?)::int AS scheduled_in_window`, [from, to]),
        raw(
          `COUNT(*) FILTER (WHERE "t"."scheduled_date" >= ? AND "t"."scheduled_date" <= ? AND ("t"."completed_at" IS NULL OR "t"."completed_at" > ?))::int AS scheduled_in_window_not_completed`,
          [from, to, to],
        ),
        raw(
          `COUNT(*) FILTER (WHERE "t"."paused_at" >= ? AND "t"."paused_at" <= ? AND ("t"."completed_at" IS NULL OR "t"."completed_at" < ? OR "t"."completed_at" > ?) AND ("t"."cancelled_at" IS NULL OR "t"."cancelled_at" < ? OR "t"."cancelled_at" > ?))::int AS on_hold_in_window`,
          [from, to, from, to, from, to],
        ),
      );
    }

    qb.select(rawExpressions as any);
    const row = await qb.execute<{
      total: number;
      todo: number;
      in_progress: number;
      on_hold: number;
      in_review: number;
      completed: number;
      cancelled: number;
      started_in_window?: number;
      completed_in_window?: number;
      cancelled_in_window?: number;
      scheduled_in_window?: number;
      scheduled_in_window_not_completed?: number;
      on_hold_in_window?: number;
    }>('get');

    const result: {
      overview: {
        totalTasks: number;
        statusBreakdown: Record<TaskStatus, number>;
      };
      timeRangeMetrics?: {
        tasksStarted: number;
        tasksCompleted: number;
        tasksCancelled: number;
        tasksScheduled: number;
        tasksPending: number;
        tasksOnHold: number;
      };
    } = {
      overview: {
        totalTasks: row.total,
        statusBreakdown: {
          [TaskStatus.TODO]: row.todo,
          [TaskStatus.IN_PROGRESS]: row.in_progress,
          [TaskStatus.ON_HOLD]: row.on_hold,
          [TaskStatus.IN_REVIEW]: row.in_review,
          [TaskStatus.COMPLETED]: row.completed,
          [TaskStatus.CANCELLED]: row.cancelled,
        },
      },
    };

    if (hasWindow) {
      result.timeRangeMetrics = {
        tasksStarted: row.started_in_window ?? 0,
        tasksCompleted: row.completed_in_window ?? 0,
        tasksCancelled: row.cancelled_in_window ?? 0,
        tasksScheduled: row.scheduled_in_window ?? 0,
        tasksPending: row.scheduled_in_window_not_completed ?? 0,
        tasksOnHold: row.on_hold_in_window ?? 0,
      };
    }

    return result;
  }

  private applyFilters(where: FilterQuery<Task>, filters: TaskFilters): void {
    const w = where as Record<string, unknown>;
    const andClauses: Array<Record<string, unknown>> = [];

    const fromDate = filters.timelineContextFrom
      ? new Date(filters.timelineContextFrom)
      : null;
    const toDate = filters.timelineContextTo
      ? new Date(filters.timelineContextTo)
      : null;
    const isFutureWindow =
      fromDate &&
      toDate &&
      fromDate.getTime() > getEndOfToday(INDIA_TIMEZONE).getTime();

    if (filters.timelineContextTo) {
      if (isFutureWindow && fromDate) {
        andClauses.push({
          scheduledDate: {
            $gte: fromDate,
            $lte: toDate!,
          },
        });
      } else {
        andClauses.push({
          $or: [
            { scheduledDate: null },
            { scheduledDate: { $lte: toDate! } },
          ],
        });
      }
    }

    if (filters.timelineContextFrom) {
      andClauses.push({
        $or: [
          { $and: [{ completedAt: null }, { cancelledAt: null }] },
          { completedAt: { $gte: new Date(filters.timelineContextFrom) } },
          { cancelledAt: { $gte: new Date(filters.timelineContextFrom) } },
        ],
      });
    }

    if (andClauses.length > 0) {
      w.$and = andClauses;
    }

    if (filters.status) {
      w.status = Array.isArray(filters.status)
        ? { $in: filters.status }
        : filters.status;
    }

    if (filters.priority) {
      w.priority = Array.isArray(filters.priority)
        ? { $in: filters.priority }
        : filters.priority;
    }

    if (filters.assigneeId) {
      w.assignee = Array.isArray(filters.assigneeId)
        ? { id: { $in: filters.assigneeId } }
        : { id: filters.assigneeId };
    }

    if (filters.farmId) {
      w.farm = Array.isArray(filters.farmId)
        ? { id: { $in: filters.farmId } }
        : { id: filters.farmId };
    }

    if (filters.plotId) {
      w.plot = Array.isArray(filters.plotId)
        ? { id: { $in: filters.plotId } }
        : { id: filters.plotId };
    }

    if (filters.categoryId) {
      w.category = Array.isArray(filters.categoryId)
        ? { id: { $in: filters.categoryId } }
        : { id: filters.categoryId };
    }

    if (filters.cultivationId) {
      w.cultivation = Array.isArray(filters.cultivationId)
        ? { id: { $in: filters.cultivationId } }
        : { id: filters.cultivationId };
    }

    if (filters.cropId) {
      w.crop = Array.isArray(filters.cropId)
        ? { id: { $in: filters.cropId } }
        : { id: filters.cropId };
    }

    if (filters.cropPlanId) {
      w.cropPlan = Array.isArray(filters.cropPlanId)
        ? { id: { $in: filters.cropPlanId } }
        : { id: filters.cropPlanId };
    }

    if (filters.createdFrom || filters.createdTo) {
      const condition: { $gte?: Date; $lte?: Date } = {};
      if (filters.createdFrom) condition.$gte = new Date(filters.createdFrom);
      if (filters.createdTo) condition.$lte = new Date(filters.createdTo);
      w.createdAt = condition;
    }

    if (filters.assignedFrom || filters.assignedTo) {
      const condition: { $gte?: Date; $lte?: Date } = {};
      if (filters.assignedFrom) condition.$gte = new Date(filters.assignedFrom);
      if (filters.assignedTo) condition.$lte = new Date(filters.assignedTo);
      w.assignedAt = condition;
    }

    if (filters.scheduledFrom || filters.scheduledTo) {
      const condition: { $gte?: Date; $lte?: Date } = {};
      if (filters.scheduledFrom)
        condition.$gte = new Date(filters.scheduledFrom);
      if (filters.scheduledTo) condition.$lte = new Date(filters.scheduledTo);
      w.scheduledDate = condition;
    }

    if (filters.completedFrom || filters.completedTo) {
      const condition: { $gte?: Date; $lte?: Date } = {};
      if (filters.completedFrom)
        condition.$gte = new Date(filters.completedFrom);
      if (filters.completedTo) condition.$lte = new Date(filters.completedTo);
      w.completedAt = condition;
    }

    if (filters.cancelledFrom || filters.cancelledTo) {
      const condition: { $gte?: Date; $lte?: Date } = {};
      if (filters.cancelledFrom)
        condition.$gte = new Date(filters.cancelledFrom);
      if (filters.cancelledTo) condition.$lte = new Date(filters.cancelledTo);
      w.cancelledAt = condition;
    }
  }

  async findOne(id: string): Promise<Task> {
    const task = await this.taskRepository.findOne(
      { id, deletedAt: null },
      {
        populate: [
          'category',
          'createdBy',
          'assignee',
          'farm',
          'plot',
          'cropPlan',
          'cultivation',
          'crop',
        ],
      },
    );

    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }

    return task;
  }

  async update(
    id: string,
    updateTaskDto: UpdateTaskDto,
    userId?: string,
  ): Promise<Task> {
    const task = await this.findOne(id);
    const oldData = sanitizeForChangelog({ ...task });

    if (updateTaskDto.assigneeId !== undefined) {
      if (updateTaskDto.assigneeId) {
        const assignedUser = await this.em.findOne(User, {
          id: updateTaskDto.assigneeId.toString(),
        });
        if (!assignedUser) {
          throw new NotFoundException(
            `User with ID ${updateTaskDto.assigneeId} not found`,
          );
        }
        task.assignee = assignedUser;
        task.assignedAt = new Date();
      } else {
        task.assignee = undefined;
        task.assignedAt = undefined;
      }
    }

    if (updateTaskDto.dueDate) {
      task.dueDate = new Date(updateTaskDto.dueDate);
    }

    if (updateTaskDto.cultivationId) {
      const cultivation = await this.em.findOne(Cultivation, {
        id: updateTaskDto.cultivationId,
      });
      if (!cultivation) {
        throw new NotFoundException(
          `Cultivation with ID ${updateTaskDto.cultivationId} not found`,
        );
      }
      task.cultivation = cultivation;
    }

    if (updateTaskDto.cropId !== undefined) {
      const crop = await this.em.findOne(Crop, {
        id: updateTaskDto.cropId,
      });
      if (!crop) {
        throw new NotFoundException(
          `Crop with ID ${updateTaskDto.cropId} not found`,
        );
      }
      task.crop = crop;
    }

    // Only assign defined values to avoid setting required fields to undefined
    if (updateTaskDto.title !== undefined) {
      task.title = updateTaskDto.title;
    }
    if (updateTaskDto.description !== undefined) {
      task.description = updateTaskDto.description;
    }
    if (updateTaskDto.mode !== undefined) {
      task.mode = updateTaskDto.mode;
    }
    if (updateTaskDto.status !== undefined) {
      task.status = updateTaskDto.status;
      if (updateTaskDto.status === TaskStatus.IN_PROGRESS && !task.startedAt) {
        task.startedAt = new Date();
      }
      if (updateTaskDto.status === TaskStatus.COMPLETED && !task.completedAt) {
        task.completedAt = new Date();
      }
      if (updateTaskDto.status === TaskStatus.CANCELLED) {
        task.cancelledAt = new Date();
        if (updateTaskDto.cancellationReason !== undefined) {
          task.cancellationReason =
            updateTaskDto.cancellationReason ?? undefined;
        }
      }
      if (updateTaskDto.status === TaskStatus.ON_HOLD) {
        task.pausedAt = new Date();
      }
    }
    if (updateTaskDto.priority !== undefined) {
      task.priority = updateTaskDto.priority;
    }
    if (
      updateTaskDto.assignedAt !== undefined &&
      updateTaskDto.assigneeId === undefined
    ) {
      task.assignedAt = updateTaskDto.assignedAt
        ? new Date(updateTaskDto.assignedAt)
        : undefined;
    }
    if (updateTaskDto.scheduledDate !== undefined) {
      task.scheduledDate = updateTaskDto.scheduledDate
        ? new Date(updateTaskDto.scheduledDate)
        : undefined;
    }
    if (updateTaskDto.instructions !== undefined) {
      task.instructions = updateTaskDto.instructions;
    }
    if (updateTaskDto.metadata !== undefined) {
      task.metadata = updateTaskDto.metadata;
    }
    if (updateTaskDto.attachments !== undefined) {
      task.attachments = updateTaskDto.attachments;
    }

    await this.em.flush();

    // Log to changelog (non-blocking, errors won't fail the request)
    try {
      const newData = sanitizeForChangelog({ ...task });
      const changes = calculateDiff(oldData, newData);

      await this.changelogService.logChange({
        entityType: 'Task',
        entityId: task.id,
        action: ChangeAction.UPDATE,
        oldData,
        newData,
        changes,
        triggeredBy: userId ? TriggeredBy.USER : TriggeredBy.SYSTEM,
        userId,
      });
    } catch (error) {
      console.error('Failed to log task update to changelog:', error);
    }

    return task;
  }

  async remove(id: string, userId?: string): Promise<void> {
    const task = await this.findOne(id);
    const oldData = sanitizeForChangelog({ ...task });

    task.deletedAt = new Date();
    await this.em.flush();

    // Log to changelog (non-blocking, errors won't fail the request)
    try {
      await this.changelogService.logChange({
        entityType: 'Task',
        entityId: id,
        action: ChangeAction.DELETE,
        oldData,
        triggeredBy: userId ? TriggeredBy.USER : TriggeredBy.SYSTEM,
        userId,
      });
    } catch (error) {
      console.error('Failed to log task deletion to changelog:', error);
    }
  }

  async getTaskActivities(
    taskId: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: Activity[]; total: number; page: number; limit: number }> {
    // Verify task exists
    const task = await this.taskRepository.findOne({
      id: taskId,
      deletedAt: null,
    });
    if (!task) {
      throw new NotFoundException(`Task with ID ${taskId} not found`);
    }

    const [data, total] = await this.activityRepository.findAndCount(
      { task: { id: taskId } },
      {
        populate: [
          'task',
          'task.category',
          'farm',
          'plot',
          'cropPlan',
          'cultivation',
          'executor',
          'attachments.uploadedBy',
        ],
        limit,
        offset: (page - 1) * limit,
        orderBy: { createdAt: 'DESC' },
      },
    );

    return { data, total, page, limit };
  }

  /**
   * Start a task - transitions from TODO to IN_PROGRESS
   * Auto-sets startedAt timestamp
   */
  async startTask(id: string, userId?: string): Promise<Task> {
    const task = await this.findOne(id);
    const oldData = sanitizeForChangelog({ ...task });

    // Validate status transition
    if (task.status !== TaskStatus.TODO) {
      throw new BadRequestException(
        `Cannot start task. Task must be in TODO status. Current status: ${task.status}`,
      );
    }

    // Update status and timestamp
    task.status = TaskStatus.IN_PROGRESS;
    task.startedAt = new Date();

    await this.em.flush();

    // Log to changelog
    try {
      const newData = sanitizeForChangelog({ ...task });
      const changes = calculateDiff(oldData, newData);

      await this.changelogService.logChange({
        entityType: 'Task',
        entityId: task.id,
        action: ChangeAction.UPDATE,
        oldData,
        newData,
        changes,
        triggeredBy: userId ? TriggeredBy.USER : TriggeredBy.SYSTEM,
        userId,
      });
    } catch (error) {
      console.error('Failed to log task start to changelog:', error);
    }

    return task;
  }

  /**
   * Complete a task - transitions from IN_PROGRESS to COMPLETED
   * Auto-sets completedAt timestamp
   */
  async completeTask(id: string, userId?: string): Promise<Task> {
    const task = await this.findOne(id);
    const oldData = sanitizeForChangelog({ ...task });

    // Validate status transition
    if (task.status !== TaskStatus.IN_PROGRESS) {
      throw new BadRequestException(
        `Cannot complete task. Task must be in IN_PROGRESS status. Current status: ${task.status}`,
      );
    }

    // Update status and timestamp
    task.status = TaskStatus.COMPLETED;
    task.completedAt = new Date();

    await this.em.flush();

    // Log to changelog
    try {
      const newData = sanitizeForChangelog({ ...task });
      const changes = calculateDiff(oldData, newData);

      await this.changelogService.logChange({
        entityType: 'Task',
        entityId: task.id,
        action: ChangeAction.UPDATE,
        oldData,
        newData,
        changes,
        triggeredBy: userId ? TriggeredBy.USER : TriggeredBy.SYSTEM,
        userId,
      });
    } catch (error) {
      console.error('Failed to log task completion to changelog:', error);
    }

    return task;
  }

  /**
   * Cancel a task - transitions from TODO or IN_PROGRESS to CANCELLED
   * Auto-sets cancelledAt timestamp and optional cancellation reason
   */
  async cancelTask(
    id: string,
    cancellationReason?: string,
    userId?: string,
  ): Promise<Task> {
    const task = await this.findOne(id);
    const oldData = sanitizeForChangelog({ ...task });

    // Validate status transition
    if (
      task.status !== TaskStatus.TODO &&
      task.status !== TaskStatus.IN_PROGRESS
    ) {
      throw new BadRequestException(
        `Cannot cancel task. Task must be in TODO or IN_PROGRESS status. Current status: ${task.status}`,
      );
    }

    // Update status, timestamp, and reason
    task.status = TaskStatus.CANCELLED;
    task.cancelledAt = new Date();
    if (cancellationReason) {
      task.cancellationReason = cancellationReason;
    }

    await this.em.flush();

    // Log to changelog
    try {
      const newData = sanitizeForChangelog({ ...task });
      const changes = calculateDiff(oldData, newData);

      await this.changelogService.logChange({
        entityType: 'Task',
        entityId: task.id,
        action: ChangeAction.UPDATE,
        oldData,
        newData,
        changes,
        triggeredBy: userId ? TriggeredBy.USER : TriggeredBy.SYSTEM,
        userId,
      });
    } catch (error) {
      console.error('Failed to log task cancellation to changelog:', error);
    }

    return task;
  }
}
