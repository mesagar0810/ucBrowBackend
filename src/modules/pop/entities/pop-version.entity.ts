import { Entity, Property, ManyToOne, Enum, Index } from '@mikro-orm/core';
import { PopVersionRepository } from '../repositories/pop-version.repository';
import { BaseEntity } from '../../../common/database/base.entity';
import { Pop } from './pop.entity';
import { PopStatus } from './pop-status.enum';
import { User } from '../../user/entities/user.entity';

@Entity({ tableName: 'pop_versions', repository: () => PopVersionRepository })
export class PopVersion extends BaseEntity {
  @ManyToOne(() => Pop, { fieldName: 'pop_id' })
  @Index()
  pop: Pop;

  @Property({ type: 'integer', nullable: true })
  version: number | null = null;

  @Property({ type: 'jsonb' })
  data: Record<string, any>;

  @Property({ default: false, fieldName: 'is_current' })
  isCurrent: boolean = false;

  @Enum({ items: () => PopStatus, default: PopStatus.PUBLISHED })
  status: PopStatus = PopStatus.PUBLISHED;

  @ManyToOne(() => User, { nullable: true, fieldName: 'author_id' })
  author?: User;

  @ManyToOne(() => User, { nullable: true, fieldName: 'reviewer_id' })
  reviewer?: User;

  @Property({ type: 'timestamptz', nullable: true, fieldName: 'reviewed_at' })
  reviewedAt?: Date;

  constructor(params: {
    pop: Pop;
    version?: number | null;
    data: Record<string, any>;
    isCurrent?: boolean;
    status?: PopStatus;
    author?: User;
    reviewer?: User;
  }) {
    super();
    this.pop = params.pop;
    this.version = params.version ?? null;
    this.data = params.data;
    if (params.isCurrent !== undefined) {
      this.isCurrent = params.isCurrent;
    }
    if (params.status) {
      this.status = params.status;
    }
    if (params.author) {
      this.author = params.author;
    }
    if (params.reviewer) {
      this.reviewer = params.reviewer;
    }
  }
}
