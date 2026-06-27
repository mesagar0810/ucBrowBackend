import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class CreateUserDeletionRequestDto {
  @ApiPropertyOptional({ description: 'Optional reason for the deletion request' })
  @IsString()
  @IsOptional()
  reason?: string;

  @ApiPropertyOptional({
    description:
      'Where the request originated (e.g. MOBILE_APP, WEB). Falls back to User-Agent if omitted.',
  })
  @IsString()
  @IsOptional()
  source?: string;
}
