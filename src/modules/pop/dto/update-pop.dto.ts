import {
  IsString,
  IsOptional,
  IsUUID,
  IsObject,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdatePopDto {
  @ApiPropertyOptional({
    description: 'POP code (identity field)',
    example: 'POP-CHILLI-001',
  })
  @IsString()
  @IsOptional()
  code?: string;

  @ApiPropertyOptional({
    description: 'POP name (identity field)',
    example: 'Chilli Production Standard v2',
  })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({
    description: 'Short description of this POP',
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({
    description: 'Crop ID (UUID)',
  })
  @IsUUID()
  @IsOptional()
  cropId?: string;

  @ApiPropertyOptional({
    description: 'Variety ID (UUID)',
  })
  @IsUUID()
  @IsOptional()
  varietyId?: string;

  @ApiPropertyOptional({
    description:
      'New POP content snapshot as flexible JSON. ' +
      'Providing this field creates a new version automatically (previous version is archived).',
    example: { totalDurationDays: 200, stages: [] },
    type: 'object',
    additionalProperties: true,
  })
  @IsObject()
  @IsOptional()
  data?: Record<string, any>;

}
