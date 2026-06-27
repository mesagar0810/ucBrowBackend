import { Entity, Property, Index } from '@mikro-orm/core';
import { BaseEntity } from '../../../../common/database/base.entity';

@Entity({ tableName: 'soil_data' })
export class SoilData extends BaseEntity {
  @Property({ length: 50, default: 'NEOPERK' })
  @Index()
  source: string = 'NEOPERK';

  @Property({ type: 'jsonb' })
  payload!: Record<string, unknown>;
}
