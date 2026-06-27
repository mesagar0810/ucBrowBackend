import { Entity, ManyToOne, Unique } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { GroupSupervisorRepository } from '../repositories/group-supervisor.repository';
import { Group } from './group.entity';
import { User } from '../../user/entities/user.entity';

@Entity({
  tableName: 'group_supervisors',
  repository: () => GroupSupervisorRepository,
})
@Unique({ properties: ['group', 'user'] })
export class GroupSupervisor extends BaseEntity {
  @ManyToOne(() => Group, { fieldName: 'group_id', deleteRule: 'cascade' })
  group: Group;

  @ManyToOne(() => User, { fieldName: 'user_id', deleteRule: 'cascade' })
  user: User;

  constructor(group: Group, user: User) {
    super();
    this.group = group;
    this.user = user;
  }
}
