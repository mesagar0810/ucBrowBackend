import { Entity, ManyToOne, Unique } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { User } from './user.entity';
import { Farm } from '../../farm/entities/farm.entity';
import { UserFarmAccessRepository } from '../repositories/user-farm-access.repository';

@Entity({
  tableName: 'user_farm_access',
  repository: () => UserFarmAccessRepository,
})
@Unique({ properties: ['user', 'farm'] })
export class UserFarmAccess extends BaseEntity {
  @ManyToOne(() => User, { fieldName: 'user_id', deleteRule: 'cascade' })
  user: User;

  @ManyToOne(() => Farm, {
    nullable: true,
    fieldName: 'farm_id',
    deleteRule: 'cascade',
  })
  farm?: Farm; // NULL = access to ALL farms

  constructor(user: User, farm?: Farm) {
    super();
    this.user = user;
    this.farm = farm;
  }
}
