import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsEnum,
  IsObject,
  IsUUID,
} from 'class-validator';
import { UnitOfMeasure } from '../../farm/enums/unit-of-measure.enum';

export class CreatePlotDto {
  @IsString()
  @IsUUID()
  @IsNotEmpty()
  farmId: string;

  @IsString()
  @IsNotEmpty()
  code: string;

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
