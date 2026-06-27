import { IsString, IsOptional, IsObject } from 'class-validator';

export class UpdateTaskCategoryDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsObject()
  @IsOptional()
  requiredEntities?: Record<string, boolean>;
}
