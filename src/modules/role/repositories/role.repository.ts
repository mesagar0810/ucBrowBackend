import { BaseRepository } from '../../../common/database/base.repository';
import { Role } from '../entities/role.entity';

export class RoleRepository extends BaseRepository<Role> {
  /**
   * Find role by name (excluding soft deleted)
   */
  async findByName(name: string): Promise<Role | null> {
    return this.findOneActive({ name });
  }

  /**
   * Check if role exists
   */
  async roleExists(name: string): Promise<boolean> {
    const count = await this.count({ name, deletedAt: null });
    return count > 0;
  }

  /**
   * Find role with permissions
   */
  async findWithPermissions(id: string): Promise<Role | null> {
    return this.findOne({ id, deletedAt: null }, { populate: ['permissions'] });
  }

  /**
   * Find role with users
   */
  async findWithUsers(id: string): Promise<Role | null> {
    return this.findOne({ id, deletedAt: null }, { populate: ['users'] });
  }
}
