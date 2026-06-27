import { Entity, Property, ManyToOne, OneToMany, Collection, Enum, Index } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { ActivityRepository } from '../repositories/activity.repository';
import { Task, TaskStatus } from '../../task/entities/task.entity';
import { Farm } from '../../farm/entities/farm.entity';
import { Plot } from '../../plot/entities/plot.entity';
import { CropPlan } from '../../crop-plan/entities/crop-plan.entity';
import { Cultivation } from '../../cultivation/entities/cultivation.entity';
import { User } from '../../user/entities/user.entity';
import { GeometryType } from '../../../common/database/types/geometry.type';
import { ActivityAttachment } from './activity-attachment.entity';

@Index({ name: 'idx_activities_task_created', properties: ['task', 'createdAt'] })
@Index({ name: 'idx_activities_farm_created', properties: ['farm', 'createdAt'] })
@Index({
  name: 'idx_activities_executor_created',
  properties: ['executor', 'createdAt'],
})
@Index({ name: 'idx_activities_status_created', properties: ['status', 'createdAt'] })
@Entity({ tableName: 'activities', repository: () => ActivityRepository })
export class Activity extends BaseEntity {
  @ManyToOne(() => Task, { nullable: true, fieldName: 'task_id' })
  task?: Task;

  @Property({ length: 255, fieldName: 'type' })
  type: string;

  @ManyToOne(() => Farm, { nullable: true, fieldName: 'farm_id' })
  farm?: Farm;

  @ManyToOne(() => Plot, { nullable: true, fieldName: 'plot_id' })
  plot?: Plot;

  @ManyToOne(() => CropPlan, { nullable: true, fieldName: 'crop_plan_id' })
  cropPlan?: CropPlan;

  @ManyToOne(() => Cultivation, { nullable: true, fieldName: 'cultivation_id' })
  cultivation?: Cultivation;

  @ManyToOne(() => User, {
    nullable: true,
    fieldName: 'executor_id',
    deleteRule: 'set null',
  })
  executor?: User;

  @Property({ type: 'text', nullable: true })
  description?: string;

  @OneToMany(() => ActivityAttachment, (attachment) => attachment.activity)
  attachments = new Collection<ActivityAttachment>(this);

  @Property({
    type: GeometryType,
    nullable: true,
    fieldName: 'geo_location',
    comment: 'GeoJSON Point stored as PostGIS geometry',
  })
  geoLocation?: { type: 'Point'; coordinates: [number, number] };

  @Property({ type: 'integer', nullable: true, fieldName: 'labour_count' })
  labourCount?: number;

  @Property({ type: 'float', nullable: true, fieldName: 'labour_hours' })
  labourHours?: number;

  @Property({ type: 'jsonb', nullable: true, fieldName: 'input_usage' })
  inputUsage?: Record<string, any>;

  @Property({ type: 'jsonb', nullable: true, fieldName: 'machinery_usage' })
  machineryUsage?: Record<string, any>;

  @Property({ type: 'timestamp', nullable: true, fieldName: 'started_at' })
  startedAt?: Date;

  @Property({ type: 'timestamp', nullable: true, fieldName: 'ended_at' })
  endedAt?: Date;

  @Enum(() => TaskStatus)
  @Property({ nullable: true, fieldName: 'status' })
  status?: TaskStatus;

  constructor(type: string, task?: Task) {
    super();
    this.type = type;
    this.task = task;
  }
}
