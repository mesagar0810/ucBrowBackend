import { Entity, Property, ManyToOne, Enum } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { CultivationRepository } from '../repositories/cultivation.repository';
import { CropPlan } from '../../crop-plan/entities/crop-plan.entity';
import { Variety } from '../../crop/entities/variety.entity';
import { Plot } from '../../plot/entities/plot.entity';

export enum CultivationStage {
  SOWING = 'SOWING',
  GERMINATION = 'GERMINATION',
  VEGETATIVE = 'VEGETATIVE',
  FLOWERING = 'FLOWERING',
  FRUITING = 'FRUITING',
  MATURATION = 'MATURATION',
  HARVESTING = 'HARVESTING',
  POST_HARVEST = 'POST_HARVEST',
}

@Entity({ tableName: 'cultivations', repository: () => CultivationRepository })
export class Cultivation extends BaseEntity {
  @ManyToOne(() => CropPlan, {
    fieldName: 'crop_plan_id',
    deleteRule: 'cascade',
  })
  cropPlan: CropPlan;

  @ManyToOne(() => Variety, { fieldName: 'crop_variety_id' })
  cropVariety: Variety;

  @ManyToOne(() => Plot, { fieldName: 'plot_id' })
  plot: Plot;

  @Enum(() => CultivationStage)
  @Property({ nullable: true })
  stage?: CultivationStage;

  @Property({ type: 'date', fieldName: 'start_date' })
  startDate: Date;

  @Property({ type: 'date', nullable: true, fieldName: 'end_date' })
  endDate?: Date;

  @Property({ type: 'text', nullable: true })
  notes?: string;

  constructor(
    cropPlan: CropPlan,
    cropVariety: Variety,
    plot: Plot,
    startDate: Date,
  ) {
    super();
    this.cropPlan = cropPlan;
    this.cropVariety = cropVariety;
    this.plot = plot;
    this.startDate = startDate;
  }
}
