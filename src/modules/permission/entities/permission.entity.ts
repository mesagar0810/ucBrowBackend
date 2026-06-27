import {
  Entity,
  Property,
  ManyToMany,
  Collection,
  Index,
  Unique,
} from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { PermissionRepository } from '../repositories/permission.repository';
import { Role } from '../../role/entities/role.entity';

@Entity({ tableName: 'permissions', repository: () => PermissionRepository })
@Unique({ properties: ['resource', 'action'] })
export class Permission extends BaseEntity {
  @Property()
  @Index()
  resource: string;

  @Property()
  @Index()
  action: string;

  @Property({ type: 'text', nullable: true })
  description?: string;

  @ManyToMany(() => Role, (role) => role.permissions)
  roles = new Collection<Role>(this);

  constructor(resource: string, action: string, description?: string) {
    super();
    this.resource = resource;
    this.action = action;
    if (description) {
      this.description = description;
    }
  }

  get identifier(): string {
    return `${this.resource}:${this.action}`;
  }
}
