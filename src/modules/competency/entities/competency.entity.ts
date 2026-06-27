import { Entity, Property, Enum, Index } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { CompetencyRepository } from '../repositories/competency.repository';
import { CompetencyLevel } from './competency-level.enum';

@Entity({ tableName: 'competencies', repository: () => CompetencyRepository })
export class Competency extends BaseEntity {
  @Property({ length: 50, unique: true, fieldName: 'code' })
  @Index()
  code: string;

  @Property({ length: 255, fieldName: 'name' })
  name: string;

  @Enum(() => CompetencyLevel)
  @Property({ fieldName: 'level' })
  level: CompetencyLevel;

  @Property({ type: 'text', nullable: true })
  description?: string;

  @Property({ default: true, fieldName: 'is_active' })
  isActive: boolean = true;

  constructor(params: {
    code: string;
    name: string;
    level: CompetencyLevel;
    description?: string;
  }) {
    super();
    this.code = params.code;
    this.name = params.name;
    this.level = params.level;
    if (params.description) {
      this.description = params.description;
    }
  }
}

