import { Worker, Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { redisConnection } from '../../../config/redis.config';
import { queueConfig } from '../../../config/queue.config';
import { TaskUploadJobData } from './task-upload.producer';
import { TaskUploadService, ResolvedTaskRow } from '../services/task-upload.service';

export class TaskUploadProcessor {
  private static instance: TaskUploadProcessor;
  private worker: Worker;
  private logger = new Logger(TaskUploadProcessor.name);
  private taskUploadService: TaskUploadService;

  private constructor(taskUploadService: TaskUploadService) {
    this.taskUploadService = taskUploadService;

    if (!queueConfig.taskUpload.disabled) {
      this.worker = new Worker(
        queueConfig.taskUpload.name,
        async (job: Job<TaskUploadJobData>) => {
          return this.processBatch(job);
        },
        {
          connection: redisConnection,
          concurrency: 5, // Process up to 5 batches concurrently
        },
      );

      this.worker.on('completed', (job) => {
        this.logger.log(`Job ${job.id} completed successfully`);
      });

      this.worker.on('failed', (job, err) => {
        this.logger.error(`Job ${job?.id} failed: ${err.message}`, err.stack);
      });

      this.worker.on('error', (err) => {
        this.logger.error(`Worker error: ${err.message}`, err.stack);
      });
    }
  }

  static getInstance(
    taskUploadService: TaskUploadService,
  ): TaskUploadProcessor {
    if (!TaskUploadProcessor.instance) {
      TaskUploadProcessor.instance = new TaskUploadProcessor(taskUploadService);
    }
    return TaskUploadProcessor.instance;
  }

  private async processBatch(job: Job<TaskUploadJobData>): Promise<void> {
    const { uploadId, batch, batchIndex, totalBatches, userId, batchStartRow } =
      job.data;

    this.logger.log(
      `Processing batch ${batchIndex + 1}/${totalBatches} for upload ${uploadId}`,
    );

    try {
      const result = await this.taskUploadService.processBatch(
        batch,
        uploadId,
        userId,
        batchStartRow,
      );

      const successfulRecords = result.created + result.updated;
      await this.taskUploadService.updateProgress(uploadId, successfulRecords);
      await this.checkCompletion(uploadId);

      this.logger.log(
        `Batch ${batchIndex + 1}/${totalBatches} processed: ${result.created} created, ${result.updated} updated, ${result.errors} errors`,
      );
    } catch (error) {
      this.logger.error(
        `Error processing batch ${batchIndex + 1}: ${error.message}`,
        error.stack,
      );

      // Fallback: process records individually so one bad row doesn't kill the batch
      await this.processIndividually(batch, uploadId, userId, batchStartRow);
    }
  }

  private async checkCompletion(uploadId: string): Promise<void> {
    const status = await this.taskUploadService.getUploadStatus(uploadId);
    if (status && status.status === 'completed') {
      this.logger.log(`Upload ${uploadId} completed successfully`);
    }
  }

  private async processIndividually(
    batch: ResolvedTaskRow[],
    uploadId: string,
    userId: string,
    batchStartRow: number,
  ): Promise<void> {
    let successCount = 0;
    let failureCount = 0;

    for (let i = 0; i < batch.length; i++) {
      const record    = batch[i];
      const rowNumber = batchStartRow + i + 1;
      try {
        const result = await this.taskUploadService.processBatch(
          [record],
          uploadId,
          userId,
          batchStartRow + i,
        );
        const successfulRecords = result.created + result.updated;
        await this.taskUploadService.updateProgress(uploadId, successfulRecords);
        successCount += successfulRecords;
        failureCount += result.errors;
      } catch (error) {
        this.logger.error(
          `Failed to process individual record: ${error.message}`,
        );
        await this.taskUploadService.recordError(
          uploadId,
          rowNumber,
          error.message,
        );
        failureCount++;
      }
    }

    await this.checkCompletion(uploadId);

    this.logger.log(
      `Individual processing complete: ${successCount} succeeded, ${failureCount} failed`,
    );
  }

  async close(): Promise<void> {
    if (this.worker) {
      await this.worker.close();
    }
  }
}
