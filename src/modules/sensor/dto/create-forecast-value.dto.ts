import {
  IsDateString,
  IsNumberString,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

export class CreateForecastValueDto {
  @IsUUID()
  forecastRunId: string;

  @IsUUID()
  dataStreamId: string;

  @IsDateString()
  validFrom: string;

  @IsNumberString()
  @IsOptional()
  valueNumeric?: string;

  @IsString()
  @IsOptional()
  valueText?: string;

  @IsNumberString()
  @IsOptional()
  confidenceLow?: string;

  @IsNumberString()
  @IsOptional()
  confidenceHigh?: string;

  @IsString()
  @IsOptional()
  entityType?: string;

  @IsString()
  @IsOptional()
  entityId?: string;

  @IsString()
  @IsOptional()
  entityName?: string;
}

export class CreateForecastValueBatchDto {
  @IsUUID()
  forecastRunId: string;

  values: CreateForecastValueDto[];
}
