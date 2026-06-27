import { Entity, Property, Enum, Index } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { InputRepository } from '../repositories/input.repository';
import { InputType } from './input-type.enum';
import { UnitOfMeasure } from '../../farm/enums/unit-of-measure.enum';

@Entity({ tableName: 'inputs', repository: () => InputRepository })
export class Input extends BaseEntity {
  @Property({ length: 50, unique: true, fieldName: 'code' })
  @Index()
  code: string;

  @Property({ length: 255, fieldName: 'name' })
  name: string;

  @Enum(() => InputType)
  @Property({ fieldName: 'type' })
  type: InputType;

  @Enum(() => UnitOfMeasure)
  @Property({ fieldName: 'default_uom' })
  defaultUom: UnitOfMeasure;

  @Property({ type: 'decimal', precision: 10, scale: 2, nullable: true, fieldName: 'reference_cost_per_unit' })
  referenceCostPerUnit?: number;

  @Property({ type: 'text', nullable: true })
  description?: string;

  @Property({ default: true, fieldName: 'is_active' })
  isActive: boolean = true;

  constructor(params: {
    code: string;
    name: string;
    type: InputType;
    defaultUom: UnitOfMeasure;
    referenceCostPerUnit?: number;
    description?: string;
  }) {
    super();
    this.code = params.code;
    this.name = params.name;
    this.type = params.type;
    this.defaultUom = params.defaultUom;
    if (params.referenceCostPerUnit !== undefined) {
      this.referenceCostPerUnit = params.referenceCostPerUnit;
    }
    if (params.description) {
      this.description = params.description;
    }
  }
}

