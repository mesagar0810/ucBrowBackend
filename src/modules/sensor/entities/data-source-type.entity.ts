import { Entity, Property } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { DataSourceTypeRepository } from '../repositories/data-source-type.repository';

@Entity({
    tableName: 'data_source_types',
    repository: () => DataSourceTypeRepository,
})
export class DataSourceType extends BaseEntity {
    @Property({ length: 50, unique: true, fieldName: 'name' })
    name!: string;

    @Property({ type: 'text', nullable: true, fieldName: 'description' })
    description?: string;

    @Property({ length: 20, nullable: true, fieldName: 'protocol' })
    protocol?: string;

    @Property({ type: 'jsonb', nullable: true, fieldName: 'config_schema' })
    configSchema?: Record<string, any>;

    @Property({ default: true, fieldName: 'is_active' })
    isActive: boolean = true;

    constructor(name: string) {
        super();
        this.name = name;
    }
}
