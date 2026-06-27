import {
    IsBoolean,
    IsNotEmpty,
    IsOptional,
    IsString,
    IsUUID,
    MaxLength,
    IsObject,
    IsArray,
    IsInt,
    Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateOnboardingTemplateDto {
    @ApiProperty({
        description: 'Template name',
        example: 'Weather Station Onboarding',
        maxLength: 100,
    })
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    name!: string;

    @ApiPropertyOptional({
        description: 'Template description',
        example: 'Standard onboarding workflow for weather stations',
    })
    @IsString()
    @IsOptional()
    description?: string;

    @ApiProperty({
        description: 'Asset type UUID',
        example: '123e4567-e89b-12d3-a456-426614174000',
    })
    @IsUUID()
    assetTypeId!: string;

    @ApiProperty({
        description: 'Data source type UUID',
        example: '123e4567-e89b-12d3-a456-426614174001',
    })
    @IsUUID()
    dataSourceTypeId!: string;

    @ApiPropertyOptional({
        description: 'Default connection configuration (JSON object)',
        example: {
            broker: 'mqtt.weather-network.io',
            port: 1883,
            topic: 'weather/terrasense/observations',
        },
    })
    @IsObject()
    @IsOptional()
    defaultConnectionConfig?: Record<string, any>;

    @ApiPropertyOptional({
        description: 'Default data mapping configuration (JSON object)',
        example: {
            temperature: '$.temp',
            humidity: '$.hum',
            rainfall: '$.rain_mm',
            wind_speed: '$.wind.speed',
        },
    })
    @IsObject()
    @IsOptional()
    defaultDataMapping?: Record<string, any>;

    @ApiPropertyOptional({
        description: 'Default polling interval in seconds',
        example: 60,
        minimum: 1,
    })
    @IsInt()
    @Min(1)
    @IsOptional()
    defaultPollingInterval?: number;

    @ApiPropertyOptional({
        description: 'Data stream templates (array of JSON objects)',
        example: [
            { name: 'temperature', unit: '°C', dataType: 'NUMERIC' },
            { name: 'humidity', unit: '%', dataType: 'NUMERIC' },
            { name: 'rainfall', unit: 'mm', dataType: 'NUMERIC' },
            { name: 'wind_speed', unit: 'km/h', dataType: 'NUMERIC' },
        ],
    })
    @IsArray()
    @IsOptional()
    dataStreamTemplates?: Record<string, any>[];

    @ApiPropertyOptional({
        description: 'Whether template is active',
        example: true,
    })
    @IsBoolean()
    @IsOptional()
    isActive?: boolean;
}
