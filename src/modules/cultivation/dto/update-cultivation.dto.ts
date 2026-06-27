import { IsString, IsOptional, IsDateString, IsEnum } from 'class-validator';
import { CultivationStage } from '../entities/cultivation.entity';

export class UpdateCultivationDto {
  @IsString()
  @IsOptional()
  cropVarietyId?: string;

  @IsString()
  @IsOptional()
  plotId?: string;

  @IsEnum(CultivationStage)
  @IsOptional()
  stage?: CultivationStage;

  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsDateString()
  @IsOptional()
  endDate?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}
