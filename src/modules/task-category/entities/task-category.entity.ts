import { Entity, Property } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { TaskCategoryRepository } from '../repositories/task-category.repository';

@Entity({
  tableName: 'task_categories',
  repository: () => TaskCategoryRepository,
})
export class TaskCategory extends BaseEntity {
  @Property({ length: 255, unique: true, fieldName: 'name' })
  name: string;

  @Property({ type: 'text', nullable: true })
  description?: string;

  @Property({ type: 'jsonb', nullable: true, fieldName: 'required_entities' })
  requiredEntities?: Record<string, boolean>;

  @Property({ type: 'jsonb', nullable: true, fieldName: 'localization' })
  localization?: Record<string, any>;

  constructor(name: string) {
    super();
    this.name = name;
  }
}
