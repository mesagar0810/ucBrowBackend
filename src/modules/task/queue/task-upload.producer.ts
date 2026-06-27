import { Queue } from 'bullmq';
import { Logger } from '@nestjs/common';
import { redisConnection } from '../../../config/redis.config';
import { queueConfig } from '../../../config/queue.config';
import { ResolvedTaskRow } from '../services/task-upload.service';

export interface TaskUploadJobData {
  uploadId:     string;
  batch:        ResolvedTaskRow[]; // IDs embedded — no name→ID resolution needed in worker
  batchIndex:   number;
  totalBatches: number;
  userId:       string;
  fileName:     string;
  batchStartRow: number;
}

export class TaskUploadProducer {
  private static instance: TaskUploadProducer;
  private queue: Queue;
  private logger = new Logger(TaskUploadProducer.name);
  private isDisabled: boolean;

  private constructor() {
    this.isDisabled = queueConfig.taskUpload.disabled;

    if (!this.isDisabled) {
      this.queue = new Queue(queueConfig.taskUpload.name, {
        connection: redisConnection,
      });

      this.queue.on('error', (error) => {
        this.logger.error(
          `Task upload queue error: ${error.message}`,
          error.stack,
        );
      });
    }
  }

  static getInstance(): TaskUploadProducer {
    if (!TaskUploadProducer.instance) {
      TaskUploadProducer.instance = new TaskUploadProducer();
    }
    return TaskUploadProducer.instance;
  }

  async addBatchToQueue(jobData: TaskUploadJobData): Promise<void> {
    if (this.isDisabled) {
      this.logger.warn('Task upload queue is disabled');
      throw new Error('Task upload queue is disabled');
    }

    try {
      await this.queue.add('process-batch', jobData, {
        removeOnComplete: true,
        removeOnFail: {
          age: 24 * 3600,  // Remove failed jobs after 24 hours
          count: 1000,     // Keep max 1000 failed jobs
        },
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
      });

      this.logger.debug(
        `Added batch ${jobData.batchIndex + 1}/${jobData.totalBatches} to queue for upload ${jobData.uploadId}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to add batch to queue: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async getQueueCounts(): Promise<{
    waiting: number;
    active:  number;
    completed: number;
    failed:  number;
  }> {
    if (this.isDisabled) {
      return { waiting: 0, active: 0, completed: 0, failed: 0 };
    }

    const counts = await this.queue.getJobCounts(
      'waiting',
      'active',
      'completed',
      'failed',
    );
    return {
      waiting:   counts.waiting   || 0,
      active:    counts.active    || 0,
      completed: counts.completed || 0,
      failed:    counts.failed    || 0,
    };
  }

  async close(): Promise<void> {
    if (!this.isDisabled && this.queue) {
      await this.queue.close();
    }
  }
}

export const taskUploadProducer = TaskUploadProducer.getInstance();
