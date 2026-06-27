import {
    Entity,
    Property,
    ManyToOne,
    Index,
} from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { OnboardingTemplateRepository } from '../repositories/onboarding-template.repository';
import { AssetType } from './asset-type.entity';
import { DataSourceType } from './data-source-type.entity';

@Entity({
    tableName: 'onboarding_templates',
    repository: () => OnboardingTemplateRepository,
})
export class OnboardingTemplate extends BaseEntity {
    @Property({ length: 100, unique: true })
    name!: string;

    @Property({ type: 'text', nullable: true })
    description?: string;

    @ManyToOne(() => AssetType, { fieldName: 'asset_type_id' })
    @Index()
    assetType!: AssetType;

    @ManyToOne(() => DataSourceType, { fieldName: 'data_source_type_id' })
    @Index()
    dataSourceType!: DataSourceType;

    @Property({ type: 'jsonb', nullable: true, fieldName: 'default_connection_config' })
    defaultConnectionConfig?: Record<string, any>;

    @Property({ type: 'jsonb', nullable: true, fieldName: 'default_data_mapping' })
    defaultDataMapping?: Record<string, any>;

    @Property({ type: 'int', nullable: true, fieldName: 'default_polling_interval' })
    defaultPollingInterval?: number;

    @Property({ type: 'jsonb', nullable: true, fieldName: 'data_stream_templates' })
    dataStreamTemplates?: Record<string, any>[];

    @Property({ default: true, fieldName: 'is_active' })
    isActive: boolean = true;

    constructor(params: {
        name: string;
        assetType: AssetType;
        dataSourceType: DataSourceType;
        description?: string;
        defaultConnectionConfig?: Record<string, any>;
        defaultDataMapping?: Record<string, any>;
        defaultPollingInterval?: number;
        dataStreamTemplates?: Record<string, any>[];
    }) {
        super();
        this.name = params.name;
        this.assetType = params.assetType;
        this.dataSourceType = params.dataSourceType;
        this.description = params.description;
        this.defaultConnectionConfig = params.defaultConnectionConfig;
        this.defaultDataMapping = params.defaultDataMapping;
        this.defaultPollingInterval = params.defaultPollingInterval;
        this.dataStreamTemplates = params.dataStreamTemplates;
    }
}
