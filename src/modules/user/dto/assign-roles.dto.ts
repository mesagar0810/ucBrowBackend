import { IsArray, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AssignRolesDto {
  @ApiProperty({
    description: 'Array of role UUIDs to assign to the user',
    type: [String],
    example: ['123e4567-e89b-12d3-a456-426614174000', '987fcdeb-51a2-43f7-b9e6-123456789abc'],
  })
  @IsArray()
  @IsUUID('4', { each: true })
  roleIds: string[];
}
