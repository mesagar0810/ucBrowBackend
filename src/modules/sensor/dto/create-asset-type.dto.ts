import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateAssetTypeDto {
  @ApiProperty({ description: 'Asset type name', example: 'Weather Station', maxLength: 50 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  name: string;

  @ApiPropertyOptional({ description: 'Whether asset type is dynamic (mobile)', example: false })
  @IsBoolean()
  @IsOptional()
  isDynamic?: boolean;

  @ApiPropertyOptional({ description: 'Whether asset type is active', example: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiPropertyOptional({ description: 'Asset type description', example: 'IoT weather monitoring station' })
  @IsString()
  @IsOptional()
  description?: string;
}
