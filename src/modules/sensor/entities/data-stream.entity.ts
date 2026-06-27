import {
  Entity,
  Property,
  ManyToOne,
  Index,
  OneToMany,
  Collection,
} from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { DataStreamRepository } from '../repositories/data-stream.repository';
import { Asset } from './asset.entity';
import { Observation } from './observation.entity';
import { ForecastValue } from './forecast-value.entity';

export type DataStreamType = 'numeric' | 'text' | 'boolean' | 'json';

@Entity({ tableName: 'data_streams', repository: () => DataStreamRepository })
export class DataStream extends BaseEntity {
  @ManyToOne(() => Asset, { fieldName: 'asset_id' })
  @Index()
  asset!: Asset;

  @Property({ length: 80 })
  name!: string;

  @Property({ length: 20, nullable: true })
  unit?: string;

  @Property({ length: 20, fieldName: 'data_type' })
  dataType: DataStreamType = 'numeric';

  @Property({ default: false, fieldName: 'is_forecast' })
  isForecast: boolean = false;

  @Property({ default: true, fieldName: 'is_active' })
  isActive: boolean = true;

  @OneToMany(() => Observation, (obs) => obs.dataStream)
  observations = new Collection<Observation>(this);

  @OneToMany(() => ForecastValue, (fv) => fv.dataStream)
  forecastValues = new Collection<ForecastValue>(this);

  constructor(params: {
    asset: Asset;
    name: string;
    unit?: string;
    dataType?: DataStreamType;
    isForecast?: boolean;
  }) {
    super();
    this.asset = params.asset;
    this.name = params.name;
    this.unit = params.unit;
    if (params.dataType) this.dataType = params.dataType;
    if (params.isForecast != null) this.isForecast = params.isForecast;
  }
}
