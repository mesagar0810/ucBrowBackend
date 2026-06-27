import { IsString, IsNotEmpty, IsOptional, IsIn } from 'class-validator';

export class CreatePermissionDto {
  @IsString()
  @IsNotEmpty()
  resource: string;

  @IsString()
  @IsNotEmpty()
  @IsIn(['create', 'read', 'update', 'delete', 'list', 'manage'])
  action: string;

  @IsString()
  @IsOptional()
  description?: string;
}
