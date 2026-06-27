import { Worker, Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/core';
import { redisConnection } from '../../../config/redis.config';
import { queueConfig } from '../../../config/queue.config';
import { ChangeLogProcessor } from './changelog.processor';
import { changelogProducer } from './changelog.producer';

export class ChangeLogConsumer {
  private static instance: ChangeLogConsumer;
  private worker: Worker;
  private logger = new Logger(ChangeLogConsumer.name);
  private isProcessing = false;
  private processor: ChangeLogProcessor;
  private isDisabled: boolean;
  private batchInterval: NodeJS.Timeout;
  private processInterval: NodeJS.Timeout;

  private constructor(em: EntityManager) {
    this.isDisabled = queueConfig.changelog.disabled;

    if (this.isDisabled) {
      this.logger.warn('Changelog queue consumer is disabled');
      return;
    }

    this.processor = new ChangeLogProcessor(em);

    this.worker = new Worker(queueConfig.changelog.name, null, {
      connection: redisConnection,
      autorun: false,
      lockDuration: 30000,
      concurrency: 1,
    });

    this.worker.on('error', (error) => {
      this.logger.error(`Worker error: ${error.message}`, error.stack);
    });

    this.worker.on('closing', () => {
      this.cleanup();
    });

    this.startProcessing();
  }

  static getInstance(em: EntityManager): ChangeLogConsumer {
    if (!ChangeLogConsumer.instance) {
      ChangeLogConsumer.instance = new ChangeLogConsumer(em);
    }
    return ChangeLogConsumer.instance;
  }

  private startProcessing(): void {
    // Check batch size every second and process if threshold reached
    this.batchInterval = setInterval(async () => {
      const counts = await changelogProducer.getQueueCounts();
      if (counts.waiting >= queueConfig.changelog.batchSize) {
        await this.processJobs();
      }
    }, 1000);

    // Process on interval regardless of batch size
    this.processInterval = setInterval(
      () => this.processJobs(),
      queueConfig.changelog.processInterval,
    );

    this.logger.log('Changelog consumer started');
  }

  private async processJobs(): Promise<void> {
    if (this.isProcessing) {
      return;
    }

    try {
      this.isProcessing = true;

      const result = await this.accumulateAndProcess();

      if (result.totalProcessed > 0) {
        this.logger.log(`Processed ${result.totalProcessed} changelog items`);
      }

      // Retry if there was an error
      if (result.error) {
        await this.processJobs();
      }
    } catch (error) {
      this.logger.error(
        `Processing cycle failed: ${error.message}`,
        error.stack,
      );
    } finally {
      this.isProcessing = false;
    }
  }

  private async accumulateAndProcess(): Promise<{
    error: boolean;
    totalProcessed: number;
  }> {
    const jobs: Job[] = [];
    let totalProcessed = 0;
    const TOKEN = 'changelog-worker-1';

    try {
      while (true) {
        const job = await this.worker.getNextJob(TOKEN);

        if (!job) {
          // No more jobs, process accumulated batch
          if (jobs.length > 0) {
            totalProcessed += await this.processor.processBatch(jobs);
          }
          return { error: false, totalProcessed };
        }

        jobs.push(job);

        // Process when batch size is reached
        if (jobs.length >= queueConfig.changelog.batchSize) {
          totalProcessed += await this.processor.processBatch(jobs);
          jobs.length = 0; // Clear array
        }
      }
    } catch (error) {
      this.logger.error(
        `Job accumulation failed: ${error.message}`,
        error.stack,
      );

      // Try to process any accumulated jobs
      if (jobs.length > 0) {
        try {
          totalProcessed += await this.processor.processBatch(jobs);
        } catch (batchError) {
          this.logger.error(
            `Final batch processing failed: ${batchError.message}`,
          );
        }
      }

      return { error: true, totalProcessed };
    }
  }

  private cleanup(): void {
    if (this.batchInterval) {
      clearInterval(this.batchInterval);
    }
    if (this.processInterval) {
      clearInterval(this.processInterval);
    }
    this.logger.log('Changelog consumer stopped');
  }

  async close(): Promise<void> {
    if (!this.isDisabled && this.worker) {
      this.cleanup();
      await this.worker.close();
    }
  }
}
