import { Entity, Property, Enum, OneToMany, Collection } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { IntegrationRepository } from '../repositories/integration.repository';
import { IntegrationRun } from './integration-run.entity';

export enum IntegrationProtocol {
    HTTP = 'HTTP',
    MQTT = 'MQTT',
}

export enum IntegrationAuthType {
    BEARER = 'BEARER',
    API_KEY = 'API_KEY',
    BASIC = 'BASIC',
    NONE = 'NONE',
}

@Entity({
    tableName: 'integrations',
    repository: () => IntegrationRepository,
})
export class Integration extends BaseEntity {
    @Property({ length: 100 })
    name!: string;

    @Property({ length: 50, unique: true })
    slug!: string;

    @Enum(() => IntegrationProtocol)
    @Property({ default: IntegrationProtocol.HTTP })
    protocol: IntegrationProtocol = IntegrationProtocol.HTTP;

    @Enum(() => IntegrationAuthType)
    @Property({ default: IntegrationAuthType.BEARER, fieldName: 'auth_type' })
    authType: IntegrationAuthType = IntegrationAuthType.BEARER;

    @Property({ length: 255, nullable: true, fieldName: 'base_url' })
    baseUrl?: string;

    @Property({ type: 'jsonb', nullable: true })
    config?: Record<string, any>;

    @Property({ default: true, fieldName: 'is_active' })
    isActive: boolean = true;

    @Property({ type: 'timestamptz', nullable: true, fieldName: 'last_synced_at' })
    lastSyncedAt?: Date;

    @OneToMany(() => IntegrationRun, (run) => run.integration)
    runs = new Collection<IntegrationRun>(this);

    constructor(params: { name: string; slug: string; protocol?: IntegrationProtocol; authType?: IntegrationAuthType; baseUrl?: string }) {
        super();
        this.name = params.name;
        this.slug = params.slug;
        if (params.protocol) this.protocol = params.protocol;
        if (params.authType) this.authType = params.authType;
        this.baseUrl = params.baseUrl;
    }
}
