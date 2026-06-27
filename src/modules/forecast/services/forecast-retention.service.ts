import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@mikro-orm/nestjs';
import { ForecastRun } from '../../sensor/entities/forecast-run.entity';
import { ForecastValue } from '../../sensor/entities/forecast-value.entity';
import { ForecastRunRepository } from '../../sensor/repositories/forecast-run.repository';
import { ForecastValueRepository } from '../../sensor/repositories/forecast-value.repository';

export interface ForecastRetentionResult {
  skipped: boolean;
  retentionDays: number;
  cutoff: Date;
  valuesDeleted: number;
  runsDeleted: number;
}

@Injectable()
export class ForecastRetentionService {
  private readonly logger = new Logger(ForecastRetentionService.name);

  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(ForecastValue)
    private readonly valueRepo: ForecastValueRepository,
    @InjectRepository(ForecastRun)
    private readonly runRepo: ForecastRunRepository,
  ) {}

  isEnabled(): boolean {
    return (
      this.configService.get<string>('FORECAST_RETENTION_ENABLED', 'true') ===
      'true'
    );
  }

  getRetentionDays(): number {
    const configured = Number(
      this.configService.get<string>('FORECAST_RETENTION_DAYS', '30'),
    );
    return Number.isFinite(configured) && configured > 0 ? configured : 30;
  }

  buildCutoff(retentionDays = this.getRetentionDays()): Date {
    const cutoff = new Date();
    cutoff.setUTCDate(cutoff.getUTCDate() - retentionDays);
    return cutoff;
  }

  /**
   * Hard-delete forecast data older than the retention window.
   * Only touches forecast_values and forecast_runs.
   */
  async purgeOldForecastData(): Promise<ForecastRetentionResult> {
    const retentionDays = this.getRetentionDays();
    const cutoff = this.buildCutoff(retentionDays);

    if (!this.isEnabled()) {
      this.logger.log(
        'Forecast retention is disabled (FORECAST_RETENTION_ENABLED=false)',
      );
      return {
        skipped: true,
        retentionDays,
        cutoff,
        valuesDeleted: 0,
        runsDeleted: 0,
      };
    }

    this.logger.log(
      `Purging forecast data with created_at before ${cutoff.toISOString()} (${retentionDays}-day window)`,
    );

    const valuesDeleted = await this.valueRepo.nativeDelete({
      createdAt: { $lt: cutoff },
    });

    const runsDeleted = await this.runRepo.nativeDelete({
      createdAt: { $lt: cutoff },
    });

    this.logger.log(
      `Forecast retention complete: deleted ${valuesDeleted} forecast_values, ${runsDeleted} forecast_runs`,
    );

    return {
      skipped: false,
      retentionDays,
      cutoff,
      valuesDeleted,
      runsDeleted,
    };
  }
}
