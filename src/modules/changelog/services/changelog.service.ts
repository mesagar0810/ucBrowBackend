import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import { ChangeLog } from '../entities/changelog.entity';
import { ChangeLogRepository } from '../repositories/changelog.repository';
import { CreateChangeLogDto } from '../dto/create-changelog.dto';
import { changelogProducer } from '../queue/changelog.producer';
import { ChangeLogConsumer } from '../queue/changelog.consumer';

@Injectable()
export class ChangeLogService implements OnModuleDestroy {
  private readonly logger = new Logger(ChangeLogService.name);
  private consumer: ChangeLogConsumer;

  constructor(
    @InjectRepository(ChangeLog)
    private readonly changelogRepository: ChangeLogRepository,
    private readonly em: EntityManager,
  ) {
    // Initialize consumer
    this.consumer = ChangeLogConsumer.getInstance(this.em);
  }

  /**
   * Log a single change to the queue
   * This is async and non-blocking
   */
  async logChange(data: CreateChangeLogDto): Promise<void> {
    try {
      await changelogProducer.addToQueue(data);
    } catch (error) {
      this.logger.error(`Failed to log change: ${error.message}`, error.stack);
      // Don't throw - changelog should never break the application
    }
  }

  /**
   * Log multiple changes to the queue in bulk
   */
  async logBulk(dataArray: CreateChangeLogDto[]): Promise<void> {
    try {
      await changelogProducer.addBulkToQueue(dataArray);
    } catch (error) {
      this.logger.error(
        `Failed to log bulk changes: ${error.message}`,
        error.stack,
      );
    }
  }

  /**
   * Get complete history for a specific entity
   */
  async getEntityHistory(
    entityType: string,
    entityId: string,
  ): Promise<ChangeLog[]> {
    return this.changelogRepository.findByEntity(entityType, entityId);
  }

  /**
   * Get changes for an entity within a date range
   */
  async getChangesBetweenDates(
    entityType: string,
    entityId: string,
    fromDate: Date,
    toDate: Date,
  ): Promise<ChangeLog[]> {
    return this.changelogRepository.findByEntityBetweenDates(
      entityType,
      entityId,
      fromDate,
      toDate,
    );
  }

  /**
   * Get recent changes by a specific user
   */
  async getUserChanges(
    userId: string,
    limit: number = 100,
  ): Promise<ChangeLog[]> {
    return this.changelogRepository.findByUser(userId, limit);
  }

  /**
   * Get queue statistics
   */
  async getQueueStats(): Promise<{
    waiting: number;
    active: number;
    completed: number;
    failed: number;
  }> {
    return changelogProducer.getQueueCounts();
  }

  async onModuleDestroy() {
    this.logger.log('Shutting down changelog service...');
    await changelogProducer.close();
    await this.consumer.close();
  }
}
