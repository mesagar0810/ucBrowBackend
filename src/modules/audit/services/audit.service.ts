import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import { AuditLog, HttpMethod } from '../entities/audit-log.entity';
import { AuditLogRepository } from '../repositories/audit-log.repository';

export interface AuditLogData {
  userId?: string;
  method: HttpMethod;
  endpoint: string;
  resource?: string;
  resourceId?: string;
  oldData?: Record<string, any>;
  newData?: Record<string, any>;
  changes?: Record<string, any>;
  statusCode?: number;
  errorMessage?: string;
  errorStack?: string;
  ipAddress?: string;
  userAgent?: string;
  requestId?: string;
  payload?: Record<string, any>;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(
    @InjectRepository(AuditLog)
    private readonly auditLogRepo: AuditLogRepository,
    private readonly em: EntityManager,
  ) {}


  async log(data: AuditLogData): Promise<void> {

    const fork = this.em.fork();

    Promise.resolve()
      .then(async () => {
        try {
          const auditLog = new AuditLog(data);
          await fork.persistAndFlush(auditLog);
        } catch (error) {

          this.logger.error(
            `Failed to save audit log: ${error.message}`,
            error.stack,
          );
        }
      })
      .catch((error) => {

        this.logger.error(
          `Failed to queue audit log: ${error.message}`,
          error.stack,
        );
      });
  }


  async logSync(data: AuditLogData): Promise<void> {

    const fork = this.em.fork();
    try {
      const auditLog = new AuditLog(data);
      await fork.persistAndFlush(auditLog);
    } catch (error) {
      this.logger.error(
        `Failed to save audit log: ${error.message}`,
        error.stack,
      );

    }
  }
}
