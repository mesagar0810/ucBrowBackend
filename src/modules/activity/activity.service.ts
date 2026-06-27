import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import { ActivityRepository } from './repositories/activity.repository';
import { Activity } from './entities/activity.entity';
import { CreateActivityDto } from './dto/create-activity.dto';
import { UpdateActivityDto } from './dto/update-activity.dto';
import { Task, TaskStatus } from '../task/entities/task.entity';
import { Farm } from '../farm/entities/farm.entity';
import { Plot } from '../plot/entities/plot.entity';
import { CropPlan } from '../crop-plan/entities/crop-plan.entity';
import { Cultivation } from '../cultivation/entities/cultivation.entity';
import { User } from '../user/entities/user.entity';
import { ChangeLogService } from '../changelog/services/changelog.service';
import {
  ChangeAction,
  TriggeredBy,
} from '../changelog/entities/changelog.entity';
import {
  sanitizeForChangelog,
  calculateDiff,
} from '../changelog/utils/diff.util';
import { ActivityAttachment } from './entities/activity-attachment.entity';
import { SortOrder } from '../../common/constants/sort-order.enum';

@Injectable()
export class ActivityService {
  constructor(
    @InjectRepository(Activity)
    private readonly activityRepository: ActivityRepository,
    private readonly em: EntityManager,
    private readonly changelogService: ChangeLogService,
  ) { }


  async create(
    createActivityDto: CreateActivityDto,
    userId?: string,
  ): Promise<Activity> {
    let task: Task | undefined;

    if (createActivityDto.taskId) {
      const foundTask = await this.em.findOne(Task, {
        id: createActivityDto.taskId,
      });
      if (!foundTask) {
        throw new NotFoundException(
          `Task with ID ${createActivityDto.taskId} not found`,
        );
      }
      task = foundTask;
    }

    const activity = new Activity(createActivityDto.type, task);

    if (createActivityDto.farmId) {
      const farm = await this.em.findOne(Farm, {
        id: createActivityDto.farmId,
      });
      if (!farm) {
        throw new NotFoundException(
          `Farm with ID ${createActivityDto.farmId} not found`,
        );
      }
      activity.farm = farm;
    }

    if (createActivityDto.plotId) {
      const plot = await this.em.findOne(Plot, {
        id: createActivityDto.plotId,
      });
      if (!plot) {
        throw new NotFoundException(
          `Plot with ID ${createActivityDto.plotId} not found`,
        );
      }
      activity.plot = plot;
    }

    if (createActivityDto.cropPlanId) {
      const cropPlan = await this.em.findOne(CropPlan, {
        id: createActivityDto.cropPlanId,
      });
      if (!cropPlan) {
        throw new NotFoundException(
          `Crop Plan with ID ${createActivityDto.cropPlanId} not found`,
        );
      }
      activity.cropPlan = cropPlan;
    }

    if (createActivityDto.cultivationId) {
      const cultivation = await this.em.findOne(Cultivation, {
        id: createActivityDto.cultivationId,
      });
      if (!cultivation) {
        throw new NotFoundException(
          `Cultivation with ID ${createActivityDto.cultivationId} not found`,
        );
      }
      activity.cultivation = cultivation;
    }

    if (createActivityDto.executorId) {
      const executor = await this.em.findOne(User, {
        id: createActivityDto.executorId,
      });
      if (!executor) {
        throw new NotFoundException(
          `User with ID ${createActivityDto.executorId} not found`,
        );
      }
      activity.executor = executor;
    }

    Object.assign(activity, {
      description: createActivityDto.description,
      geoLocation: createActivityDto.geoLocation,
      labourCount: createActivityDto.labourCount,
      labourHours: createActivityDto.labourHours,
      inputUsage: createActivityDto.inputUsage,
      machineryUsage: createActivityDto.machineryUsage,
      startedAt: createActivityDto.startedAt
        ? new Date(createActivityDto.startedAt)
        : undefined,
      endedAt: createActivityDto.endedAt
        ? new Date(createActivityDto.endedAt)
        : undefined,
      status: createActivityDto.status,
    });

    await this.em.persistAndFlush(activity);

    if (activity.task && activity.status != null) {
      activity.task.status = activity.status;
      if (activity.status === TaskStatus.IN_PROGRESS && !activity.task.startedAt) {
        activity.task.startedAt = activity.startedAt || new Date();
      }
      if (activity.status === TaskStatus.COMPLETED && !activity.task.completedAt) {
        activity.task.completedAt = activity.endedAt || new Date();
      }
      if (activity.status === TaskStatus.CANCELLED && !activity.task.cancelledAt) {
        activity.task.cancelledAt = new Date();
      }
      await this.em.flush();
    }

    // Populate attachments
    await this.em.populate(activity, ['attachments.uploadedBy']);

    // Log to changelog (non-blocking, errors won't fail the request)
    try {
      await this.changelogService.logChange({
        entityType: 'Activity',
        entityId: activity.id,
        action: ChangeAction.CREATE,
        newData: sanitizeForChangelog(activity),
        triggeredBy: userId ? TriggeredBy.USER : TriggeredBy.SYSTEM,
        userId,
      });
    } catch (error) {
      console.error('Failed to log activity creation to changelog:', error);
    }

    return activity;
  }

  async findAll(
    taskId?: string | string[],
    farmId?: string | string[],
    plotId?: string | string[],
    cropPlanId?: string | string[],
    cultivationId?: string | string[],
    executorId?: string | string[],
    status?: TaskStatus[],
    createdFrom?: string,
    createdTo?: string,
    page: number = 1,
    limit: number = 10,
    sort?: string,
    order?: SortOrder,
  ): Promise<{ data: Activity[]; total: number; page: number; limit: number }> {
    const where: any = {};

    if (taskId) {
      where.task = Array.isArray(taskId)
        ? { id: { $in: taskId } }
        : { id: taskId };
    }

    if (farmId) {
      where.farm = Array.isArray(farmId)
        ? { id: { $in: farmId } }
        : { id: farmId };
    }

    if (plotId) {
      where.plot = Array.isArray(plotId)
        ? { id: { $in: plotId } }
        : { id: plotId };
    }

    if (cropPlanId) {
      where.cropPlan = Array.isArray(cropPlanId)
        ? { id: { $in: cropPlanId } }
        : { id: cropPlanId };
    }

    if (cultivationId) {
      where.cultivation = Array.isArray(cultivationId)
        ? { id: { $in: cultivationId } }
        : { id: cultivationId };
    }

    if (executorId) {
      where.executor = Array.isArray(executorId)
        ? { id: { $in: executorId } }
        : { id: executorId };
    }

    if (status?.length) {
      where.status = status.length === 1 ? status[0] : { $in: status };
    }

    // Time range filtering
    if (createdFrom || createdTo) {
      where.createdAt = {};
      if (createdFrom) {
        where.createdAt.$gte = new Date(createdFrom);
      }
      if (createdTo) {
        where.createdAt.$lte = new Date(createdTo);
      }
    }

    const [data, total] = await this.activityRepository.findAndCountWithOptions(
      where,
      {
        populate: ['task', 'farm', 'plot', 'cropPlan', 'cultivation', 'executor', 'attachments.uploadedBy'],
        limit,
        offset: (page - 1) * limit,
      },
      sort && order ? { sort, order } : undefined,
      'createdAt',
    );

    return { data, total, page, limit };
  }

  async findOne(id: string): Promise<Activity> {
    const activity = await this.activityRepository.findOne(
      { id },
      {
        populate: [
          'task',
          'farm',
          'plot',
          'cropPlan',
          'cultivation',
          'executor',
          'attachments.uploadedBy',
        ],
      },
    );

    if (!activity) {
      throw new NotFoundException(`Activity with ID ${id} not found`);
    }

    return activity;
  }

  async update(
    id: string,
    updateActivityDto: UpdateActivityDto,
    userId?: string,
  ): Promise<Activity> {
    const activity = await this.findOne(id);
    const oldData = sanitizeForChangelog({ ...activity });

    if (updateActivityDto.taskId !== undefined) {
      if (updateActivityDto.taskId) {
        const task = await this.em.findOne(Task, {
          id: updateActivityDto.taskId,
        });
        if (!task) {
          throw new NotFoundException(
            `Task with ID ${updateActivityDto.taskId} not found`,
          );
        }
        activity.task = task;
      } else {
        activity.task = undefined;
      }
    }

    if (updateActivityDto.farmId) {
      const farm = await this.em.findOne(Farm, {
        id: updateActivityDto.farmId,
      });
      if (!farm) {
        throw new NotFoundException(
          `Farm with ID ${updateActivityDto.farmId} not found`,
        );
      }
      activity.farm = farm;
    }

    if (updateActivityDto.plotId) {
      const plot = await this.em.findOne(Plot, {
        id: updateActivityDto.plotId,
      });
      if (!plot) {
        throw new NotFoundException(
          `Plot with ID ${updateActivityDto.plotId} not found`,
        );
      }
      activity.plot = plot;
    }

    if (updateActivityDto.cropPlanId) {
      const cropPlan = await this.em.findOne(CropPlan, {
        id: updateActivityDto.cropPlanId,
      });
      if (!cropPlan) {
        throw new NotFoundException(
          `Crop Plan with ID ${updateActivityDto.cropPlanId} not found`,
        );
      }
      activity.cropPlan = cropPlan;
    }

    if (updateActivityDto.cultivationId) {
      const cultivation = await this.em.findOne(Cultivation, {
        id: updateActivityDto.cultivationId,
      });
      if (!cultivation) {
        throw new NotFoundException(
          `Cultivation with ID ${updateActivityDto.cultivationId} not found`,
        );
      }
      activity.cultivation = cultivation;
    }

    if (updateActivityDto.executorId) {
      const executor = await this.em.findOne(User, {
        id: updateActivityDto.executorId,
      });
      if (!executor) {
        throw new NotFoundException(
          `User with ID ${updateActivityDto.executorId} not found`,
        );
      }
      activity.executor = executor;
    }

    // Only assign defined values to avoid setting required fields to undefined
    if (updateActivityDto.type !== undefined) {
      activity.type = updateActivityDto.type;
    }
    if (updateActivityDto.description !== undefined) {
      activity.description = updateActivityDto.description;
    }
    // attachments is now a OneToMany relationship, not a jsonb field
    // Use the ActivityAttachmentService to manage attachments
    if (updateActivityDto.geoLocation !== undefined) {
      activity.geoLocation = updateActivityDto.geoLocation;
    }
    if (updateActivityDto.labourCount !== undefined) {
      activity.labourCount = updateActivityDto.labourCount;
    }
    if (updateActivityDto.labourHours !== undefined) {
      activity.labourHours = updateActivityDto.labourHours;
    }
    if (updateActivityDto.inputUsage !== undefined) {
      activity.inputUsage = updateActivityDto.inputUsage;
    }
    if (updateActivityDto.machineryUsage !== undefined) {
      activity.machineryUsage = updateActivityDto.machineryUsage;
    }
    if (updateActivityDto.startedAt !== undefined) {
      activity.startedAt = updateActivityDto.startedAt
        ? new Date(updateActivityDto.startedAt)
        : undefined;
    }
    if (updateActivityDto.endedAt !== undefined) {
      activity.endedAt = updateActivityDto.endedAt
        ? new Date(updateActivityDto.endedAt)
        : undefined;
    }
    if (updateActivityDto.status !== undefined) {
      activity.status = updateActivityDto.status;
      if (activity.task && activity.status != null) {
        activity.task.status = activity.status;
        if (activity.status === TaskStatus.IN_PROGRESS && !activity.task.startedAt) {
          activity.task.startedAt = activity.startedAt || new Date();
        }
        if (activity.status === TaskStatus.COMPLETED && !activity.task.completedAt) {
          activity.task.completedAt = activity.endedAt || new Date();
        }
        if (activity.status === TaskStatus.CANCELLED && !activity.task.cancelledAt) {
          activity.task.cancelledAt = new Date();
        }
      }
    }

    await this.em.flush();

    // Populate attachments
    await this.em.populate(activity, ['attachments.uploadedBy']);

    // Log to changelog (non-blocking, errors won't fail the request)
    try {
      const newData = sanitizeForChangelog({ ...activity });
      const changes = calculateDiff(oldData, newData);

      await this.changelogService.logChange({
        entityType: 'Activity',
        entityId: activity.id,
        action: ChangeAction.UPDATE,
        oldData,
        newData,
        changes,
        triggeredBy: userId ? TriggeredBy.USER : TriggeredBy.SYSTEM,
        userId,
      });
    } catch (error) {
      console.error('Failed to log activity update to changelog:', error);
    }

    return activity;
  }

  async remove(id: string, userId?: string): Promise<void> {
    const activity = await this.findOne(id);
    const oldData = sanitizeForChangelog({ ...activity });

    await this.em.removeAndFlush(activity);

    // Log to changelog (non-blocking, errors won't fail the request)
    try {
      await this.changelogService.logChange({
        entityType: 'Activity',
        entityId: id,
        action: ChangeAction.DELETE,
        oldData,
        triggeredBy: userId ? TriggeredBy.USER : TriggeredBy.SYSTEM,
        userId,
      });
    } catch (error) {
      console.error('Failed to log activity deletion to changelog:', error);
    }
  }
}
