import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsUUID,
  IsObject,
  IsNumber,
  IsDateString,
  IsEnum,
  ValidateIf,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TaskStatus } from '../../task/entities/task.entity';

export class CreateActivityDto {
  // VALIDATION RELAXED: Using ValidateIf to allow extra fields in request body
  // Users can send context, captureAt, or any custom fields - they will be ignored

  @ApiPropertyOptional({ description: 'Associated task UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ValidateIf((o) => o.taskId !== undefined)
  @IsString()
  @IsUUID()
  @IsOptional()
  taskId?: string;

  @ApiProperty({ description: 'Activity type', example: 'Fertilizer Application' })
  @ValidateIf((o) => o.type !== undefined)
  @IsString()
  @IsNotEmpty()
  type: string;

  @ApiPropertyOptional({ description: 'Farm UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ValidateIf((o) => o.farmId !== undefined)
  @IsString()
  @IsUUID()
  @IsOptional()
  farmId?: string;

  @ApiPropertyOptional({ description: 'Plot UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ValidateIf((o) => o.plotId !== undefined)
  @IsString()
  @IsUUID()
  @IsOptional()
  plotId?: string;

  @ApiPropertyOptional({ description: 'Crop plan UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ValidateIf((o) => o.cropPlanId !== undefined)
  @IsString()
  @IsUUID()
  @IsOptional()
  cropPlanId?: string;

  @ApiPropertyOptional({ description: 'Cultivation UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ValidateIf((o) => o.cultivationId !== undefined)
  @IsString()
  @IsUUID()
  @IsOptional()
  cultivationId?: string;

  @ApiPropertyOptional({ description: 'Executor user UUID', example: '123e4567-e89b-12d3-a456-422614174000' })
  @ValidateIf((o) => o.executorId !== undefined)
  @IsString()
  @IsUUID()
  @IsOptional()
  executorId?: string;

  @ApiPropertyOptional({ description: 'Activity description', example: 'Applied NPK fertilizer across the plot' })
  @ValidateIf((o) => o.description !== undefined)
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ description: 'GeoJSON Point location', example: { type: 'Point', coordinates: [77.5946, 12.9716] } })
  @ValidateIf((o) => o.geoLocation !== undefined)
  @IsObject()
  @IsOptional()
  geoLocation?: { type: 'Point'; coordinates: [number, number] };

  @ApiPropertyOptional({ description: 'Number of laborers', example: 5 })
  @ValidateIf((o) => o.labourCount !== undefined)
  @IsNumber()
  @IsOptional()
  labourCount?: number;

  @ApiPropertyOptional({ description: 'Total labor hours', example: 8.5 })
  @ValidateIf((o) => o.labourHours !== undefined)
  @IsNumber()
  @IsOptional()
  labourHours?: number;

  @ApiPropertyOptional({ description: 'Input usage details', example: { fertilizer: '50kg NPK' } })
  @ValidateIf((o) => o.inputUsage !== undefined)
  @IsObject()
  @IsOptional()
  inputUsage?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Machinery usage details', example: { tractor: '2 hours' } })
  @ValidateIf((o) => o.machineryUsage !== undefined)
  @IsObject()
  @IsOptional()
  machineryUsage?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Activity start time (ISO 8601)', example: '2024-01-15T09:00:00Z' })
  @ValidateIf((o) => o.startedAt !== undefined)
  @IsDateString()
  @IsOptional()
  startedAt?: string;

  @ApiPropertyOptional({ description: 'Activity end time (ISO 8601)', example: '2024-01-15T17:00:00Z' })
  @ValidateIf((o) => o.endedAt !== undefined)
  @IsDateString()
  @IsOptional()
  endedAt?: string;

  @ApiPropertyOptional({ description: 'Activity status', enum: TaskStatus, example: TaskStatus.COMPLETED })
  @ValidateIf((o) => o.status !== undefined)
  @IsEnum(TaskStatus)
  @IsOptional()
  status?: TaskStatus;
}
