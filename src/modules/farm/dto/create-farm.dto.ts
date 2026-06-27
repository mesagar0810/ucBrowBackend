import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  IsEnum,
  IsObject,
} from 'class-validator';
import { UnitOfMeasure } from '../enums/unit-of-measure.enum';

export class CreateFarmDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsOptional()
  odooId?: string;

  @IsString()
  @IsOptional()
  locationAddress?: string;

  @IsString()
  @IsOptional()
  ownerId?: string;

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
