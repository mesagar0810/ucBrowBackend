import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsUUID,
  IsDateString,
  IsEnum,
} from 'class-validator';
import { CultivationStage } from '../entities/cultivation.entity';

export class CreateCultivationDto {
  @IsString()
  @IsUUID()
  @IsNotEmpty()
  cropPlanId: string;

  @IsString()
  @IsUUID()
  @IsNotEmpty()
  cropVarietyId: string;

  @IsString()
  @IsUUID()
  @IsNotEmpty()
  plotId: string;

  @IsEnum(CultivationStage)
  @IsOptional()
  stage?: CultivationStage;

  @IsDateString()
  @IsNotEmpty()
  startDate: string;

  @IsDateString()
  @IsOptional()
  endDate?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}
