import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsUUID,
  IsObject,
} from 'class-validator';

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePopDto {
  @ApiProperty({
    description: 'Unique POP code',
    example: 'POP-CHILLI-001',
  })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({
    description: 'POP name',
    example: 'Chilli Production Standard',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({
    description: 'Short description of this POP',
    example: 'Standard agronomic practice for chilli cultivation',
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({
    description: 'Crop ID (UUID) — optional, can be set later via PATCH',
    example: '770e8400-e29b-41d4-a716-446655440002',
  })
  @IsUUID()
  @IsOptional()
  cropId?: string;

  @ApiPropertyOptional({
    description: 'Variety ID (UUID)',
    example: '880e8400-e29b-41d4-a716-446655440003',
  })
  @IsUUID()
  @IsOptional()
  varietyId?: string;

  @ApiProperty({
    description: 'Full POP content as flexible JSON (stages, tasks, inputs, etc.)',
    example: {
      totalDurationDays: 180,
      stages: [
        {
          stageName: 'Land Preparation',
          stageOrder: 1,
          startDay: 1,
          endDay: 15,
          tasks: [{ taskName: 'Deep ploughing', taskOrder: 1 }],
        },
      ],
    },
    type: 'object',
    additionalProperties: true,
  })
  @IsObject()
  @IsNotEmpty()
  data: Record<string, any>;

}
