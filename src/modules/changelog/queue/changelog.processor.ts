import { EntityManager } from '@mikro-orm/core';
import { Logger } from '@nestjs/common';
import { ChangeLog } from '../entities/changelog.entity';
import { CreateChangeLogDto } from '../dto/create-changelog.dto';

export class ChangeLogProcessor {
  private logger = new Logger(ChangeLogProcessor.name);

  constructor(private readonly em: EntityManager) {}

  async processBatch(jobs: any[]): Promise<number> {
    const items: CreateChangeLogDto[] = jobs.map((job) => job.data);
    let completedJobs = jobs.length;

    try {
      // Create changelog entities
      const changelogs = items.map((item) => new ChangeLog(item));

      // Bulk insert
      await this.em.persistAndFlush(changelogs);

      // Mark all jobs as completed
      await Promise.all(jobs.map((job) => this.completeJob(job)));

      this.logger.log(
        `Successfully processed batch of ${completedJobs} changelogs`,
      );
      return completedJobs;
    } catch (error) {
      this.logger.error(
        `Batch processing failed: ${error.message}`,
        error.stack,
      );

      // Process individually on batch failure
      for (const job of jobs) {
        try {
          const changelog = new ChangeLog(job.data);
          await this.em.persistAndFlush(changelog);
          await this.completeJob(job);
        } catch (individualError) {
          await this.failJob(job, individualError);
          completedJobs--;
          this.logger.error(
            `Individual job ${job.id} failed: ${individualError.message}`,
            individualError.stack,
          );
        }
      }
    }

    return completedJobs;
  }

  private async completeJob(job: any): Promise<void> {
    try {
      await job.moveToCompleted(null, job.token, false);
    } catch (error) {
      this.logger.error(`Failed to complete job ${job.id}: ${error.message}`);
    }
  }

  private async failJob(job: any, error: Error): Promise<void> {
    try {
      await job.moveToFailed(error, job.token, false);
    } catch (failError) {
      this.logger.error(`Failed to fail job ${job.id}: ${failError.message}`);
    }
  }
}
