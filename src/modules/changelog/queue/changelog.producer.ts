import { Queue } from 'bullmq';
import { Logger } from '@nestjs/common';
import { redisConnection } from '../../../config/redis.config';
import { queueConfig } from '../../../config/queue.config';
import { CreateChangeLogDto } from '../dto/create-changelog.dto';
import { sanitizeForChangelog } from '../utils/diff.util';

export class ChangeLogProducer {
  private static instance: ChangeLogProducer;
  private queue: Queue;
  private logger = new Logger(ChangeLogProducer.name);
  private isDisabled: boolean;

  private constructor() {
    this.isDisabled = queueConfig.changelog.disabled;

    if (!this.isDisabled) {
      this.queue = new Queue(queueConfig.changelog.name, {
        connection: redisConnection,
      });

      this.queue.on('error', (error) => {
        this.logger.error(`Queue error: ${error.message}`, error.stack);
      });
    }
  }

  static getInstance(): ChangeLogProducer {
    if (!ChangeLogProducer.instance) {
      ChangeLogProducer.instance = new ChangeLogProducer();
    }
    return ChangeLogProducer.instance;
  }

  async addToQueue(data: CreateChangeLogDto): Promise<void> {
    if (this.isDisabled) {
      this.logger.warn('Changelog queue is disabled');
      return;
    }

    try {
      // Sanitize data before adding to queue
      const sanitizedData = {
        ...data,
        oldData: data.oldData ? sanitizeForChangelog(data.oldData) : undefined,
        newData: data.newData ? sanitizeForChangelog(data.newData) : undefined,
        changes: data.changes ? sanitizeForChangelog(data.changes) : undefined,
        metadata: data.metadata
          ? sanitizeForChangelog(data.metadata)
          : undefined,
      };

      await this.queue.add('changelog', sanitizedData, {
        removeOnComplete: true,
        removeOnFail: false,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
      });

      this.logger.debug(
        `Added changelog to queue: ${data.entityType}:${data.entityId}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to add changelog to queue: ${error.message}`,
        error.stack,
      );
      // Don't throw - changelog should never break the application
    }
  }

  async addBulkToQueue(dataArray: CreateChangeLogDto[]): Promise<void> {
    if (this.isDisabled) {
      this.logger.warn('Changelog queue is disabled');
      return;
    }

    try {
      const jobs = dataArray.map((data) => ({
        name: 'changelog',
        data: {
          ...data,
          oldData: data.oldData
            ? sanitizeForChangelog(data.oldData)
            : undefined,
          newData: data.newData
            ? sanitizeForChangelog(data.newData)
            : undefined,
          changes: data.changes
            ? sanitizeForChangelog(data.changes)
            : undefined,
          metadata: data.metadata
            ? sanitizeForChangelog(data.metadata)
            : undefined,
        },
        opts: {
          removeOnComplete: true,
          removeOnFail: false,
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
        },
      }));

      await this.queue.addBulk(jobs);
      this.logger.debug(`Added ${dataArray.length} changelogs to queue`);
    } catch (error) {
      this.logger.error(
        `Failed to add bulk changelogs to queue: ${error.message}`,
        error.stack,
      );
    }
  }

  async getQueueCounts(): Promise<{
    waiting: number;
    active: number;
    completed: number;
    failed: number;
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
      waiting: counts.waiting || 0,
      active: counts.active || 0,
      completed: counts.completed || 0,
      failed: counts.failed || 0,
    };
  }

  async close(): Promise<void> {
    if (!this.isDisabled && this.queue) {
      await this.queue.close();
    }
  }
}

export const changelogProducer = ChangeLogProducer.getInstance();
