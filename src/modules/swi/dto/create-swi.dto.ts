import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsOptional,
  IsArray,
  IsObject,
  IsNumber,
  Min,
  ValidateNested,
  IsUrl,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SwiCategory } from '../entities/swi-category.enum';
import { SwiStatus } from '../entities/swi-status.enum';

export class SwiStepImageDto {
  @ApiProperty({ description: 'Image URL', example: 'https://storage.example.com/swi/st-002/step-1-mixing.jpg' })
  @IsUrl()
  @IsNotEmpty()
  url: string;

  @ApiPropertyOptional({ description: 'Image caption', example: 'Mixing bioagents in water' })
  @IsString()
  @IsOptional()
  caption?: string;

  @ApiProperty({ description: 'Image order', example: 1 })
  @IsNumber()
  @IsNotEmpty()
  order: number;
}

export class SwiStepVideoDto {
  @ApiProperty({ description: 'Video URL', example: 'https://storage.example.com/swi/st-002/step-2-soaking-process.mp4' })
  @IsUrl()
  @IsNotEmpty()
  url: string;

  @ApiPropertyOptional({ description: 'Video thumbnail URL' })
  @IsUrl()
  @IsOptional()
  thumbnail?: string;

  @ApiPropertyOptional({ description: 'Video duration in seconds', example: 180 })
  @IsNumber()
  @IsOptional()
  duration?: number;

  @ApiPropertyOptional({ description: 'Video caption' })
  @IsString()
  @IsOptional()
  caption?: string;
}

export class SwiStepDto {
  @ApiProperty({ description: 'Step order', example: 0 })
  @IsNumber()
  @IsNotEmpty()
  stepOrder: number;

  @ApiProperty({ description: 'Step title', example: 'Prepare the treatment solution' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ description: 'Step description', example: '- Mix Trichoderma and Pseudomonas in water\n- Ensure proper dilution' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiPropertyOptional({ description: 'Step images', type: [SwiStepImageDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SwiStepImageDto)
  @IsOptional()
  images?: SwiStepImageDto[];

  @ApiPropertyOptional({ description: 'Step videos', type: [SwiStepVideoDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SwiStepVideoDto)
  @IsOptional()
  videos?: SwiStepVideoDto[];
}

export class SwiEquipmentRequiredDto {
  @ApiProperty({ description: 'Equipment code', example: 'EQ-SPRAYER-001' })
  @IsString()
  @IsNotEmpty()
  equipmentCode: string;

  @ApiProperty({ description: 'Equipment name', example: 'Knapsack Sprayer' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: 'Quantity', example: 1 })
  @IsNumber()
  @Min(1)
  @IsNotEmpty()
  quantity: number;
}

export class SwiInputRequiredDto {
  @ApiProperty({ description: 'Input code', example: 'P001' })
  @IsString()
  @IsNotEmpty()
  inputCode: string;

  @ApiProperty({ description: 'Input name', example: 'Trichoderma viride' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: 'Quantity', example: 3.0 })
  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  quantity: number;

  @ApiProperty({ description: 'Unit of measure', example: 'ML' })
  @IsString()
  @IsNotEmpty()
  uom: string;
}

export class SwiConsumableRequiredDto {
  @ApiProperty({ description: 'Consumable name', example: 'Rhizomes' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: 'Quantity', example: 1000 })
  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  quantity: number;

  @ApiProperty({ description: 'Unit of measure', example: 'NUMBERS' })
  @IsString()
  @IsNotEmpty()
  uom: string;

  @ApiPropertyOptional({ description: 'Description', example: 'Healthy rhizomes for treatment' })
  @IsString()
  @IsOptional()
  description?: string;
}

export class SwiCompetencyRequiredDto {
  @ApiProperty({ description: 'Competency code', example: 'COMP-SEED-001' })
  @IsString()
  @IsNotEmpty()
  competencyCode: string;

  @ApiProperty({ description: 'Competency name', example: 'Seed Treatment' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: 'Competency level', example: 'BASIC' })
  @IsString()
  @IsNotEmpty()
  competencyLevel: string;
}

export class SwiPrerequisiteSwiDto {
  @ApiProperty({ description: 'SWI code', example: 'ST-001' })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({ description: 'SWI title', example: 'Seed Preparation' })
  @IsString()
  @IsNotEmpty()
  title: string;
}

export class CreateSwiDto {
  @ApiProperty({
    description: 'Unique SWI code',
    example: 'ST-002',
  })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({
    description: 'SWI title',
    example: 'Rhizome treatment',
  })
  @IsString()
  @IsNotEmpty()
  title: string;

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
    default: '1.0',
  })
  @IsString()
  @IsOptional()
  version?: string;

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
    default: SwiStatus.DRAFT,
  })
  @IsEnum(SwiStatus)
  @IsOptional()
  status?: SwiStatus;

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
    example: 'Ensure solution is prepared fresh. Do not store treated rhizomes for more than 2 hours before planting.',
  })
  @IsString()
  @IsOptional()
  operationalNotes?: string;

  @ApiPropertyOptional({
    description: 'Safety warnings',
    example: 'Wear gloves and mask when handling bioagents. Avoid direct contact with skin.',
  })
  @IsString()
  @IsOptional()
  safetyWarnings?: string;

  @ApiPropertyOptional({
    description: 'Video URL',
    example: 'https://storage.example.com/swi/st-002/complete-procedure.mp4',
  })
  @IsUrl()
  @IsOptional()
  videoUrl?: string;

  @ApiPropertyOptional({
    description: 'Video thumbnail URL',
    example: 'https://storage.example.com/swi/st-002/video-thumb.jpg',
  })
  @IsUrl()
  @IsOptional()
  videoThumbnail?: string;
}

