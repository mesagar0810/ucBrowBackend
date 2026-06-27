import { IsString, IsEnum, IsOptional, IsNumber, Min, IsBoolean } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { InputType } from '../entities/input-type.enum';
import { UnitOfMeasure } from '../../farm/enums/unit-of-measure.enum';

export class UpdateInputDto {
  @ApiPropertyOptional({
    description: 'Input code',
    example: 'F001',
  })
  @IsString()
  @IsOptional()
  code?: string;

  @ApiPropertyOptional({
    description: 'Input name',
    example: 'Compost',
  })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({
    description: 'Input type',
    enum: InputType,
  })
  @IsEnum(InputType)
  @IsOptional()
  type?: InputType;

  @ApiPropertyOptional({
    description: 'Default unit of measure',
    enum: UnitOfMeasure,
  })
  @IsEnum(UnitOfMeasure)
  @IsOptional()
  defaultUom?: UnitOfMeasure;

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

  @ApiPropertyOptional({
    description: 'Is input active',
    example: true,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

