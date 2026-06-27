import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsObject, IsOptional } from 'class-validator';

export class UpdatePreferencesDto {
  @ApiPropertyOptional({
    description: 'User preferences as key-value JSON object',
    type: 'object',
    additionalProperties: true,
    example: {
      theme: 'dark',
      timezone: 'UTC',
      notifications: {
        push: true,
      },
    },
  })
  @IsObject()
  @IsOptional()
  preferences?: Record<string, any> | null;
}
