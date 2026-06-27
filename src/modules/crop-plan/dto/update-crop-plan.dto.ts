import { IsString, IsOptional, IsEnum, IsDateString } from 'class-validator';
import { CropPlanStatus } from '../entities/crop-plan.entity';

export class UpdateCropPlanDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsEnum(CropPlanStatus)
  @IsOptional()
  status?: CropPlanStatus;

  @IsString()
  @IsOptional()
  notes?: string;

  @IsDateString()
  @IsOptional()
  startedAt?: string;

  @IsDateString()
  @IsOptional()
  endedAt?: string;
}
