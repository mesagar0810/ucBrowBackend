import { Entity, Property, ManyToOne, Index } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { ObservationRepository } from '../repositories/observation.repository';
import { DataStream } from './data-stream.entity';
import { GeometryType } from '../../../common/database/types/geometry.type';

@Entity({ tableName: 'observations', repository: () => ObservationRepository })
export class Observation extends BaseEntity {
  @ManyToOne(() => DataStream, { fieldName: 'data_stream_id' })
  @Index()
  dataStream!: DataStream;

  @Property({ type: 'timestamptz', fieldName: 'observed_at' })
  @Index()
  observedAt!: Date;

  @Property({ type: 'float', nullable: true, fieldName: 'value_numeric' })
  valueNumeric?: number;

  @Property({ type: 'text', nullable: true, fieldName: 'value_text' })
  valueText?: string;

  // Optional location stored as PostGIS geometry(Point, 4326)
  @Property({
    type: GeometryType,
    nullable: true,
    comment: 'GeoJSON Point stored as PostGIS geometry',
  })
  location?: { type: 'Point'; coordinates: [number, number] };

  @Property({ length: 50, nullable: true, fieldName: 'entity_type' })
  @Index()
  entityType?: string;

  @Property({ length: 64, nullable: true, fieldName: 'entity_id' })
  @Index()
  entityId?: string;

  @Property({ length: 255, nullable: true, fieldName: 'entity_name' })
  entityName?: string;

  @Property({ type: 'smallint', default: 0, fieldName: 'quality_flag' })
  qualityFlag: number = 0;

  constructor(params: {
    dataStream: DataStream;
    observedAt: Date;
    valueNumeric?: number;
    valueText?: string;
  }) {
    super();
    this.dataStream = params.dataStream;
    this.observedAt = params.observedAt;
    this.valueNumeric = params.valueNumeric;
    this.valueText = params.valueText;
  }
}
