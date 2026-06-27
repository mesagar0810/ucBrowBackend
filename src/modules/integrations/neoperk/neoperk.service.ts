import { BadRequestException, Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/core';
import { SoilData } from './entities/soil-data.entity';
import {
  Integration,
  IntegrationAuthType,
} from '../entities/integration.entity';

@Injectable()
export class NeoperkService {
  constructor(private readonly em: EntityManager) {}

  async ingest(payload: unknown): Promise<SoilData> {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new BadRequestException('A JSON object payload is required');
    }

    const soilData = new SoilData();
    soilData.payload = payload as Record<string, unknown>;
    this.em.persist(soilData);

    // Keep the integrations registry in sync (parity with fyllo). The raw row
    // in soil_data is the audit trail; here we just register/refresh the
    // neoperk entry and stamp its last sync time. No per-request run logging.
    const integration = await this.getOrCreateIntegration();
    integration.lastSyncedAt = new Date();

    await this.em.flush();

    return soilData;
  }

  private async getOrCreateIntegration(): Promise<Integration> {
    let integration = await this.em.findOne(Integration, { slug: 'neoperk' });
    if (!integration) {
      integration = new Integration({
        name: 'Neoperk',
        slug: 'neoperk',
        authType: IntegrationAuthType.BASIC,
      });
      this.em.persist(integration);
    }
    return integration;
  }
}
