import { Entity, Property, ManyToOne, Enum, Index } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { TaskRepository } from '../repositories/task.repository';
import { User } from '../../user/entities/user.entity';
import { TaskCategory } from '../../task-category/entities/task-category.entity';
import { Farm } from '../../farm/entities/farm.entity';
import { Plot } from '../../plot/entities/plot.entity';
import { CropPlan } from '../../crop-plan/entities/crop-plan.entity';
import { Cultivation } from '../../cultivation/entities/cultivation.entity';
import { Crop } from '../../crop/entities/crop.entity';

export enum TaskMode {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
}

export enum TaskStatus {
  TODO = 'TODO',
  IN_PROGRESS = 'IN_PROGRESS',
  ON_HOLD = 'ON_HOLD',
  IN_REVIEW = 'IN_REVIEW',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum TaskPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

@Index({ name: 'idx_tasks_farm_deleted', properties: ['farm', 'deletedAt'] })
@Index({ name: 'idx_tasks_assignee_deleted', properties: ['assignee', 'deletedAt'] })
@Index({ name: 'idx_tasks_status', properties: ['status'] })
@Index({ name: 'idx_tasks_created_at', properties: ['createdAt'] })
@Index({ name: 'idx_tasks_category_id', properties: ['category'] })
@Index({ name: 'idx_tasks_plot_id', properties: ['plot'] })
@Index({ name: 'idx_tasks_cultivation_id', properties: ['cultivation'] })
@Index({ name: 'idx_tasks_completed_at', properties: ['completedAt'] })
@Entity({ tableName: 'tasks', repository: () => TaskRepository })
export class Task extends BaseEntity {
  @Property({ length: 255, fieldName: 'title' })
  title: string;

  @Property({ length: 500, nullable: true, fieldName: 'description' })
  description?: string;

  @ManyToOne(() => TaskCategory, { fieldName: 'category_id' })
  category: TaskCategory;

  @Enum(() => TaskMode)
  @Property({ default: TaskMode.DRAFT })
  mode: TaskMode = TaskMode.DRAFT;

  @Enum(() => TaskStatus)
  @Property({ default: TaskStatus.TODO })
  status: TaskStatus = TaskStatus.TODO;

  @Enum(() => TaskPriority)
  @Property({ default: TaskPriority.MEDIUM })
  priority: TaskPriority = TaskPriority.MEDIUM;

  @Property({
    type: 'jsonb',
    nullable: true,
    fieldName: 'equipment_requirement',
  })
  equipmentRequirement?: Record<string, any>;

  @Property({
    type: 'jsonb',
    nullable: true,
    fieldName: 'input_requirement',
  })
  inputRequirement?: Record<string, any>;

  @Property({
    type: 'integer',
    nullable: true,
    fieldName: 'personnel_requirement',
  })
  personnelRequirement?: number;

  @Property({
    type: 'integer',
    nullable: true,
    fieldName: 'time_requirement',
  })
  timeRequirement?: number;

  @ManyToOne(() => User, { fieldName: 'created_by_id' })
  createdBy: User;

  @ManyToOne(() => User, {
    nullable: true,
    fieldName: 'assignee_id',
    deleteRule: 'set null',
  })
  assignee?: User;

  @Property({ type: 'timestamp', nullable: true, fieldName: 'due_date' })
  dueDate?: Date;

  @Property({ type: 'timestamp', nullable: true, fieldName: 'started_at' })
  startedAt?: Date;

  @Property({ type: 'timestamp', nullable: true, fieldName: 'completed_at' })
  completedAt?: Date;

  @Property({ type: 'timestamp', nullable: true, fieldName: 'cancelled_at' })
  cancelledAt?: Date;

  @Property({ type: 'text', nullable: true, fieldName: 'cancellation_reason' })
  cancellationReason?: string;


  @Property({
    type: 'timestamptz',
    nullable: true,
    fieldName: 'paused_at',
  })
  pausedAt?: Date;

  @Property({ type: 'jsonb', nullable: true })
  metadata?: Record<string, any>;

  @Property({ type: 'jsonb', nullable: true })
  attachments?: Record<string, any>;

  @ManyToOne(() => Farm, { nullable: true, fieldName: 'farm_id' })
  farm?: Farm;

  @ManyToOne(() => Plot, { nullable: true, fieldName: 'plot_id' })
  plot?: Plot;

  @ManyToOne(() => CropPlan, { nullable: true, fieldName: 'crop_plan_id' })
  cropPlan?: CropPlan;

  @ManyToOne(() => Cultivation, { nullable: true, fieldName: 'cultivation_id' })
  cultivation?: Cultivation;

  @ManyToOne(() => Crop, {
    nullable: true,
    fieldName: 'crop_id',
    deleteRule: 'set null',
    comment: 'Legacy field from FarmTask for crop reference',
  })
  crop?: Crop;

  @Property({
    type: 'timestamptz',
    nullable: true,
    fieldName: 'assigned_at',
    comment: 'Legacy field from FarmTask for original assignment date',
  })
  assignedAt?: Date;

  @Property({
    type: 'text',
    nullable: true,
    comment: 'Task execution instructions',
  })
  instructions?: string;

  @Property({
    type: 'timestamptz',
    nullable: true,
    fieldName: 'scheduled_date',
  })
  scheduledDate?: Date;

  constructor(title: string, category: TaskCategory, createdBy: User) {
    super();
    this.title = title;
    this.category = category;
    this.createdBy = createdBy;
  }
}
