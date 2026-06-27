import { Entity, Property, ManyToOne, Index } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { User } from '../../user/entities/user.entity';
import { RefreshTokenRepository } from '../repositories/refresh-token.repository';

@Entity({
  tableName: 'refresh_tokens',
  repository: () => RefreshTokenRepository,
})
export class RefreshToken extends BaseEntity {
  @ManyToOne(() => User)
  @Index()
  user: User;

  @Property({ length: 500, fieldName: 'token' })
  @Index()
  token: string;

  @Property({ fieldName: 'expires_at' })
  expiresAt: Date;

  @Property({ default: false, fieldName: 'is_revoked' })
  isRevoked: boolean = false;

  @Property({ nullable: true, fieldName: 'revoked_at' })
  revokedAt?: Date;

  @Property({ length: 500, nullable: true, fieldName: 'user_agent' })
  userAgent?: string;

  @Property({ length: 45, nullable: true, fieldName: 'ip_address' })
  ipAddress?: string;

  constructor(user: User, token: string, expiresAt: Date) {
    super();
    this.user = user;
    this.token = token;
    this.expiresAt = expiresAt;
  }

  isExpired(): boolean {
    return new Date() > this.expiresAt;
  }

  isValid(): boolean {
    return !this.isRevoked && !this.isExpired();
  }
}
