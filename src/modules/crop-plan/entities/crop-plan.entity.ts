import {
  Entity,
  Property,
  ManyToOne,
  OneToMany,
  Collection,
  Enum,
} from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { CropPlanRepository } from '../repositories/crop-plan.repository';
import { Farm } from '../../farm/entities/farm.entity';
import { Cultivation } from '../../cultivation/entities/cultivation.entity';

export enum CropPlanType {
  SIMULATION = 'SIMULATION',
  TRIAL = 'TRIAL',
  ACTUAL = 'ACTUAL',
}

export enum CropPlanStatus {
  PLANNED = 'PLANNED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

@Entity({ tableName: 'crop_plans', repository: () => CropPlanRepository })
export class CropPlan extends BaseEntity {
  @Property({ length: 255, fieldName: 'name' })
  name: string;

  @ManyToOne(() => Farm, { fieldName: 'farm_id', deleteRule: 'cascade' })
  farm: Farm;

  @Enum(() => CropPlanType)
  @Property({ default: CropPlanType.ACTUAL, fieldName: 'type' })
  type: CropPlanType = CropPlanType.ACTUAL;

  @Enum(() => CropPlanStatus)
  @Property({ default: CropPlanStatus.PLANNED })
  status: CropPlanStatus = CropPlanStatus.PLANNED;

  @Property({ type: 'text', nullable: true })
  notes?: string;

  @Property({ type: 'timestamp', nullable: true, fieldName: 'started_at' })
  startedAt?: Date;

  @Property({ type: 'timestamp', nullable: true, fieldName: 'ended_at' })
  endedAt?: Date;

  @OneToMany(() => Cultivation, (cultivation) => cultivation.cropPlan)
  cultivations = new Collection<Cultivation>(this);

  constructor(name: string, farm: Farm) {
    super();
    this.name = name;
    this.farm = farm;
  }
}
