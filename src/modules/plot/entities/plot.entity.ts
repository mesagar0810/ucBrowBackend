import { Entity, Property, ManyToOne, Enum, Unique } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { PlotRepository } from '../repositories/plot.repository';
import { Farm } from '../../farm/entities/farm.entity';
import { UnitOfMeasure } from '../../farm/enums/unit-of-measure.enum';
import type { Boundary } from '../../../config/gis.config';
import { GeometryType } from '../../../common/database/types/geometry.type';

@Entity({ tableName: 'plots', repository: () => PlotRepository })
@Unique({ properties: ['farm', 'code'] })
export class Plot extends BaseEntity {
  @ManyToOne(() => Farm, { fieldName: 'farm_id', deleteRule: 'cascade' })
  farm: Farm;

  @Property({ length: 50, fieldName: 'code' })
  code: string;

  @Property({ length: 255, nullable: true, fieldName: 'name' })
  name?: string;

  @Property({ length: 255, nullable: true, fieldName: 'alias' })
  alias?: string;

  @Property({ type: 'text', nullable: true, fieldName: 'image_url' })
  imageUrl?: string;

  @Property({ type: 'decimal', precision: 10, scale: 4, nullable: true })
  area?: number;

  @Property({
    type: 'decimal',
    precision: 10,
    scale: 4,
    nullable: true,
    fieldName: 'cultivated_area',
  })
  cultivatedArea?: number;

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

  @Property({ type: 'jsonb', nullable: true })
  metadata?: Record<string, any>;

  constructor(farm: Farm, code: string) {
    super();
    this.farm = farm;
    this.code = code;
  }
}
