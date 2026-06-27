import { BaseRepository } from '../../../common/database/base.repository';
import { RefreshToken } from '../entities/refresh-token.entity';
import { User } from '../../user/entities/user.entity';

export class RefreshTokenRepository extends BaseRepository<RefreshToken> {
  /**
   * Find a valid refresh token
   */
  async findValidToken(token: string): Promise<RefreshToken | null> {
    return this.findOne(
      {
        token,
        isRevoked: false,
        deletedAt: null,
      },
      { populate: ['user'] },
    );
  }

  /**
   * Revoke a refresh token
   */
  async revokeToken(token: string): Promise<void> {
    await this.nativeUpdate(
      { token },
      { isRevoked: true, revokedAt: new Date() },
    );
  }

  /**
   * Revoke all tokens for a user
   */
  async revokeAllUserTokens(user: User): Promise<void> {
    await this.nativeUpdate(
      { user, isRevoked: false },
      { isRevoked: true, revokedAt: new Date() },
    );
  }

  /**
   * Delete expired tokens
   */
  async deleteExpiredTokens(): Promise<number> {
    return this.nativeDelete({
      expiresAt: { $lt: new Date() },
    });
  }

  /**
   * Delete revoked tokens older than specified days
   */
  async deleteRevokedTokens(daysOld: number = 30): Promise<number> {
    const date = new Date();
    date.setDate(date.getDate() - daysOld);

    return this.nativeDelete({
      isRevoked: true,
      revokedAt: { $lt: date },
    });
  }
}
