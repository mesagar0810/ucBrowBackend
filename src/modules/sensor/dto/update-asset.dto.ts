import {
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
  IsArray,
} from 'class-validator';
import { Type } from 'class-transformer';

class PointDto {
  @IsString()
  type: 'Point';

  @IsArray()
  coordinates: [number, number];
}

export class UpdateAssetDto {
  @IsString()
  @IsOptional()
  @MaxLength(100)
  name?: string;

  @IsString()
  @IsOptional()
  @MaxLength(64)
  externalId?: string;

  @ValidateNested()
  @Type(() => PointDto)
  @IsOptional()
  location?: PointDto;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
