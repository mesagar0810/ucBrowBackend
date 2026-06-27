import { Entity, Property, ManyToOne, Index } from '@mikro-orm/core';
import { BaseEntity } from '../../../common/database/base.entity';
import { IntegrationRunRepository } from '../repositories/integration-run.repository';
import { Integration } from './integration.entity';

export enum RunStatus {
    SUCCESS = 'SUCCESS',
    FAILED = 'FAILED',
    RUNNING = 'RUNNING',
}

@Entity({
    tableName: 'integration_runs',
    repository: () => IntegrationRunRepository,
})
export class IntegrationRun extends BaseEntity {
    @ManyToOne(() => Integration, { fieldName: 'integration_id' })
    @Index()
    integration!: Integration;

    @Property({ length: 100, nullable: true, fieldName: 'entity_ref' })
    entityRef?: string; // e.g. Fyllo plotId "b5" — identifies what was synced

    @Property({ type: 'timestamptz', fieldName: 'fetch_from' })
    fetchFrom!: Date;

    @Property({ type: 'timestamptz', fieldName: 'fetch_to' })
    fetchTo!: Date;

    @Property({ length: 20, default: RunStatus.RUNNING })
    status: RunStatus = RunStatus.RUNNING;

    @Property({ default: 0, fieldName: 'records_fetched' })
    recordsFetched: number = 0;

    @Property({ default: 0, fieldName: 'records_saved' })
    recordsSaved: number = 0;

    @Property({ type: 'text', nullable: true })
    error?: string;

    @Property({ type: 'timestamptz', nullable: true, fieldName: 'finished_at' })
    finishedAt?: Date;

    constructor(params: {
        integration: Integration;
        entityRef?: string;
        fetchFrom: Date;
        fetchTo: Date;
    }) {
        super();
        this.integration = params.integration;
        this.entityRef = params.entityRef;
        this.fetchFrom = params.fetchFrom;
        this.fetchTo = params.fetchTo;
    }
}
