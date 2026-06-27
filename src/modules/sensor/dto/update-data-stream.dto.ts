import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import type { DataStreamType } from '../entities/data-stream.entity';

const DataStreamTypeValues: DataStreamType[] = [
  'numeric',
  'text',
  'boolean',
  'json',
];

export class UpdateDataStreamDto {
  @IsString()
  @IsOptional()
  @MaxLength(80)
  name?: string;

  @IsString()
  @IsOptional()
  @MaxLength(20)
  unit?: string;

  @IsEnum(DataStreamTypeValues)
  @IsOptional()
  dataType?: DataStreamType;

  @IsBoolean()
  @IsOptional()
  isForecast?: boolean;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
