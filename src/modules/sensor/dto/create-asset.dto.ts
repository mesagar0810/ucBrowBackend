import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  IsUUID,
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

export class CreateAssetDto {
  @ApiProperty({ description: 'Asset type UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  assetTypeId: string;

  @ApiProperty({ description: 'Asset name', example: 'Weather Station 1', maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({ description: 'External identifier', example: 'WS-001', maxLength: 64 })
  @IsString()
  @IsOptional()
  @MaxLength(64)
  externalId?: string;

  @ApiPropertyOptional({ description: 'GeoJSON Point location', type: PointDto })
  @ValidateNested()
  @Type(() => PointDto)
  @IsOptional()
  location?: PointDto;

  @ApiPropertyOptional({ description: 'Whether asset is active', example: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
