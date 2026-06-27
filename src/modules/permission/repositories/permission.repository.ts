import { BaseRepository } from '../../../common/database/base.repository';
import { Permission } from '../entities/permission.entity';

export class PermissionRepository extends BaseRepository<Permission> {
  /**
   * Find permission by resource and action
   */
  async findByResourceAndAction(
    resource: string,
    action: string,
  ): Promise<Permission | null> {
    return this.findOneActive({ resource, action });
  }

  /**
   * Find all permissions for a resource
   */
  async findByResource(resource: string): Promise<Permission[]> {
    return this.findAllActive({ resource });
  }

  /**
   * Check if permission exists
   */
  async permissionExists(resource: string, action: string): Promise<boolean> {
    const count = await this.count({ resource, action, deletedAt: null });
    return count > 0;
  }

  /**
   * Find permission with roles
   */
  async findWithRoles(id: string): Promise<Permission | null> {
    return this.findOne({ id, deletedAt: null }, { populate: ['roles'] });
  }
}
