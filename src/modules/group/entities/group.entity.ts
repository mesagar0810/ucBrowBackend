import { Entity, Property, Index, OneToMany, Collection } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { GroupRepository } from '../repositories/group.repository';
import { GroupFarm } from './group-farm.entity';
import { GroupSupervisor } from './group-supervisor.entity';

@Entity({ tableName: 'groups', repository: () => GroupRepository })
export class Group extends BaseEntity {
  @Property({ length: 255 })
  name: string;

  @Property({ length: 50, nullable: true })
  @Index()
  type?: string;

  @OneToMany(() => GroupFarm, (groupFarm) => groupFarm.group)
  farms = new Collection<GroupFarm>(this);

  @OneToMany(() => GroupSupervisor, (supervisor) => supervisor.group)
  supervisors = new Collection<GroupSupervisor>(this);

  constructor(name: string, type?: string) {
    super();
    this.name = name;
    this.type = type;
  }
}
