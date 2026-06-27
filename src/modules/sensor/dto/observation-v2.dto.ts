import {
    IsArray,
    IsString,
    IsNotEmpty,
    IsOptional,
    IsUUID,
    IsInt,
    Min,
    ArrayMinSize,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class GetAggregatedObservationsV2QueryDto {
    @ApiProperty({
        type: [String],
        description: 'Stream names (snake_case)',
        example: ['temperature', 'humidity'],
    })
    @IsArray()
    @IsString({ each: true })
    @ArrayMinSize(1)
    streamNames: string[];

    @ApiProperty({
        description: 'Entity type',
        example: 'farm',
    })
    @IsString()
    @IsNotEmpty()
    entityType: string;

    @ApiProperty({
        type: [String],
        description: 'Entity UUIDs',
        example: ['123e4567-e89b-12d3-a456-426614174000'],
    })
    @IsArray()
    @IsUUID('4', { each: true })
    @ArrayMinSize(1)
    entityIds: string[];

    @ApiProperty({
        description: 'Start timestamp (ISO 8601)',
        example: '2024-01-01T00:00:00Z',
    })
    @IsString()
    @IsNotEmpty()
    observedFrom: string;

    @ApiProperty({
        description: 'End timestamp (ISO 8601)',
        example: '2024-01-31T23:59:59Z',
    })
    @IsString()
    @IsNotEmpty()
    observedTo: string;

    @ApiPropertyOptional({
        description: 'Aggregation types (comma-separated)',
        example: 'min,max,avg',
    })
    @IsOptional()
    @IsString()
    aggregationTypes?: string;

    @ApiPropertyOptional({
        description: 'Time interval (e.g., 1h, 5m, 1d)',
        example: '1h',
    })
    @IsOptional()
    @IsString()
    interval?: string;

    @ApiPropertyOptional({
        description: 'Maximum quality flag to include (0=good)',
        example: 0,
    })
    @IsOptional()
    @IsInt()
    @Min(0)
    qualityFlag?: number;
}

export class ObservationV2DataItemDto {
    @ApiProperty({ description: 'Stream name', example: 'temperature' })
    streamName: string;

    @ApiProperty({ description: 'Stream key (snake_case)', example: 'temperature' })
    streamKey: string;

    @ApiProperty({ description: 'Unit of measurement', example: '°C', nullable: true })
    unit: string | null;

    @ApiProperty({ description: 'Data type', example: 'numeric' })
    dataType: string;

    @ApiProperty({ description: 'Entity type', example: 'farm' })
    entityType: string;

    @ApiProperty({ description: 'Entity UUID' })
    entityId: string;

    @ApiPropertyOptional({ description: 'Entity name', example: 'Farm A' })
    entityName?: string;

    @ApiProperty({ description: 'Observation values', type: [Object] })
    values: any[];

    @ApiPropertyOptional({ description: 'Error message if fetch failed' })
    error?: string;
}

export class ObservationV2MetadataDto {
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

    @ApiProperty({ description: 'Time range queried' })
    timeRange: {
        from: string;
        to: string;
    };

    @ApiPropertyOptional({ description: 'Aggregation settings if used' })
    aggregation?: {
        types: string[];
        interval: string;
    };
}

export class ObservationV2ResponseDto {
    @ApiProperty({ type: [ObservationV2DataItemDto], description: 'Observation data for all stream-entity combinations' })
    data: ObservationV2DataItemDto[];

    @ApiProperty({ type: ObservationV2MetadataDto, description: 'Response metadata' })
    metadata: ObservationV2MetadataDto;
}
