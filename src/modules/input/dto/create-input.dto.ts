import { IsString, IsNotEmpty, IsEnum, IsOptional, IsNumber, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { InputType } from '../entities/input-type.enum';
import { UnitOfMeasure } from '../../farm/enums/unit-of-measure.enum';

export class CreateInputDto {
  @ApiProperty({
    description: 'Unique input code',
    example: 'F001',
  })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({
    description: 'Input name',
    example: 'Compost',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'Input type',
    enum: InputType,
    example: InputType.ORGANIC_MANURE,
  })
  @IsEnum(InputType)
  @IsNotEmpty()
  type: InputType;

  @ApiProperty({
    description: 'Default unit of measure',
    enum: UnitOfMeasure,
    example: UnitOfMeasure.KG,
  })
  @IsEnum(UnitOfMeasure)
  @IsNotEmpty()
  defaultUom: UnitOfMeasure;

  @ApiPropertyOptional({
    description: 'Reference cost per unit',
    example: 2.5,
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  referenceCostPerUnit?: number;

  @ApiPropertyOptional({
    description: 'Input description',
  })
  @IsString()
  @IsOptional()
  description?: string;
}

