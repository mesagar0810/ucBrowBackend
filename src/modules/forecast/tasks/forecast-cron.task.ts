import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { WeatherForecastProvider } from '../providers/weather-forecast.provider';
import { ForecastRetentionService } from '../services/forecast-retention.service';

@Injectable()
export class ForecastCronTask {
  private readonly logger = new Logger(ForecastCronTask.name);

  constructor(
    private readonly weatherForecastProvider: WeatherForecastProvider,
    private readonly forecastRetentionService: ForecastRetentionService,
  ) {}

  /**
   * Cron job runs at IST 6 AM, 12 PM, 6 PM, 11 PM
   * IST = UTC + 5:30
   * 6 AM IST = 00:30 UTC
   * 12 PM IST = 06:30 UTC
   * 6 PM IST = 12:30 UTC
   * 11 PM IST = 17:30 UTC
   */
  @Cron('30 0,6,12,17 * * *', {
    name: 'weather-forecast-fetch',
    timeZone: 'UTC',
  })
  async handleWeatherForecastFetch() {
    this.logger.log('Weather forecast fetch cron job triggered');
    try {
      await this.weatherForecastProvider.fetchAndStoreForecasts();
      this.logger.log('Weather forecast fetch cron job completed successfully');
    } catch (error) {
      this.logger.error(
        `Weather forecast fetch cron job failed: ${error.message}`,
        error.stack,
      );
    }
  }

  /** Daily cleanup: hard-delete forecast rows older than FORECAST_RETENTION_DAYS (default 30). */
  @Cron('0 2 * * *', {
    name: 'forecast-retention-purge',
    timeZone: 'UTC',
  })
  async handleForecastRetentionPurge() {
    this.logger.log('Forecast retention purge cron job triggered');
    try {
      const result =
        await this.forecastRetentionService.purgeOldForecastData();
      if (result.skipped) {
        this.logger.log('Forecast retention purge skipped (disabled)');
        return;
      }
      this.logger.log(
        `Forecast retention purge completed: ${result.valuesDeleted} values, ${result.runsDeleted} runs removed`,
      );
    } catch (error) {
      this.logger.error(
        `Forecast retention purge failed: ${error.message}`,
        error.stack,
      );
    }
  }
}
