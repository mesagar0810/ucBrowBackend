import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { DataStreamType } from '../entities/data-stream.entity';

const DataStreamTypeValues: DataStreamType[] = [
  'numeric',
  'text',
  'boolean',
  'json',
];

export class CreateDataStreamDto {
  @ApiProperty({ description: 'Asset UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  assetId: string;

  @ApiProperty({ description: 'Data stream name', example: 'Temperature', maxLength: 80 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name: string;

  @ApiPropertyOptional({ description: 'Unit of measurement', example: '°C', maxLength: 20 })
  @IsString()
  @IsOptional()
  @MaxLength(20)
  unit?: string;

  @ApiProperty({ description: 'Data type', enum: DataStreamTypeValues, example: 'numeric' })
  @IsEnum(DataStreamTypeValues)
  dataType: DataStreamType;

  @ApiPropertyOptional({ description: 'Whether this is a forecast stream', example: false })
  @IsBoolean()
  @IsOptional()
  isForecast?: boolean;
}
