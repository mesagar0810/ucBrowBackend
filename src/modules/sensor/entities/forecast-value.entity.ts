import { Entity, Property, ManyToOne, Index } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { ForecastValueRepository } from '../repositories/forecast-value.repository';
import { ForecastRun } from './forecast-run.entity';
import { DataStream } from './data-stream.entity';

@Entity({
  tableName: 'forecast_values',
  repository: () => ForecastValueRepository,
})
export class ForecastValue extends BaseEntity {
  @ManyToOne(() => ForecastRun, { fieldName: 'forecast_run_id' })
  @Index()
  forecastRun!: ForecastRun;

  @ManyToOne(() => DataStream, { fieldName: 'data_stream_id' })
  @Index()
  dataStream!: DataStream;

  @Property({ type: 'timestamptz', fieldName: 'valid_from' })
  validFrom!: Date;

  @Property({ type: 'numeric', nullable: true, fieldName: 'value_numeric' })
  valueNumeric?: string;

  @Property({ type: 'text', nullable: true, fieldName: 'value_text' })
  valueText?: string;

  @Property({ type: 'numeric', nullable: true, fieldName: 'confidence_low' })
  confidenceLow?: string;

  @Property({ type: 'numeric', nullable: true, fieldName: 'confidence_high' })
  confidenceHigh?: string;

  @Property({ length: 50, nullable: true, fieldName: 'entity_type' })
  @Index()
  entityType?: string;

  @Property({ length: 64, nullable: true, fieldName: 'entity_id' })
  @Index()
  entityId?: string;

  @Property({ length: 255, nullable: true, fieldName: 'entity_name' })
  entityName?: string;

  constructor(params: {
    forecastRun: ForecastRun;
    dataStream: DataStream;
    validFrom: Date;
    valueNumeric?: string;
    valueText?: string;
  }) {
    super();
    this.forecastRun = params.forecastRun;
    this.dataStream = params.dataStream;
    this.validFrom = params.validFrom;
    this.valueNumeric = params.valueNumeric;
    this.valueText = params.valueText;
  }
}
