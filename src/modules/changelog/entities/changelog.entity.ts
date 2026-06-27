import { Entity, Property, Index, Enum } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';

export enum ChangeAction {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
}

export enum TriggeredBy {
  USER = 'USER',
  SYSTEM = 'SYSTEM',
  CRON = 'CRON',
}

@Entity({ tableName: 'changelogs' })
export class ChangeLog extends BaseEntity {
  @Property({ length: 100, fieldName: 'entity_type' })
  @Index()
  entityType!: string;

  @Property({ type: 'uuid', fieldName: 'entity_id' })
  @Index()
  entityId!: string;

  @Enum(() => ChangeAction)
  action!: ChangeAction;

  @Property({ type: 'jsonb', nullable: true, fieldName: 'old_data' })
  oldData?: Record<string, any>;

  @Property({ type: 'jsonb', nullable: true, fieldName: 'new_data' })
  newData?: Record<string, any>;

  @Property({ type: 'jsonb', nullable: true })
  changes?: Record<string, any>;

  @Enum(() => TriggeredBy)
  @Property({ fieldName: 'triggered_by' })
  triggeredBy!: TriggeredBy;

  @Property({ type: 'uuid', nullable: true, fieldName: 'user_id' })
  @Index()
  userId?: string;

  @Property({ type: 'jsonb', nullable: true })
  metadata?: Record<string, any>;

  constructor(params: {
    entityType: string;
    entityId: string;
    action: ChangeAction;
    oldData?: Record<string, any>;
    newData?: Record<string, any>;
    changes?: Record<string, any>;
    triggeredBy: TriggeredBy;
    userId?: string;
    metadata?: Record<string, any>;
  }) {
    super();
    this.entityType = params.entityType;
    this.entityId = params.entityId;
    this.action = params.action;
    this.oldData = params.oldData;
    this.newData = params.newData;
    this.changes = params.changes;
    this.triggeredBy = params.triggeredBy;
    this.userId = params.userId;
    this.metadata = params.metadata;
  }
}
