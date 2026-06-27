import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { SortOrder } from '../constants/sort-order.enum';

/**
 * DTO for handling sort query parameters
 * Note: This uses @Query() decorator which passes ALL query params,
 * so we need to allow unknown properties for page, limit, etc.
 */
export class SortOptionsDto {
    @ApiPropertyOptional({ description: 'Field to sort by' })
    @IsOptional()
    @IsString()
    sort?: string;

    @ApiPropertyOptional({ enum: SortOrder, default: SortOrder.DESC, description: 'Sort order (ASC or DESC)' })
    @IsOptional()
    @IsEnum(SortOrder)
    order?: SortOrder = SortOrder.DESC;
}
