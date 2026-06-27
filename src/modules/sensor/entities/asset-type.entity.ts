import { Entity, Property, OneToMany, Collection } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { AssetTypeRepository } from '../repositories/asset-type.repository';
import { Asset } from './asset.entity';

@Entity({ tableName: 'asset_types', repository: () => AssetTypeRepository })
export class AssetType extends BaseEntity {
  @Property({ length: 50, unique: true })
  name: string;

  @Property({ default: false, fieldName: 'is_dynamic' })
  isDynamic: boolean = false;

  @Property({ default: true, fieldName: 'is_active' })
  isActive: boolean = true;

  @Property({ nullable: true, type: 'text' })
  description?: string;

  @OneToMany(() => Asset, (asset) => asset.assetType)
  assets = new Collection<Asset>(this);

  constructor(name: string) {
    super();
    this.name = name;
  }
}
