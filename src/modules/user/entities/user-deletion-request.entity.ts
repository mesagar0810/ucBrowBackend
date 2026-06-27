import { Entity, ManyToOne, Property } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { User } from './user.entity';

/**
 * Stores account-deletion requests. We do NOT delete or soft-delete the user
 * here — this is just a record of the request for follow-up.
 */
@Entity({ tableName: 'user_deletion_requests' })
export class UserDeletionRequest extends BaseEntity {
  @ManyToOne(() => User, { fieldName: 'user_id' })
  user: User;

  @Property({ type: 'text', nullable: true })
  reason?: string;

  /** Where the request came from (e.g. an explicit client value or the User-Agent). */
  @Property({ type: 'text', nullable: true })
  source?: string;

  @Property({ default: 'PENDING' })
  status: string = 'PENDING';

  constructor(user: User, reason?: string, source?: string) {
    super();
    this.user = user;
    this.reason = reason;
    this.source = source;
  }
}
