import { ApiProperty } from '@nestjs/swagger';
import { TaskStatus } from '../entities/task.entity';

/** Keyed by TaskStatus enum values (e.g. 'TODO', 'IN_PROGRESS', 'ON_HOLD', 'IN_REVIEW', 'COMPLETED', 'CANCELLED') */
export type StatusBreakdown = Record<TaskStatus, number>;


export class TaskMetricsOverviewDto {
  @ApiProperty() totalTasks: number;
  @ApiProperty({ description: 'Count per status. Keys are TaskStatus values: TODO, IN_PROGRESS, ON_HOLD, IN_REVIEW, COMPLETED, CANCELLED' })
  statusBreakdown: StatusBreakdown;
}

export class TaskMetricsTimeRangeDto {
  @ApiProperty() tasksStarted: number;
  @ApiProperty() tasksCompleted: number;
  @ApiProperty() tasksCancelled: number;
  @ApiProperty() tasksScheduled: number;
  @ApiProperty() tasksPending: number;
  @ApiProperty() tasksOnHold: number;
}

export class TaskMetricsResponseDto {
  @ApiProperty({ type: TaskMetricsOverviewDto }) overview: TaskMetricsOverviewDto;
  @ApiProperty({ type: TaskMetricsTimeRangeDto, required: false }) timeRangeMetrics?: TaskMetricsTimeRangeDto;
}
