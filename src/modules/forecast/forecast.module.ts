import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { AssetType } from '../sensor/entities/asset-type.entity';
import { Asset } from '../sensor/entities/asset.entity';
import { DataStream } from '../sensor/entities/data-stream.entity';
import { ForecastRun } from '../sensor/entities/forecast-run.entity';
import { ForecastValue } from '../sensor/entities/forecast-value.entity';
import { Farm } from '../farm/entities/farm.entity';
import { ForecastSetupService } from './services/forecast-setup.service';
import { ForecastRetentionService } from './services/forecast-retention.service';
import { WeatherForecastProvider } from './providers/weather-forecast.provider';
import { ForecastCronTask } from './tasks/forecast-cron.task';

@Module({
  imports: [
    HttpModule,
    MikroOrmModule.forFeature([
      AssetType,
      Asset,
      DataStream,
      ForecastRun,
      ForecastValue,
      Farm,
    ]),
  ],
  providers: [
    ForecastSetupService,
    ForecastRetentionService,
    WeatherForecastProvider,
    ForecastCronTask,
  ],
  exports: [ForecastSetupService, WeatherForecastProvider, ForecastRetentionService],
})
export class ForecastModule {}
