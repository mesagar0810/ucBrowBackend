import {
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateForecastRunDto {
  @IsUUID()
  assetId: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  modelName?: string;

  @IsDateString()
  issuedAt: string;

  @IsInt()
  @Min(1)
  horizonHours: number;
}
