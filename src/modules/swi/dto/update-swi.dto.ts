import {
  IsString,
  IsEnum,
  IsOptional,
  IsArray,
  IsNumber,
  Min,
  IsBoolean,
  ValidateNested,
  IsUrl,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { SwiCategory } from '../entities/swi-category.enum';
import { SwiStatus } from '../entities/swi-status.enum';
import {
  SwiStepDto,
  SwiEquipmentRequiredDto,
  SwiInputRequiredDto,
  SwiConsumableRequiredDto,
  SwiCompetencyRequiredDto,
  SwiPrerequisiteSwiDto,
} from './create-swi.dto';

export class UpdateSwiDto {
  @ApiPropertyOptional({
    description: 'SWI code',
    example: 'ST-002',
  })
  @IsString()
  @IsOptional()
  code?: string;

  @ApiPropertyOptional({
    description: 'SWI title',
    example: 'Rhizome treatment',
  })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiPropertyOptional({
    description: 'Short description',
    example: 'Brief description of the SWI procedure',
  })
  @IsString()
  @IsOptional()
  shortDescription?: string;

  @ApiPropertyOptional({
    description: 'Version',
    example: '1.0',
  })
  @IsString()
  @IsOptional()
  version?: string;

  @ApiPropertyOptional({
    description: 'Is current version',
    example: true,
  })
  @IsBoolean()
  @IsOptional()
  isCurrentVersion?: boolean;

  @ApiPropertyOptional({
    description: 'SWI category',
    enum: SwiCategory,
  })
  @IsEnum(SwiCategory)
  @IsOptional()
  category?: SwiCategory;

  @ApiPropertyOptional({
    description: 'SWI status',
    enum: SwiStatus,
  })
  @IsEnum(SwiStatus)
  @IsOptional()
  status?: SwiStatus;

  @ApiPropertyOptional({
    description: 'Author',
  })
  @IsString()
  @IsOptional()
  author?: string;

  @ApiPropertyOptional({
    description: 'Reviewer',
  })
  @IsString()
  @IsOptional()
  reviewer?: string;

  @ApiPropertyOptional({
    description: 'Personnel required per acre',
    example: 2.0,
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  personnelRequiredPerAcre?: number;

  @ApiPropertyOptional({
    description: 'Estimated time per acre (HH:MM:SS format)',
    example: '02:00:00',
  })
  @IsString()
  @IsOptional()
  estimatedTimePerAcre?: string;

  @ApiPropertyOptional({
    description: 'Prerequisite SWIs',
    type: [SwiPrerequisiteSwiDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SwiPrerequisiteSwiDto)
  @IsOptional()
  prerequisiteSwis?: SwiPrerequisiteSwiDto[];

  @ApiPropertyOptional({
    description: 'Alternative SWIs',
    type: [SwiPrerequisiteSwiDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SwiPrerequisiteSwiDto)
  @IsOptional()
  alternativeSwis?: SwiPrerequisiteSwiDto[];

  @ApiPropertyOptional({
    description: 'Equipment required',
    type: [SwiEquipmentRequiredDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SwiEquipmentRequiredDto)
  @IsOptional()
  equipmentRequired?: SwiEquipmentRequiredDto[];

  @ApiPropertyOptional({
    description: 'Inputs required',
    type: [SwiInputRequiredDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SwiInputRequiredDto)
  @IsOptional()
  inputsRequired?: SwiInputRequiredDto[];

  @ApiPropertyOptional({
    description: 'Consumables required',
    type: [SwiConsumableRequiredDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SwiConsumableRequiredDto)
  @IsOptional()
  consumablesRequired?: SwiConsumableRequiredDto[];

  @ApiPropertyOptional({
    description: 'Competencies required',
    type: [SwiCompetencyRequiredDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SwiCompetencyRequiredDto)
  @IsOptional()
  competenciesRequired?: SwiCompetencyRequiredDto[];

  @ApiPropertyOptional({
    description: 'Steps',
    type: [SwiStepDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SwiStepDto)
  @IsOptional()
  steps?: SwiStepDto[];

  @ApiPropertyOptional({
    description: 'Operational notes',
  })
  @IsString()
  @IsOptional()
  operationalNotes?: string;

  @ApiPropertyOptional({
    description: 'Safety warnings',
  })
  @IsString()
  @IsOptional()
  safetyWarnings?: string;

  @ApiPropertyOptional({
    description: 'Video URL',
  })
  @IsUrl()
  @IsOptional()
  videoUrl?: string;

  @ApiPropertyOptional({
    description: 'Video thumbnail URL',
  })
  @IsUrl()
  @IsOptional()
  videoThumbnail?: string;
}

