import {
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
  ValidateNested,
  IsArray,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class PointDto {
  @ApiProperty({ description: 'GeoJSON type', example: 'Point' })
  @IsString()
  @IsNotEmpty()
  type: 'Point';

  @ApiProperty({ description: 'Coordinates [longitude, latitude]', example: [77.5946, 12.9716] })
  @IsArray()
  coordinates: [number, number];
}

export class CreateObservationDto {
  @ApiProperty({ description: 'Data stream UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  dataStreamId: string;

  @ApiProperty({ description: 'Timestamp when observation was recorded', example: '2024-01-01T12:00:00Z' })
  @IsDateString()
  observedAt: string;

  @ApiPropertyOptional({ description: 'Numeric value of observation', example: 25.5 })
  @IsNumber()
  @IsOptional()
  valueNumeric?: number;

  @ApiPropertyOptional({ description: 'Text value of observation', example: 'Sunny' })
  @IsString()
  @IsOptional()
  valueText?: string;

  @ApiPropertyOptional({ description: 'GeoJSON Point location', type: PointDto })
  @ValidateNested()
  @Type(() => PointDto)
  @IsOptional()
  location?: PointDto;

  @ApiPropertyOptional({ description: 'Entity type (e.g., farm, plot)', example: 'farm' })
  @IsString()
  @IsOptional()
  entityType?: string;

  @ApiPropertyOptional({ description: 'Entity UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsString()
  @IsOptional()
  entityId?: string;

  @ApiPropertyOptional({ description: 'Entity name', example: 'Farm A' })
  @IsString()
  @IsOptional()
  entityName?: string;

  @ApiPropertyOptional({ description: 'Quality flag (0=good, 1=suspect, 2=bad, 3=missing)', example: 0, minimum: 0, maximum: 3 })
  @IsInt()
  @Min(0)
  @Max(3)
  @IsOptional()
  qualityFlag?: number;
}

export class CreateObservationBatchDto {
  @ApiProperty({ description: 'Data stream UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  dataStreamId: string;

  @ApiProperty({ description: 'Array of observations', type: [CreateObservationDto] })
  @ValidateNested({ each: true })
  @Type(() => CreateObservationDto)
  observations: CreateObservationDto[];
}
