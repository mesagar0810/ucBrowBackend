import {
  IsString,
  IsOptional,
  IsNumber,
  IsEnum,
  IsObject,
} from 'class-validator';
import { UnitOfMeasure } from '../../farm/enums/unit-of-measure.enum';

export class UpdatePlotDto {
  @IsString()
  @IsOptional()
  code?: string;

  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  alias?: string;

  @IsNumber()
  @IsOptional()
  area?: number;

  @IsNumber()
  @IsOptional()
  cultivatedArea?: number;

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
