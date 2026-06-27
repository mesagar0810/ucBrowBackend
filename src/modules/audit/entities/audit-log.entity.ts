import { Entity, Property, Index } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { AuditLogRepository } from '../repositories/audit-log.repository';

export enum HttpMethod {
  GET = 'GET',
  POST = 'POST',
  PUT = 'PUT',
  PATCH = 'PATCH',
  DELETE = 'DELETE',
}

@Entity({ tableName: 'audit_logs', repository: () => AuditLogRepository })
export class AuditLog extends BaseEntity {
  @Property({ type: 'uuid', nullable: true, fieldName: 'user_id' })
  @Index()
  userId?: string;

  @Property({ length: 10 })
  method!: HttpMethod;

  @Property({ type: 'text' })
  endpoint!: string;

  @Property({ length: 100, nullable: true })
  resource?: string;

  @Property({ length: 64, nullable: true, fieldName: 'resource_id' })
  @Index()
  resourceId?: string;

  @Property({ type: 'jsonb', nullable: true, fieldName: 'old_data' })
  oldData?: Record<string, any>;

  @Property({ type: 'jsonb', nullable: true, fieldName: 'new_data' })
  newData?: Record<string, any>;

  @Property({ type: 'jsonb', nullable: true, fieldName: 'changes' })
  changes?: Record<string, any>;

  @Property({ type: 'smallint', nullable: true, fieldName: 'status_code' })
  statusCode?: number;

  @Property({ type: 'text', nullable: true, fieldName: 'error_message' })
  errorMessage?: string;

  @Property({ type: 'text', nullable: true, fieldName: 'error_stack' })
  errorStack?: string;

  @Property({ length: 45, nullable: true, fieldName: 'ip_address' })
  ipAddress?: string;

  @Property({ type: 'text', nullable: true, fieldName: 'user_agent' })
  userAgent?: string;

  @Property({ type: 'text', nullable: true, fieldName: 'request_id' })
  requestId?: string;

  @Property({ type: 'jsonb', nullable: true })
  payload?: Record<string, any>;

  constructor(params: {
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
  }) {
    super();
    this.userId = params.userId;
    this.method = params.method;
    this.endpoint = params.endpoint;
    this.resource = params.resource;
    this.resourceId = params.resourceId;
    this.oldData = params.oldData;
    this.newData = params.newData;
    this.changes = params.changes;
    this.statusCode = params.statusCode;
    this.errorMessage = params.errorMessage;
    this.errorStack = params.errorStack;
    this.ipAddress = params.ipAddress;
    this.userAgent = params.userAgent;
    this.requestId = params.requestId;
    this.payload = params.payload;
  }
}
