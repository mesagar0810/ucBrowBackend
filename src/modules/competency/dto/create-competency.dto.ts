import { IsString, IsNotEmpty, IsEnum, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CompetencyLevel } from '../entities/competency-level.enum';

export class CreateCompetencyDto {
  @ApiProperty({
    description: 'Unique competency code',
    example: 'COMP-SPRAY-001',
  })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({
    description: 'Competency name',
    example: 'Foliar Spray Application',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'Competency level',
    enum: CompetencyLevel,
    example: CompetencyLevel.INTERMEDIATE,
  })
  @IsEnum(CompetencyLevel)
  @IsNotEmpty()
  level: CompetencyLevel;

  @ApiPropertyOptional({
    description: 'Competency description',
    example: 'Ability to properly mix and apply foliar sprays',
  })
  @IsString()
  @IsOptional()
  description?: string;
}

