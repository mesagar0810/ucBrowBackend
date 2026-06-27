import { Entity, ManyToOne, Unique } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { GroupFarmRepository } from '../repositories/group-farm.repository';
import { Group } from './group.entity';
import { Farm } from '../../farm/entities/farm.entity';

@Entity({
  tableName: 'group_farms',
  repository: () => GroupFarmRepository,
})
@Unique({ properties: ['group', 'farm'] })
export class GroupFarm extends BaseEntity {
  @ManyToOne(() => Group, { fieldName: 'group_id', deleteRule: 'cascade' })
  group: Group;

  @ManyToOne(() => Farm, { fieldName: 'farm_id', deleteRule: 'cascade' })
  farm: Farm;

  constructor(group: Group, farm: Farm) {
    super();
    this.group = group;
    this.farm = farm;
  }
}
