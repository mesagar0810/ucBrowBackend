import { IsString, IsOptional, IsIn } from 'class-validator';

export class UpdatePermissionDto {
  @IsString()
  @IsOptional()
  resource?: string;

  @IsString()
  @IsIn(['create', 'read', 'update', 'delete', 'list', 'manage'])
  @IsOptional()
  action?: string;

  @IsString()
  @IsOptional()
  description?: string;
}
