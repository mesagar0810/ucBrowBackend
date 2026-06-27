import {
  Entity,
  Property,
  ManyToOne,
  OneToMany,
  Collection,
  Enum,
} from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { FarmRepository } from '../repositories/farm.repository';
import { User } from '../../user/entities/user.entity';
import { Plot } from '../../plot/entities/plot.entity';
import { CropPlan } from '../../crop-plan/entities/crop-plan.entity';
import { UnitOfMeasure } from '../enums/unit-of-measure.enum';
import type { Boundary } from '../../../config/gis.config';
import { GeometryType } from '../../../common/database/types/geometry.type';

@Entity({ tableName: 'farms', repository: () => FarmRepository })
export class Farm extends BaseEntity {
  @Property({ length: 255, fieldName: 'name' })
  name: string;

  @Property({
    length: 50,
    nullable: true,
    unique: true,
    fieldName: 'code',
  })
  code?: string;

  @Property({ length: 50, nullable: true, unique: true, fieldName: 'odoo_id' })
  odooId?: string;

  @Property({ type: 'text', nullable: true, fieldName: 'location_address' })
  locationAddress?: string;

  @Property({ type: 'text', nullable: true, fieldName: 'image_url' })
  imageUrl?: string;

  @ManyToOne(() => User, {
    nullable: true,
    fieldName: 'owner_id',
    deleteRule: 'set null',
  })
  owner?: User;

  @Property({ type: 'decimal', precision: 10, scale: 4, nullable: true })
  area?: number;

  @Enum(() => UnitOfMeasure)
  @Property({ default: UnitOfMeasure.ACRE, fieldName: 'area_unit' })
  areaUnit: UnitOfMeasure = UnitOfMeasure.ACRE;

  @Property({
    type: GeometryType,
    nullable: true,
    comment:
      'GeoJSON boundary (Polygon/MultiPolygon/Feature/FeatureCollection) stored as PostGIS geometry',
  })
  boundary?: Boundary;

  @Property({
    type: GeometryType,
    nullable: true,
    comment: 'GeoJSON Point stored as PostGIS geometry',
  })
  location?: { type: 'Point'; coordinates: [number, number] };

  @Property({ type: 'jsonb', nullable: true })
  metadata?: Record<string, any>;

  @Property({ type: 'jsonb', nullable: true, fieldName: 'localization' })
  localization?: Record<string, any>;

  @OneToMany(() => Plot, (plot) => plot.farm)
  plots = new Collection<Plot>(this);

  @OneToMany(() => CropPlan, (cropPlan) => cropPlan.farm)
  cropPlans = new Collection<CropPlan>(this);

  constructor(name: string) {
    super();
    this.name = name;
  }
}
