import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsEnum,
  IsObject,
  IsDateString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TaskMode, TaskPriority } from '../entities/task.entity';

export class CreateTaskDto {
  @ApiPropertyOptional({ description: 'Task title (optional, defaults to category name)', example: 'Apply fertilizer to Plot A' })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiPropertyOptional({ description: 'Detailed task description', example: 'Apply 50kg of NPK fertilizer evenly across the plot' })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  description?: string;

  @ApiProperty({ description: 'Task category UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsString()
  @IsUUID()
  @IsNotEmpty()
  categoryId: string;

  @ApiPropertyOptional({ description: 'Task mode', enum: TaskMode, example: 'individual' })
  @IsEnum(TaskMode)
  @IsOptional()
  mode?: TaskMode;

  @ApiPropertyOptional({ description: 'Task priority', enum: TaskPriority, example: 'MEDIUM' })
  @IsEnum(TaskPriority)
  @IsOptional()
  priority?: TaskPriority;

  @ApiPropertyOptional({ description: 'Assignee user UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsString()
  @IsUUID()
  @IsOptional()
  assigneeId?: string;

  @ApiPropertyOptional({ description: 'Due date (ISO 8601)', example: '2024-12-31T23:59:59Z' })
  @IsDateString()
  @IsOptional()
  dueDate?: string;

  @ApiPropertyOptional({ description: 'Scheduled date (ISO 8601)', example: '2024-01-15T09:00:00Z' })
  @IsDateString()
  @IsOptional()
  scheduledDate?: string;

  @ApiPropertyOptional({ description: 'Farm UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsString()
  @IsUUID()
  @IsOptional()
  farmId?: string;

  @ApiPropertyOptional({ description: 'Plot UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsString()
  @IsUUID()
  @IsOptional()
  plotId?: string;

  @ApiPropertyOptional({ description: 'Crop plan UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsString()
  @IsUUID()
  @IsOptional()
  cropPlanId?: string;

  @ApiPropertyOptional({ description: 'Cultivation UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsString()
  @IsUUID()
  @IsOptional()
  cultivationId?: string;

  @ApiPropertyOptional({ description: 'Crop UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsString()
  @IsUUID()
  @IsOptional()
  cropId?: string;

  @ApiPropertyOptional({ description: 'Assignment timestamp (ISO 8601)', example: '2024-01-01T10:00:00Z' })
  @IsDateString()
  @IsOptional()
  assignedAt?: string;

  @ApiPropertyOptional({ description: 'Task execution instructions', example: 'Follow safety checklist and use PPE.' })
  @IsString()
  @IsOptional()
  instructions?: string;

  @ApiPropertyOptional({ description: 'Custom metadata object', example: { customField: 'value' } })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Attachments object', example: { images: ['url1', 'url2'] } })
  @IsObject()
  @IsOptional()
  attachments?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'Equipment requirement details as JSON object',
    example: { tractor: 1, sprayer: 1 },
  })
  @IsObject()
  @IsOptional()
  equipmentRequirement?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'Input requirement details as JSON object (e.g. fertilizers, seeds)',
    example: { ureaKg: 50, seedKg: 10 },
  })
  @IsObject()
  @IsOptional()
  inputRequirement?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'Personnel requirement (number of people needed)',
    example: 5,
  })
  @IsNumber()
  @IsOptional()
  personnelRequirement?: number;

  @ApiPropertyOptional({
    description: 'Time requirement in hours (estimated duration)',
    example: 8,
  })
  @IsNumber()
  @IsOptional()
  timeRequirement?: number;
}
