import {
  Entity,
  Property,
  ManyToOne,
  OneToMany,
  Index,
  Collection,
} from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { PopRepository } from '../repositories/pop.repository';
import { Crop } from '../../crop/entities/crop.entity';
import { Variety } from '../../crop/entities/variety.entity';
import { PopVersion } from './pop-version.entity';

@Entity({ tableName: 'pop', repository: () => PopRepository })
export class Pop extends BaseEntity {
  @Property({ length: 50, unique: true, fieldName: 'code' })
  @Index()
  code: string;

  @Property({ length: 255, fieldName: 'name' })
  name: string;

  @Property({ type: 'text', nullable: true })
  description?: string;

  @ManyToOne(() => Crop, { nullable: true, fieldName: 'crop_id' })
  @Index()
  crop?: Crop;

  @ManyToOne(() => Variety, { nullable: true, fieldName: 'variety_id' })
  @Index()
  variety?: Variety;

  @OneToMany(() => PopVersion, (version) => version.pop)
  versions = new Collection<PopVersion>(this);

  constructor(params: {
    code: string;
    name: string;
    crop?: Crop;
    variety?: Variety;
    description?: string;
  }) {
    super();
    this.code = params.code;
    this.name = params.name;
    if (params.crop) {
      this.crop = params.crop;
    }
    if (params.variety) {
      this.variety = params.variety;
    }
    if (params.description) {
      this.description = params.description;
    }
  }
}
