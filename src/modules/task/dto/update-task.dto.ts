import {
  IsString,
  IsOptional,
  IsEnum,
  IsObject,
  IsDateString,
  IsUUID,
  ValidateIf,
  IsNumber,
  MaxLength,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { TaskMode, TaskStatus, TaskPriority } from '../entities/task.entity';

export class UpdateTaskDto {
  @ApiPropertyOptional({ description: 'Task title', example: 'Apply fertilizer to Plot A' })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiPropertyOptional({ description: 'Task description', example: 'Updated task details' })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({ description: 'Task mode', enum: TaskMode })
  @IsEnum(TaskMode)
  @IsOptional()
  mode?: TaskMode;

  @ApiPropertyOptional({ description: 'Task status', enum: TaskStatus, example: 'IN_PROGRESS' })
  @IsEnum(TaskStatus)
  @IsOptional()
  status?: TaskStatus;

  @ApiPropertyOptional({ description: 'Task priority', enum: TaskPriority, example: 'HIGH' })
  @IsEnum(TaskPriority)
  @IsOptional()
  priority?: TaskPriority;

  @ApiPropertyOptional({ description: 'Assignee user UUID. Send null to clear assignee.', nullable: true })
  @ValidateIf((o) => o.assigneeId != null)
  @IsUUID()
  @IsOptional()
  assigneeId?: string | null;

  @ApiPropertyOptional({ description: 'Due date (ISO 8601)' })
  @IsDateString()
  @IsOptional()
  dueDate?: string;

  @ApiPropertyOptional({ description: 'Scheduled date (ISO 8601)' })
  @IsDateString()
  @IsOptional()
  scheduledDate?: string;

  @ApiPropertyOptional({ description: 'Cultivation UUID' })
  @IsString()
  @IsUUID()
  @IsOptional()
  cultivationId?: string;

  @ApiPropertyOptional({ description: 'Crop UUID' })
  @IsString()
  @IsUUID()
  @IsOptional()
  cropId?: string;

  @ApiPropertyOptional({ description: 'Assignment timestamp (ISO 8601). Ignored when assigneeId is also sent (assignedAt is set to now).' })
  @IsDateString()
  @IsOptional()
  assignedAt?: string;

  @ApiPropertyOptional({ description: 'Cancellation reason. Used when status is set to CANCELLED.' })
  @IsString()
  @IsOptional()
  cancellationReason?: string;

  @ApiPropertyOptional({ description: 'Task execution instructions' })
  @IsString()
  @IsOptional()
  instructions?: string;

  @ApiPropertyOptional({ description: 'Custom metadata object' })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Attachments object' })
  @IsObject()
  @IsOptional()
  attachments?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'Equipment requirement details as JSON object',
  })
  @ValidateIf((o) => o.equipmentRequirement !== undefined)
  @IsObject()
  @IsOptional()
  equipmentRequirement?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'Input requirement details as JSON object (e.g. fertilizers, seeds)',
  })
  @ValidateIf((o) => o.inputRequirement !== undefined)
  @IsObject()
  @IsOptional()
  inputRequirement?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'Personnel requirement (number of people needed)',
  })
  @ValidateIf((o) => o.personnelRequirement !== undefined)
  @IsNumber()
  @IsOptional()
  personnelRequirement?: number;

  @ApiPropertyOptional({
    description: 'Time requirement in hours (estimated duration)',
  })
  @ValidateIf((o) => o.timeRequirement !== undefined)
  @IsNumber()
  @IsOptional()
  timeRequirement?: number;
}
