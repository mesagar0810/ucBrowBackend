import {
  IsString,
  IsOptional,
  IsEnum,
  IsObject,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { HarvestType } from '../entities/harvest-type.enum';

export class CyclesDto {
  @IsOptional()
  totalCycle?: number;

  @IsOptional()
  cropCycle?: number;

  @IsOptional()
  maturityCycleDays?: number;

  @IsOptional()
  growthCycleDays?: number;

  @IsOptional()
  harvestCycleDays?: number;

  @IsOptional()
  numberOfCropCycle?: number;
}

export class UpdateVarietyDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  code?: string;

  @IsEnum(HarvestType)
  @IsOptional()
  harvestType?: HarvestType;

  @IsString()
  @IsOptional()
  description?: string;

  @IsObject()
  @IsOptional()
  @ValidateNested()
  @Type(() => CyclesDto)
  cycles?: CyclesDto;
}
