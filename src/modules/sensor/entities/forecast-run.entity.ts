import {
  Entity,
  Property,
  ManyToOne,
  Index,
  OneToMany,
  Collection,
} from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { ForecastRunRepository } from '../repositories/forecast-run.repository';
import { Asset } from './asset.entity';
import { ForecastValue } from './forecast-value.entity';

@Entity({ tableName: 'forecast_runs', repository: () => ForecastRunRepository })
export class ForecastRun extends BaseEntity {
  @ManyToOne(() => Asset, { fieldName: 'asset_id' })
  @Index()
  asset!: Asset;

  @Property({ length: 100, nullable: true, fieldName: 'model_name' })
  modelName?: string;

  @Property({ type: 'timestamptz', fieldName: 'issued_at' })
  @Index()
  issuedAt!: Date;

  @Property({ type: 'int', fieldName: 'horizon_hours' })
  horizonHours!: number;

  @OneToMany(() => ForecastValue, (fv) => fv.forecastRun)
  values = new Collection<ForecastValue>(this);

  constructor(params: {
    asset: Asset;
    issuedAt: Date;
    horizonHours: number;
    modelName?: string;
  }) {
    super();
    this.asset = params.asset;
    this.issuedAt = params.issuedAt;
    this.horizonHours = params.horizonHours;
    this.modelName = params.modelName;
  }
}
