import {
  Entity,
  Property,
  ManyToMany,
  Collection,
  Index,
} from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { RoleRepository } from '../repositories/role.repository';
import { User } from '../../user/entities/user.entity';
import { Permission } from '../../permission/entities/permission.entity';

@Entity({ tableName: 'roles', repository: () => RoleRepository })
export class Role extends BaseEntity {
  @Property({ unique: true })
  @Index()
  name: string;

  @Property({ type: 'text', nullable: true })
  description?: string;

  @ManyToMany(() => User, (user) => user.roles)
  users = new Collection<User>(this);

  @ManyToMany(() => Permission, (permission) => permission.roles, {
    owner: true,
    hidden: true,
  })
  permissions = new Collection<Permission>(this);

  constructor(name: string, description?: string) {
    super();
    this.name = name;
    if (description) {
      this.description = description;
    }
  }
}
