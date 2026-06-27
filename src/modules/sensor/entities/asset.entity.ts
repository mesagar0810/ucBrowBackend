import {
  Entity,
  Property,
  ManyToOne,
  Index,
  OneToMany,
  Collection,
} from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { AssetRepository } from '../repositories/asset.repository';
import { AssetType } from './asset-type.entity';
import { DataStream } from './data-stream.entity';
import { AssetAssignment } from './asset-assignment.entity';
import { GeometryType } from '../../../common/database/types/geometry.type';

@Entity({ tableName: 'assets', repository: () => AssetRepository })
export class Asset extends BaseEntity {
  @ManyToOne(() => AssetType, { fieldName: 'asset_type_id' })
  @Index()
  assetType!: AssetType;

  @Property({ length: 100 })
  name!: string;

  @Property({ length: 64, nullable: true, fieldName: 'external_id' })
  @Index()
  externalId?: string;

  // Store location as PostGIS geometry(Point, 4326) via GeometryType
  @Property({
    type: GeometryType,
    nullable: true,
    comment: 'GeoJSON Point stored as PostGIS geometry',
  })
  location?: { type: 'Point'; coordinates: [number, number] };

  @Property({ default: true, fieldName: 'is_active' })
  isActive: boolean = true;

  @OneToMany(() => DataStream, (stream) => stream.asset)
  dataStreams = new Collection<DataStream>(this);

  @OneToMany(() => AssetAssignment, (assign) => assign.asset)
  assignments = new Collection<AssetAssignment>(this);

  constructor(params: {
    assetType: AssetType;
    name: string;
    externalId?: string;
  }) {
    super();
    this.assetType = params.assetType;
    this.name = params.name;
    this.externalId = params.externalId;
  }
}
