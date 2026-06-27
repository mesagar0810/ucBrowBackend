import {
    IsArray,
    IsString,
    IsNotEmpty,
    IsOptional,
    IsUUID,
    ArrayMinSize,
    IsNumber,
    ValidateIf,
    Min,
    Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class GetForecastValuesV2QueryDto {
    @ApiProperty({
        type: [String],
        description: 'Stream names (snake_case)',
        example: ['temperature', 'humidity'],
    })
    @IsArray()
    @IsString({ each: true })
    @ArrayMinSize(1)
    streamNames: string[];

    @ApiPropertyOptional({
        description: 'Entity type (required for entity mode, must be omitted for location mode)',
        example: 'farm',
    })
    @IsOptional()
    @IsString()
    @ValidateIf((o) => !o.latitude && !o.longitude)
    @IsNotEmpty({ message: 'entityType is required when latitude/longitude are not provided' })
    entityType?: string;

    @ApiPropertyOptional({
        type: [String],
        description: 'Entity UUIDs (required for entity mode, must be omitted for location mode)',
        example: ['123e4567-e89b-12d3-a456-426614174000'],
    })
    @IsOptional()
    @IsArray()
    @ValidateIf((o) => !o.latitude && !o.longitude)
    @IsUUID('4', { each: true })
    @ArrayMinSize(1, { message: 'entityIds must contain at least one UUID when provided' })
    entityIds?: string[];

    @ApiPropertyOptional({
        description: 'Latitude (required for location mode, must be omitted for entity mode)',
        example: 24.67273,
        minimum: -90,
        maximum: 90,
    })
    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    @Min(-90)
    @Max(90)
    latitude?: number;

    @ApiPropertyOptional({
        description: 'Longitude (required for location mode, must be omitted for entity mode)',
        example: 73.654212,
        minimum: -180,
        maximum: 180,
    })
    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    @Min(-180)
    @Max(180)
    longitude?: number;

    @ApiPropertyOptional({
        description: 'Forecast start time (ISO 8601)',
        example: '2024-01-01T00:00:00Z',
    })
    @IsOptional()
    @IsString()
    forecastFrom?: string;

    @ApiPropertyOptional({
        description: 'Forecast end time (ISO 8601)',
        example: '2024-01-31T23:59:59Z',
    })
    @IsOptional()
    @IsString()
    forecastTo?: string;

    @ApiPropertyOptional({
        description: 'Forecasted at timestamp (ISO 8601)',
        example: '2024-01-01T00:00:00Z',
    })
    @IsOptional()
    @IsString()
    forecastedAt?: string;
}

export class ForecastV2DataItemDto {
    @ApiProperty({ description: 'Stream name', example: 'temperature' })
    streamName: string;

    @ApiProperty({ description: 'Stream key (snake_case)', example: 'temperature' })
    streamKey: string;

    @ApiProperty({ description: 'Unit of measurement', example: '°C', nullable: true })
    unit: string | null;

    @ApiProperty({ description: 'Data type', example: 'numeric' })
    dataType: string;

    @ApiProperty({ description: 'Entity type (null for location mode)', example: 'farm', nullable: true })
    entityType: string | null;

    @ApiProperty({ description: 'Entity UUID (null for location mode)', nullable: true })
    entityId: string | null;

    @ApiPropertyOptional({ description: 'Entity name', example: 'Farm A' })
    entityName?: string;

    @ApiPropertyOptional({ description: 'Latitude (only for location mode)', example: 24.670 })
    latitude?: number;

    @ApiPropertyOptional({ description: 'Longitude (only for location mode)', example: 73.650 })
    longitude?: number;

    @ApiProperty({ description: 'Forecast values', type: [Object] })
    values: any[];

    @ApiPropertyOptional({ description: 'Error message if fetch failed' })
    error?: string;
}

export class ForecastV2MetadataDto {
    @ApiProperty({ description: 'Total number of streams requested' })
    totalStreams: number;

    @ApiProperty({ description: 'Total number of entities requested' })
    totalEntities: number;

    @ApiProperty({ description: 'Total combinations (streams × entities)' })
    totalCombinations: number;

    @ApiProperty({ description: 'Whether response was served from cache' })
    cached: boolean;

    @ApiPropertyOptional({ description: 'Cache key used (for debugging)' })
    cacheKey?: string;

    @ApiPropertyOptional({ description: 'Location info (only for location mode)' })
    location?: {
        latitude: number;
        longitude: number;
        normalized: boolean;
    };

    @ApiProperty({ description: 'Time range queried' })
    timeRange: {
        from?: string;
        to?: string;
        forecastedAt?: string;
    };
}

export class ForecastV2ResponseDto {
    @ApiProperty({ type: [ForecastV2DataItemDto], description: 'Forecast data for all stream-entity combinations' })
    data: ForecastV2DataItemDto[];

    @ApiProperty({ type: ForecastV2MetadataDto, description: 'Response metadata' })
    metadata: ForecastV2MetadataDto;
}
