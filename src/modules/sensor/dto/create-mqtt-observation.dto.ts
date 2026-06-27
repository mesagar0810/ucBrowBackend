import {
  IsString,
  IsNotEmpty,
  IsDateString,
  IsOptional,
  IsNumber,
} from 'class-validator';

export class CreateMqttObservationDto {
  @IsString()
  @IsOptional()
  device_id: string; // Device ID/Asset name

  @IsString()
  @IsOptional()
  asset_name?: string;

  @IsDateString()
  @IsOptional()
  timestamp: string; // ISO format timestamp

  @IsNumber()
  @IsOptional()
  latitude?: number;

  @IsNumber()
  @IsOptional()
  longitude?: number;

  // Sensor readings
  @IsNumber()
  @IsOptional()
  temperature01?: number;

  @IsNumber()
  @IsOptional()
  temperature02?: number;

  @IsNumber()
  @IsOptional()
  temperature03?: number;

  @IsNumber()
  @IsOptional()
  humidity?: number;

  @IsNumber()
  @IsOptional()
  pressure?: number;

  @IsNumber()
  @IsOptional()
  lux?: number;

  @IsNumber()
  @IsOptional()
  soil_temperature?: number;

  @IsNumber()
  @IsOptional()
  soil_moisture?: number;

  @IsNumber()
  @IsOptional()
  soil_ec?: number;

  @IsNumber()
  @IsOptional()
  soil_ph?: number;

  @IsNumber()
  @IsOptional()
  gas_resistance?: number;

  @IsNumber()
  @IsOptional()
  moisture01?: number;

  @IsNumber()
  @IsOptional()
  moisture02?: number;

  @IsNumber()
  @IsOptional()
  moisture03?: number;

  @IsNumber()
  @IsOptional()
  soil_tds?: number;

  @IsNumber()
  @IsOptional()
  soil_salinity?: number;

  @IsNumber()
  @IsOptional()
  rain?: number;
}
