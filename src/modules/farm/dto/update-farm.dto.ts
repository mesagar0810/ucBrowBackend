import {
  IsString,
  IsOptional,
  IsNumber,
  IsEnum,
  IsObject,
} from 'class-validator';
import { UnitOfMeasure } from '../enums/unit-of-measure.enum';

export class UpdateFarmDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  odooId?: string;

  @IsString()
  @IsOptional()
  locationAddress?: string;

  @IsNumber()
  @IsOptional()
  area?: number;

  @IsEnum(UnitOfMeasure)
  @IsOptional()
  areaUnit?: UnitOfMeasure;

  @IsObject()
  @IsOptional()
  boundary?: any;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}
