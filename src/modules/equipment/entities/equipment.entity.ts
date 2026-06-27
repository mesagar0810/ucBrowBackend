import { Entity, Property, Enum, Index } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { EquipmentRepository } from '../repositories/equipment.repository';
import { EquipmentCategory } from './equipment-category.enum';

@Entity({ tableName: 'equipment', repository: () => EquipmentRepository })
export class Equipment extends BaseEntity {
  @Property({ length: 50, unique: true, fieldName: 'code' })
  @Index()
  code: string;

  @Property({ length: 255, fieldName: 'name' })
  name: string;

  @Enum(() => EquipmentCategory)
  @Property({ fieldName: 'category' })
  category: EquipmentCategory;

  @Property({ type: 'text', nullable: true })
  description?: string;

  @Property({ type: 'jsonb', nullable: true })
  specifications?: Record<string, any>;

  @Property({ default: true, fieldName: 'is_active' })
  isActive: boolean = true;

  constructor(params: {
    code: string;
    name: string;
    category: EquipmentCategory;
    description?: string;
    specifications?: Record<string, any>;
  }) {
    super();
    this.code = params.code;
    this.name = params.name;
    this.category = params.category;
    if (params.description) {
      this.description = params.description;
    }
    if (params.specifications) {
      this.specifications = params.specifications;
    }
  }
}

