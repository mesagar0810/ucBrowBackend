import { BaseRepository } from '../../../common/database/base.repository';
import { User, UserStatus } from '../entities/user.entity';

export class UserRepository extends BaseRepository<User> {
  /**
   * Find user by email (excluding soft deleted)
   */
  async findByEmail(email: string): Promise<User | null> {
    const normalizedEmail = email.trim();
    return this.findOneActive({ email: { $ilike: normalizedEmail } });
  }

  /**
   * Find user by username (excluding soft deleted)
   */
  async findByUsername(username: string): Promise<User | null> {
    const normalizedUsername = username.trim();
    return this.findOneActive({ username: { $ilike: normalizedUsername } });
  }

  /**
   * Find user with roles (single)
   */
  async findWithRoles(id: string): Promise<User | null> {
    return this.findOne({ id, deletedAt: null }, { populate: ['roles'] });
  }

  /**
   * Find a single active user and populate its roles
   */
  async findOneWithRoles(
    where: Parameters<typeof this.findOne>[0],
  ): Promise<User | null> {
    return this.findOne(
      Object.assign({}, where, { deletedAt: null }) as any,
      { populate: ['roles'] },
    );
  }

  /**
   * Find many users with roles populated (for list endpoints)
   */
  async findManyWithRoles(
    where: Parameters<typeof this.find>[0],
    options?: Parameters<typeof this.find>[1],
  ): Promise<User[]> {
    return this.find(
      Object.assign({}, where, { deletedAt: null }) as any,
      { ...options, populate: ['roles'] },
    );
  }

  /**
   * findAndCount with roles populated
   */
  async findAndCountWithRoles(
    where: Parameters<typeof this.findAndCount>[0],
    options?: Parameters<typeof this.findAndCount>[1],
  ): Promise<[User[], number]> {
    return this.findAndCount(
      Object.assign({}, where, { deletedAt: null }) as any,
      { ...options, populate: ['roles'] },
    );
  }

  /**
   * Find user with roles and permissions
   */
  async findWithRolesAndPermissions(id: string): Promise<User | null> {
    return this.findOne(
      { id, deletedAt: null },
      { populate: ['roles', 'roles.permissions'] },
    );
  }

  /**
   * Find active users (with roles populated)
   */
  async findActiveUsers(): Promise<User[]> {
    return this.findManyWithRoles({ status: UserStatus.ACTIVE });
  }

  /**
   * Check if email exists
   */
  async emailExists(email: string): Promise<boolean> {
    const normalizedEmail = email.trim();
    const count = await this.count({
      email: { $ilike: normalizedEmail },
      deletedAt: null,
    });
    return count > 0;
  }

  /**
   * Check if username exists
   */
  async usernameExists(username: string): Promise<boolean> {
    const normalizedUsername = username.trim();
    const count = await this.count({
      username: { $ilike: normalizedUsername },
      deletedAt: null,
    });
    return count > 0;
  }

  /**
   * Update last login time
   */
  async updateLastLogin(user: User): Promise<void> {
    user.lastLoginAt = new Date();
    await this.getEntityManager().flush();
  }

  /**
   * Verify user email
   */
  async verifyEmail(user: User): Promise<void> {
    user.isEmailVerified = true;
    user.emailVerifiedAt = new Date();
    await this.getEntityManager().flush();
  }
}
