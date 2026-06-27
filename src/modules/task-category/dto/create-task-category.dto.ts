import { IsString, IsNotEmpty, IsOptional, IsObject } from 'class-validator';

export class CreateTaskCategoryDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsObject()
  @IsOptional()
  requiredEntities?: Record<string, boolean>;
}
