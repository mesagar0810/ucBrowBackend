import { IsString, IsNotEmpty, IsEnum, IsOptional, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EquipmentCategory } from '../entities/equipment-category.enum';

export class CreateEquipmentDto {
  @ApiProperty({
    description: 'Unique equipment code',
    example: 'EQ-TRACTOR-001',
  })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({
    description: 'Equipment name',
    example: 'Tractor 35 HP',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'Equipment category',
    enum: EquipmentCategory,
    example: EquipmentCategory.TILLAGE,
  })
  @IsEnum(EquipmentCategory)
  @IsNotEmpty()
  category: EquipmentCategory;

  @ApiPropertyOptional({
    description: 'Equipment description',
    example: 'Standard agricultural tractor for land preparation',
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({
    description: 'Equipment specifications as JSON object',
    example: { power: '35 HP', fuelType: 'Diesel' },
  })
  @IsObject()
  @IsOptional()
  specifications?: Record<string, any>;
}

