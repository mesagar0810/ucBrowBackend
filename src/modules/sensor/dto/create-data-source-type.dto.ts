import {
    IsBoolean,
    IsNotEmpty,
    IsOptional,
    IsString,
    MaxLength,
    IsObject,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateDataSourceTypeDto {
    @ApiProperty({
        description: 'Data source type name',
        example: 'MQTT Sensor',
        maxLength: 50,
    })
    @IsString()
    @IsNotEmpty()
    @MaxLength(50)
    name!: string;

    @ApiPropertyOptional({
        description: 'Data source type description',
        example: 'IoT sensors using MQTT protocol',
    })
    @IsString()
    @IsOptional()
    description?: string;

    @ApiPropertyOptional({
        description: 'Communication protocol',
        example: 'MQTT',
        maxLength: 20,
    })
    @IsString()
    @IsOptional()
    @MaxLength(20)
    protocol?: string;

    @ApiPropertyOptional({
        description: 'Configuration schema (JSON object)',
        example: {
            broker: { type: 'string', required: true },
            port: { type: 'number', default: 1883 },
            topic: { type: 'string', required: true },
        },
    })
    @IsObject()
    @IsOptional()
    configSchema?: Record<string, any>;

    @ApiPropertyOptional({
        description: 'Whether data source type is active',
        example: true,
    })
    @IsBoolean()
    @IsOptional()
    isActive?: boolean;
}
