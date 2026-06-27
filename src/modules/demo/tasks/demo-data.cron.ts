import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { DemoDataService } from '../services/demo-data.service';

@Injectable()
export class DemoDataCron implements OnModuleInit {
  private readonly logger = new Logger(DemoDataCron.name);

  constructor(private readonly demoDataService: DemoDataService) {}

  /**
   * Run once on boot so the demo data is present immediately after a deploy
   * (no need to wait for the next scheduled tick). Failures are swallowed so a
   * demo-data hiccup never blocks application startup.
   */
  async onModuleInit(): Promise<void> {
    await this.refresh('startup');
  }

  // 00:05 IST every day — fresh demo tasks ready before testers start.
  @Cron('5 0 * * *', {
    name: 'demo-data-refresh',
    timeZone: 'Asia/Kolkata',
  })
  async handleDailyRefresh(): Promise<void> {
    await this.refresh('cron');
  }

  private async refresh(trigger: 'startup' | 'cron'): Promise<void> {
    try {
      this.logger.log(`Demo data refresh triggered (${trigger}).`);
      await this.demoDataService.runDailyDemoRefresh();
    } catch (error) {
      this.logger.error(
        `Demo data refresh (${trigger}) failed: ${(error as Error).message}`,
        (error as Error).stack,
      );
    }
  }
}
