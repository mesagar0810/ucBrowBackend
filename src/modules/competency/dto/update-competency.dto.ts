import { IsString, IsEnum, IsOptional, IsBoolean } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { CompetencyLevel } from '../entities/competency-level.enum';

export class UpdateCompetencyDto {
  @ApiPropertyOptional({
    description: 'Competency code',
    example: 'COMP-SPRAY-001',
  })
  @IsString()
  @IsOptional()
  code?: string;

  @ApiPropertyOptional({
    description: 'Competency name',
    example: 'Foliar Spray Application',
  })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({
    description: 'Competency level',
    enum: CompetencyLevel,
  })
  @IsEnum(CompetencyLevel)
  @IsOptional()
  level?: CompetencyLevel;

  @ApiPropertyOptional({
    description: 'Competency description',
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({
    description: 'Is competency active',
    example: true,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

