import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsObject,
  IsUUID,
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

export class CreateVarietyDto {
  @IsUUID()
  @IsNotEmpty()
  cropId: string;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsOptional()
  code?: string;

  @IsEnum(HarvestType)
  @IsNotEmpty()
  harvestType: HarvestType;

  @IsString()
  @IsOptional()
  description?: string;

  @IsObject()
  @IsOptional()
  @ValidateNested()
  @Type(() => CyclesDto)
  cycles?: CyclesDto;
}
