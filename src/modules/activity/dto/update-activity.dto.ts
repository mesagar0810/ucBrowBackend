import {
  IsString,
  IsOptional,
  IsUUID,
  IsObject,
  IsNumber,
  IsDateString,
  IsEnum,
  ValidateIf,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { TaskStatus } from '../../task/entities/task.entity';

export class UpdateActivityDto {
  // VALIDATION RELAXED: Using ValidateIf to allow extra fields in request body
  // Users can send context, captureAt, or any custom fields - they will be ignored

  @ApiPropertyOptional({ description: 'Associated task UUID' })
  @ValidateIf((o) => o.taskId !== undefined)
  @IsString()
  @IsUUID()
  @IsOptional()
  taskId?: string;

  @ApiPropertyOptional({ description: 'Activity type' })
  @ValidateIf((o) => o.type !== undefined)
  @IsString()
  @IsOptional()
  type?: string;

  @ApiPropertyOptional({ description: 'Farm UUID' })
  @ValidateIf((o) => o.farmId !== undefined)
  @IsString()
  @IsUUID()
  @IsOptional()
  farmId?: string;

  @ApiPropertyOptional({ description: 'Plot UUID' })
  @ValidateIf((o) => o.plotId !== undefined)
  @IsString()
  @IsUUID()
  @IsOptional()
  plotId?: string;

  @ApiPropertyOptional({ description: 'Crop plan UUID' })
  @ValidateIf((o) => o.cropPlanId !== undefined)
  @IsString()
  @IsUUID()
  @IsOptional()
  cropPlanId?: string;

  @ApiPropertyOptional({ description: 'Cultivation UUID' })
  @ValidateIf((o) => o.cultivationId !== undefined)
  @IsString()
  @IsUUID()
  @IsOptional()
  cultivationId?: string;

  @ApiPropertyOptional({ description: 'Executor user UUID' })
  @ValidateIf((o) => o.executorId !== undefined)
  @IsString()
  @IsUUID()
  @IsOptional()
  executorId?: string;

  @ApiPropertyOptional({ description: 'Activity description' })
  @ValidateIf((o) => o.description !== undefined)
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ description: 'GeoJSON Point location' })
  @ValidateIf((o) => o.geoLocation !== undefined)
  @IsObject()
  @IsOptional()
  geoLocation?: { type: 'Point'; coordinates: [number, number] };

  @ApiPropertyOptional({ description: 'Number of laborers' })
  @ValidateIf((o) => o.labourCount !== undefined)
  @IsNumber()
  @IsOptional()
  labourCount?: number;

  @ApiPropertyOptional({ description: 'Total labor hours' })
  @ValidateIf((o) => o.labourHours !== undefined)
  @IsNumber()
  @IsOptional()
  labourHours?: number;

  @ApiPropertyOptional({ description: 'Input usage details' })
  @ValidateIf((o) => o.inputUsage !== undefined)
  @IsObject()
  @IsOptional()
  inputUsage?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Machinery usage details' })
  @ValidateIf((o) => o.machineryUsage !== undefined)
  @IsObject()
  @IsOptional()
  machineryUsage?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Activity start time (ISO 8601)' })
  @ValidateIf((o) => o.startedAt !== undefined)
  @IsDateString()
  @IsOptional()
  startedAt?: string;

  @ApiPropertyOptional({ description: 'Activity end time (ISO 8601)' })
  @ValidateIf((o) => o.endedAt !== undefined)
  @IsDateString()
  @IsOptional()
  endedAt?: string;

  @ApiPropertyOptional({ description: 'Activity status', enum: TaskStatus })
  @ValidateIf((o) => o.status !== undefined)
  @IsEnum(TaskStatus)
  @IsOptional()
  status?: TaskStatus;
}
