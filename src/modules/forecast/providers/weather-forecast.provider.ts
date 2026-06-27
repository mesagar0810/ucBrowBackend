import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { ForecastRun } from '../../sensor/entities/forecast-run.entity';
import { ForecastValue } from '../../sensor/entities/forecast-value.entity';
import { DataStream } from '../../sensor/entities/data-stream.entity';
import { Asset } from '../../sensor/entities/asset.entity';
import { Farm } from '../../farm/entities/farm.entity';
import { ForecastRunRepository } from '../../sensor/repositories/forecast-run.repository';
import { ForecastValueRepository } from '../../sensor/repositories/forecast-value.repository';
import { DataStreamRepository } from '../../sensor/repositories/data-stream.repository';
import { AssetRepository } from '../../sensor/repositories/asset.repository';
import { FarmRepository } from '../../farm/repositories/farm.repository';
import {
  WeatherForecastResponse,
  WeatherForecastTimeseries,
} from '../dto/weather-forecast.dto';
import { ForecastSetupService } from '../services/forecast-setup.service';

@Injectable()
export class WeatherForecastProvider {
  private readonly logger = new Logger(WeatherForecastProvider.name);
  private readonly API_URL =
    'https://api.met.no/weatherapi/locationforecast/2.0/compact';
  private readonly USER_AGENT =
    'AgriWeatherTracker/1.0 contact@uncompromised.com';
  private readonly MODEL_NAME = 'YR.no Location Forecast 2.0';

  // Map data stream names to API response paths
  private readonly streamMapping: Record<string, string> = {
    'Air Pressure at Sea Level': 'instant.details.air_pressure_at_sea_level',
    'Air Temperature': 'instant.details.air_temperature',
    'Cloud Area Fraction': 'instant.details.cloud_area_fraction',
    'Relative Humidity': 'instant.details.relative_humidity',
    'Wind From Direction': 'instant.details.wind_from_direction',
    'Wind Speed': 'instant.details.wind_speed',
    'Precipitation Amount 1h': 'next_1_hours.details.precipitation_amount',
    'Precipitation Amount 6h': 'next_6_hours.details.precipitation_amount',
    'Weather Symbol 1h': 'next_1_hours.summary.symbol_code',
    'Weather Symbol 6h': 'next_6_hours.summary.symbol_code',
    'Weather Symbol 12h': 'next_12_hours.summary.symbol_code',
  };

  constructor(
    @InjectRepository(ForecastRun)
    private readonly runRepo: ForecastRunRepository,
    @InjectRepository(ForecastValue)
    private readonly valueRepo: ForecastValueRepository,
    @InjectRepository(DataStream)
    private readonly streamRepo: DataStreamRepository,
    @InjectRepository(Asset)
    private readonly assetRepo: AssetRepository,
    @InjectRepository(Farm)
    private readonly farmRepo: FarmRepository,
    private readonly httpService: HttpService,
    private readonly em: EntityManager,
    private readonly setupService: ForecastSetupService,
  ) {}


  async fetchAndStoreForecasts(): Promise<void> {
    this.logger.log('Starting weather forecast fetch for all farms...');


    const fork = this.em.fork();

    try {

      const weatherAsset = await this.setupService.getWeatherAsset();
      if (!weatherAsset) {
        this.logger.warn('Weather API asset not found. Running setup...');
        await this.setupService.initialize();
      }

      const asset = await this.setupService.getWeatherAsset();
      if (!asset) {
        this.logger.error('Failed to get Weather API asset after setup');
        return;
      }


      const streams = await this.streamRepo.find({ asset: { id: asset.id } });
      const streamMap = new Map<string, DataStream>();
      streams.forEach((stream) => {
        streamMap.set(stream.name, stream);
      });

      let totalSuccess = 0;
      let totalFailed = 0;
      let totalRuns = 0;
      let totalValues = 0;


      const farmsWithLocation = await fork.getConnection().execute<{
        id: string;
        name: string;
        latitude: number;
        longitude: number;
      }>(
        `
          SELECT 
            id,
            name,
            ST_Y(location) as latitude,
            ST_X(location) as longitude
          FROM farms
          WHERE location IS NOT NULL
            AND (deleted_at IS NULL OR deleted_at IS NOT NULL)
        `,
      );

      if (farmsWithLocation.length === 0) {
        this.logger.warn(
          'No farms with location found in database. Skipping forecast fetch.',
        );
        return;
      }

      this.logger.log(
        `Found ${farmsWithLocation.length} farms with location. Processing...`,
      );


      for (const farm of farmsWithLocation) {
        try {
          this.logger.log(
            `Fetching weather forecast for ${farm.name} (${farm.latitude}, ${farm.longitude})...`,
          );

          const forecastData = await this.fetchWeatherData(
            farm.latitude,
            farm.longitude,
          );
          if (!forecastData) {
            this.logger.warn(`Failed to fetch data for ${farm.name}`);
            totalFailed++;
            continue;
          }


          const horizonHours = this.calculateHorizonHours(forecastData);
          const issuedAt = new Date();


          const forecastRun = new ForecastRun({
            asset,
            issuedAt,
            horizonHours,
            modelName: this.MODEL_NAME,
          });
          await fork.persistAndFlush(forecastRun);
          totalRuns++;


          const valuesCreated = await this.storeForecastValues(
            fork,
            forecastData,
            forecastRun,
            farm.id,
            farm.name,
            streamMap,
          );

          totalValues += valuesCreated;
          totalSuccess++;
          this.logger.log(
            `✓ ${farm.name}: Created run with ${valuesCreated} forecast values`,
          );
        } catch (error) {
          this.logger.error(
            `Error processing ${farm.name}: ${error.message}`,
            error.stack,
          );
          totalFailed++;
        }

        fork.clear();
      }

      this.logger.log(
        `Weather forecast fetch complete! Success: ${totalSuccess}, Failed: ${totalFailed}, Runs: ${totalRuns}, Total Values: ${totalValues}`,
      );
    } finally {
      fork.clear();
    }
  }



  private async fetchWeatherData(
    lat: number,
    lon: number,
  ): Promise<WeatherForecastResponse | null> {
    try {
      const response = await firstValueFrom(
        this.httpService.get<WeatherForecastResponse>(this.API_URL, {
          params: { lat, lon },
          headers: { 'User-Agent': this.USER_AGENT },
          timeout: 30000,
        }),
      );

      return response.data;
    } catch (error) {
      this.logger.error(
        `Failed to fetch weather data for (${lat}, ${lon}): ${error.message}`,
      );
      return null;
    }
  }

  /**
   * Calculate forecast horizon in hours
   */
  private calculateHorizonHours(forecastData: WeatherForecastResponse): number {
    if (
      !forecastData.properties?.timeseries ||
      forecastData.properties.timeseries.length === 0
    ) {
      return 0;
    }

    const timeseries = forecastData.properties.timeseries;
    const firstTime = new Date(timeseries[0].time);
    const lastTime = new Date(timeseries[timeseries.length - 1].time);
    const diffMs = lastTime.getTime() - firstTime.getTime();
    return Math.round(diffMs / (1000 * 60 * 60)); // Convert to hours
  }

  /**
   * Store forecast data as forecast values
   */
  private async storeForecastValues(
    fork: EntityManager,
    forecastData: WeatherForecastResponse,
    forecastRun: ForecastRun,
    farmId: string,
    farmName: string,
    streamMap: Map<string, DataStream>,
  ): Promise<number> {
    if (!forecastData.properties?.timeseries) {
      this.logger.warn('No timeseries data in forecast response');
      return 0;
    }

    const forecastValues: ForecastValue[] = [];
    const timeseries = forecastData.properties.timeseries;

    for (const entry of timeseries) {
      const validFrom = new Date(entry.time);

      // Process each data stream
      for (const [streamName, path] of Object.entries(this.streamMapping)) {
        const stream = streamMap.get(streamName);
        if (!stream) {
          continue; // Stream not found, skip
        }

        const value = this.extractValue(entry.data, path);
        if (value === null || value === undefined) {
          continue; // No value for this stream at this time
        }

        // Create forecast value
        const forecastValue = new ForecastValue({
          forecastRun,
          dataStream: stream,
          validFrom,
        });

        // Set value based on data type
        if (stream.dataType === 'numeric') {
          const numValue =
            typeof value === 'number' ? value : parseFloat(String(value));
          if (isNaN(numValue)) {
            continue; // Invalid numeric value
          }
          forecastValue.valueNumeric = numValue.toString();
        } else if (stream.dataType === 'text') {
          forecastValue.valueText = String(value);
        }

        // Set entity information
        forecastValue.entityType = 'FARM';
        forecastValue.entityId = farmId;
        forecastValue.entityName = farmName;

        forecastValues.push(forecastValue);
      }
    }

    // Batch insert forecast values
    if (forecastValues.length > 0) {
      await fork.persistAndFlush(forecastValues);
    }

    return forecastValues.length;
  }

  /**
   * Extract value from nested object using dot notation path
   */
  private extractValue(data: any, path: string): any {
    const parts = path.split('.');
    let current = data;

    for (const part of parts) {
      if (current == null || typeof current !== 'object') {
        return null;
      }
      current = current[part];
    }

    return current;
  }
}
