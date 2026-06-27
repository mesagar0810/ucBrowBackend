import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsUUID,
} from 'class-validator';
import { CropPlanType } from '../entities/crop-plan.entity';

export class CreateCropPlanDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsUUID()
  @IsNotEmpty()
  farmId: string;

  @IsEnum(CropPlanType)
  @IsOptional()
  type?: CropPlanType;

  @IsString()
  @IsOptional()
  notes?: string;
}
