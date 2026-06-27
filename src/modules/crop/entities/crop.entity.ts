import { Entity, Property, OneToMany, Collection } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { CropRepository } from '../repositories/crop.repository';
import { Variety } from './variety.entity';

@Entity({ tableName: 'crops', repository: () => CropRepository })
export class Crop extends BaseEntity {
  @Property({ length: 255, unique: true, fieldName: 'name' })
  name: string;

  @Property({ length: 50, nullable: true, unique: true, fieldName: 'odoo_id' })
  odooId?: string;

  @Property({ type: 'jsonb', nullable: true, fieldName: 'localization' })
  localization?: Record<string, any>;

  @OneToMany(() => Variety, (variety) => variety.crop)
  varieties = new Collection<Variety>(this);

  constructor(name: string) {
    super();
    this.name = name;
  }
}
