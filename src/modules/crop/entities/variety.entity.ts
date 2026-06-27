import {
  Entity,
  Property,
  ManyToOne,
  Enum,
  Unique,
  Index,
} from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { VarietyRepository } from '../repositories/variety.repository';
import { Crop } from './crop.entity';
import { HarvestType } from './harvest-type.enum';

@Entity({ tableName: 'crop_varieties', repository: () => VarietyRepository })
@Unique({ properties: ['crop', 'name'] })
export class Variety extends BaseEntity {
  @ManyToOne(() => Crop, { fieldName: 'crop_id' })
  @Index({ name: 'idx_crop_varieties_crop_id' })
  crop: Crop;

  @Property({ length: 255, fieldName: 'name' })
  name: string;

  @Property({ length: 50, nullable: true, fieldName: 'code' })
  code?: string;

  @Enum(() => HarvestType)
  @Property({ fieldName: 'harvest_type' })
  harvestType: HarvestType;

  @Property({ type: 'text', nullable: true })
  description?: string;

  @Property({ type: 'jsonb', nullable: true })
  cycles?: {
    totalCycle?: number;
    cropCycle?: number;
    maturityCycleDays?: number;
    growthCycleDays?: number;
    harvestCycleDays?: number;
    numberOfCropCycle?: number;
  };

  @Property({ type: 'jsonb', nullable: true, fieldName: 'localization' })
  localization?: Record<string, any>;

  constructor(
    crop: Crop,
    name: string,
    harvestType: HarvestType,
    description?: string,
  ) {
    super();
    this.crop = crop;
    this.name = name;
    this.harvestType = harvestType;
    if (description) {
      this.description = description;
    }
  }
}
