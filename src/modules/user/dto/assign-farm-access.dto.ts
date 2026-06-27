import { IsArray, IsOptional, IsString, IsUUID } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class AssignFarmAccessDto {
  @ApiPropertyOptional({
    description: 'Array of farm UUIDs for access control. null/undefined = all farms access, [] = no farms, [uuid1, uuid2] = specific farms',
    type: [String],
    example: ['123e4567-e89b-12d3-a456-426614174000', '987fcdeb-51a2-43f7-b9e6-123456789abc'],
  })
  @IsArray()
  @IsString({ each: true })
  @IsUUID('4', { each: true })
  @IsOptional()
  farmIds?: string[]; // null/undefined = all farms access, [] = no farms, [uuid1, uuid2] = specific farms
}
