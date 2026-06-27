import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateAssetTypeDto {
  @IsString()
  @IsOptional()
  @MaxLength(50)
  name?: string;

  @IsBoolean()
  @IsOptional()
  isDynamic?: boolean;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsString()
  @IsOptional()
  description?: string;
}
