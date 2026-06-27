import { Entity, Property, ManyToOne, Index } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { AssetAssignmentRepository } from '../repositories/asset-assignment.repository';
import { Asset } from './asset.entity';

@Entity({
  tableName: 'asset_assignments',
  repository: () => AssetAssignmentRepository,
})
export class AssetAssignment extends BaseEntity {
  @ManyToOne(() => Asset, { fieldName: 'asset_id' })
  @Index()
  asset!: Asset;

  @Property({ length: 50, fieldName: 'entity_type' })
  @Index()
  entityType!: string; // e.g., 'FARM', 'PLOT'

  @Property({ length: 64, fieldName: 'entity_id' })
  @Index()
  entityId!: string;

  @Property({ length: 255, nullable: true, fieldName: 'entity_name' })
  entityName?: string;

  @Property({ type: 'timestamptz', fieldName: 'assigned_from' })
  assignedFrom!: Date;

  @Property({ type: 'timestamptz', nullable: true, fieldName: 'assigned_to' })
  assignedTo?: Date;

  constructor(params: {
    asset: Asset;
    entityType: string;
    entityId: string;
    assignedFrom: Date;
    entityName?: string;
  }) {
    super();
    this.asset = params.asset;
    this.entityType = params.entityType;
    this.entityId = params.entityId;
    this.assignedFrom = params.assignedFrom;
    this.entityName = params.entityName;
  }
}
