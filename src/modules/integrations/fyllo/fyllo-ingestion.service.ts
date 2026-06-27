import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { EntityManager } from '@mikro-orm/postgresql';
import { firstValueFrom } from 'rxjs';
import { DataStreamService } from '../../sensor/services/data-stream.service';
import { Integration } from '../entities/integration.entity';
import { IntegrationRun, RunStatus } from '../entities/integration-run.entity';
import { Asset } from '../../sensor/entities/asset.entity';
import { AssetAssignment } from '../../sensor/entities/asset-assignment.entity';
import { DataStream } from '../../sensor/entities/data-stream.entity';
import { Observation } from '../../sensor/entities/observation.entity';


const FIELD_MAP: ReadonlyArray<{
    key: string;
    stream: string;
    unit: string;
    dataType: 'numeric' | 'text';
}> = [
        { key: 'airTemp', stream: 'Fyllo Air Temperature', unit: '°C', dataType: 'numeric' },
        { key: 'airHumidity', stream: 'Fyllo Air Humidity', unit: '%', dataType: 'numeric' },
        { key: 'soilTemp', stream: 'Fyllo Soil Temperature', unit: '°C', dataType: 'numeric' },
        { key: 'moisture1', stream: 'Fyllo Soil Moisture 1', unit: 'kPa', dataType: 'numeric' },
        { key: 'moisture2', stream: 'Fyllo Soil Moisture 2', unit: 'kPa', dataType: 'numeric' },
        { key: 'airPressure', stream: 'Fyllo Air Pressure', unit: 'kPa', dataType: 'numeric' },
        { key: 'baroPressure', stream: 'Fyllo Baro Pressure', unit: 'hPa', dataType: 'numeric' },
        { key: 'lightIntensity', stream: 'Fyllo Light Intensity', unit: 'lux', dataType: 'numeric' },
        { key: 'leafWetness', stream: 'Fyllo Leaf Wetness', unit: '', dataType: 'numeric' },
        { key: 'windSpeed', stream: 'Fyllo Wind Speed', unit: 'kmph', dataType: 'numeric' },
        { key: 'windDirection', stream: 'Fyllo Wind Direction', unit: '', dataType: 'text' },
        { key: 'rainFall', stream: 'Fyllo Rainfall', unit: 'mm', dataType: 'numeric' },
        { key: 'rainCount', stream: 'Fyllo Rain Count', unit: 'mm', dataType: 'numeric' },
    ];

@Injectable()
export class FylloIngestionService {
    private readonly logger = new Logger(FylloIngestionService.name);


    private accessToken: string | null = null;
    private tokenExpiresAt: number = 0;

    private readonly baseUrl: string;
    private readonly userId: string;
    private readonly password: string;

    constructor(
        private readonly httpService: HttpService,
        private readonly configService: ConfigService,
        private readonly em: EntityManager,
        private readonly dataStreamService: DataStreamService,
    ) {
        this.baseUrl = this.configService.get<string>('FYLLO_BASE_URL', '');
        this.userId = this.configService.get<string>('FYLLO_USER_ID', '');
        this.password = this.configService.get<string>('FYLLO_PASSWORD', '');
    }

    private get isConfigured(): boolean {
        return !!(this.baseUrl && this.userId && this.password);
    }




    private async authenticate(): Promise<string> {
        if (this.accessToken && Date.now() < this.tokenExpiresAt) {
            return this.accessToken;
        }

        this.logger.log('Authenticating with Fyllo...');
        const resp = await firstValueFrom(
            this.httpService.post(
                `${this.baseUrl}/farm-users/login`,
                { farmUserId: this.userId, otp: this.password },
            ),
        );

        const token = resp.data?.data?.accessToken
            ?? resp.data?.data?.access_token
            ?? resp.data?.accessToken
            ?? resp.data?.access_token;
        if (!token) {
            throw new Error(`Fyllo login failed: ${JSON.stringify(resp.data)}`);
        }

        this.accessToken = token;

        this.tokenExpiresAt = Date.now() + 55 * 60 * 1000;
        this.logger.log('Fyllo authentication successful');
        return token;
    }



    @Cron('*/30 * * * *', { name: 'fyllo-sensor-ingestion', timeZone: 'UTC' })
    async handleCron(): Promise<void> {
        if (!this.isConfigured) {
            this.logger.debug('Fyllo ingestion skipped — env vars not configured');
            return;
        }

        this.logger.log('Fyllo ingestion cron triggered');
        try {
            await this.syncAll();
        } catch (error) {
            this.logger.error(`Fyllo ingestion failed: ${error.message}`, error.stack);
        }
    }


    async syncAll(): Promise<void> {

        const fork = this.em.fork();

        try {
            const token = await this.authenticate();


            const integration = await this.getOrCreateIntegration(fork);


            const assets = await fork.find(Asset, {
                externalId: { $ne: null },
                assetType: { name: { $like: 'Fyllo%' } },
            }, { populate: ['assetType'] });

            if (assets.length === 0) {
                this.logger.warn('No Fyllo assets found — run the seed SQL first');
                return;
            }

            this.logger.log(`Found ${assets.length} Fyllo assets to sync`);

            for (const asset of assets) {
                try {
                    await this.syncPlot(fork, integration, asset, token);
                } catch (error) {
                    this.logger.error(
                        `Failed to sync plot ${asset.externalId}: ${error.message}`,
                        error.stack,
                    );
                }

                fork.clear();
            }


            const integrationRef = await fork.findOne(Integration, { slug: 'fyllo' });
            if (integrationRef) {
                integrationRef.lastSyncedAt = new Date();
                await fork.flush();
            }
        } finally {
            fork.clear();
        }
    }



    private async syncPlot(
        fork: EntityManager,
        integration: Integration,
        asset: Asset,
        token: string,
    ): Promise<void> {
        const plotId = asset.externalId!;


        const lastRun = await fork.findOne(
            IntegrationRun,
            { integration, entityRef: plotId, status: RunStatus.SUCCESS },
            { orderBy: { fetchTo: 'DESC' } },
        );

        const now = new Date();
        const fetchFrom = lastRun?.fetchTo ?? new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);


        const run = new IntegrationRun({
            integration,
            entityRef: plotId,
            fetchFrom,
            fetchTo: now,
        });
        fork.persist(run);
        await fork.flush();

        try {

            const data = await this.fetchSensorData(token, plotId, fetchFrom, now);

            if (data.length === 0) {
                run.status = RunStatus.SUCCESS;
                run.recordsFetched = 0;
                run.recordsSaved = 0;
                run.finishedAt = new Date();
                await fork.flush();
                this.logger.log(`Plot ${plotId}: no new data`);
                return;
            }


            const streamMap = await this.resolveStreams(asset);


            const assignment = await this.resolveAssignment(fork, asset);


            const observations: Observation[] = [];
            for (const item of data) {
                const timestamp = item.timestamp;
                if (!timestamp) continue;

                const observedAt = new Date(timestamp);

                for (const field of FIELD_MAP) {
                    const value = item[field.key];
                    if (value == null) continue;

                    const stream = streamMap.get(field.stream);
                    if (!stream) continue;

                    const obs = new Observation({
                        dataStream: stream,
                        observedAt,
                        valueNumeric: field.dataType === 'numeric' ? Number(value) : undefined,
                        valueText: field.dataType === 'text' ? String(value) : undefined,
                    });

                    const hasNum = obs.valueNumeric != null;
                    const hasTxt = obs.valueText != null && obs.valueText !== '';
                    if ((hasNum && hasTxt) || (!hasNum && !hasTxt)) continue;

                    obs.entityType = assignment?.entityType;
                    obs.entityId = assignment?.entityId;
                    obs.entityName = assignment?.entityName;
                    obs.qualityFlag = 0;

                    observations.push(obs);
                }
            }


            if (observations.length > 0) {
                await fork.persistAndFlush(observations);
            }

            run.status = RunStatus.SUCCESS;
            run.recordsFetched = data.length;
            run.recordsSaved = observations.length;
            run.finishedAt = new Date();
            await fork.flush();

            this.logger.log(`Plot ${plotId}: fetched ${data.length} readings, saved ${observations.length} observations`);
        } catch (error) {
            run.status = RunStatus.FAILED;
            run.error = error.message;
            run.finishedAt = new Date();
            await fork.flush();
            throw error;
        }
    }



    private async fetchSensorData(
        token: string,
        plotId: string,
        startTime: Date,
        endTime: Date,
    ): Promise<any[]> {
        const resp = await firstValueFrom(
            this.httpService.get(`${this.baseUrl}/sensor-data`, {
                headers: { Authorization: `Bearer ${token}` },
                params: {
                    plotId,
                    startTime: startTime.toISOString(),
                    endTime: endTime.toISOString(),
                    dataType: 'live',
                },
            }),
        );

        return resp.data?.data ?? [];
    }



    private async getOrCreateIntegration(fork: EntityManager): Promise<Integration> {
        let integration = await fork.findOne(Integration, { slug: 'fyllo' });
        if (!integration) {
            integration = new Integration({
                name: 'Fyllo',
                slug: 'fyllo',
                baseUrl: this.baseUrl,
            });
            fork.persist(integration);
            await fork.flush();
        }
        return integration;
    }


    private async resolveStreams(asset: Asset): Promise<Map<string, DataStream>> {
        const map = new Map<string, DataStream>();
        for (const field of FIELD_MAP) {
            const stream = await this.dataStreamService.findOrCreate(
                asset.id,
                field.stream,
                field.unit,
                field.dataType,
            );
            map.set(field.stream, stream);
        }
        return map;
    }


    private async resolveAssignment(fork: EntityManager, asset: Asset): Promise<{ entityType: string; entityId: string; entityName?: string } | null> {
        const assignment = await fork.findOne(
            AssetAssignment,
            { asset, assignedTo: null },
            { orderBy: { assignedFrom: 'DESC' } },
        );
        if (!assignment) {
            this.logger.warn(`No active assignment found for asset ${asset.id} (${asset.name})`);
            return null;
        }
        return {
            entityType: assignment.entityType,
            entityId: assignment.entityId,
            entityName: assignment.entityName,
        };
    }
}

