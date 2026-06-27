import { IsString, IsEnum, IsOptional, IsObject, IsBoolean } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { EquipmentCategory } from '../entities/equipment-category.enum';

export class UpdateEquipmentDto {
  @ApiPropertyOptional({
    description: 'Equipment code',
    example: 'EQ-TRACTOR-001',
  })
  @IsString()
  @IsOptional()
  code?: string;

  @ApiPropertyOptional({
    description: 'Equipment name',
    example: 'Tractor 35 HP',
  })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({
    description: 'Equipment category',
    enum: EquipmentCategory,
  })
  @IsEnum(EquipmentCategory)
  @IsOptional()
  category?: EquipmentCategory;

  @ApiPropertyOptional({
    description: 'Equipment description',
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({
    description: 'Equipment specifications as JSON object',
  })
  @IsObject()
  @IsOptional()
  specifications?: Record<string, any>;

  @ApiPropertyOptional({
    description: 'Is equipment active',
    example: true,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

