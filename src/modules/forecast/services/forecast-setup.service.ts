import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import { AssetType } from '../../sensor/entities/asset-type.entity';
import { Asset } from '../../sensor/entities/asset.entity';
import {
  DataStream,
  DataStreamType,
} from '../../sensor/entities/data-stream.entity';
import { AssetTypeRepository } from '../../sensor/repositories/asset-type.repository';
import { AssetRepository } from '../../sensor/repositories/asset.repository';
import { DataStreamRepository } from '../../sensor/repositories/data-stream.repository';

interface DataStreamDefinition {
  name: string;
  unit?: string;
  dataType: DataStreamType;
}

@Injectable()
export class ForecastSetupService {
  private readonly logger = new Logger(ForecastSetupService.name);

  private readonly WEATHER_DATA_STREAMS: DataStreamDefinition[] = [
    // Numeric streams
    { name: 'Air Pressure at Sea Level', unit: 'hPa', dataType: 'numeric' },
    { name: 'Air Temperature', unit: 'C', dataType: 'numeric' },
    { name: 'Cloud Area Fraction', unit: '%', dataType: 'numeric' },
    { name: 'Relative Humidity', unit: '%', dataType: 'numeric' },
    { name: 'Wind From Direction', unit: 'degrees', dataType: 'numeric' },
    { name: 'Wind Speed', unit: 'm/s', dataType: 'numeric' },
    { name: 'Precipitation Amount 1h', unit: 'mm', dataType: 'numeric' },
    { name: 'Precipitation Amount 6h', unit: 'mm', dataType: 'numeric' },
    // Text streams
    { name: 'Weather Symbol 1h', dataType: 'text' },
    { name: 'Weather Symbol 6h', dataType: 'text' },
    { name: 'Weather Symbol 12h', dataType: 'text' },
  ];

  constructor(
    @InjectRepository(AssetType)
    private readonly assetTypeRepo: AssetTypeRepository,
    @InjectRepository(Asset)
    private readonly assetRepo: AssetRepository,
    @InjectRepository(DataStream)
    private readonly streamRepo: DataStreamRepository,
    private readonly em: EntityManager,
  ) {}

  /**
   * Initialize forecast setup (one-time setup)
   * Creates asset type, asset, and all required data streams for weather forecasts
   */
  async initialize(): Promise<void> {
    this.logger.log('Starting forecast setup...');

    // Step 1: Create or get AssetType "API"
    let apiAssetType = await this.assetTypeRepo.findOne({ name: 'API' });
    if (!apiAssetType) {
      this.logger.log('Creating AssetType "API"...');
      apiAssetType = new AssetType('API');
      apiAssetType.isDynamic = false;
      apiAssetType.description = 'API-based data source';
      await this.em.persistAndFlush(apiAssetType);
      this.logger.log('✓ AssetType "API" created');
    } else {
      this.logger.log('✓ AssetType "API" already exists');
    }

    // Step 2: Create or get Asset "Weather API"
    let weatherAsset = await this.assetRepo.findOne({ name: 'Weather API' });
    if (!weatherAsset) {
      this.logger.log('Creating Asset "Weather API"...');
      weatherAsset = new Asset({
        assetType: apiAssetType,
        name: 'Weather API',
        externalId: 'weather-api-yr-no',
      });
      await this.em.persistAndFlush(weatherAsset);
      this.logger.log('✓ Asset "Weather API" created');
    } else {
      this.logger.log('✓ Asset "Weather API" already exists');
    }

    // Step 3: Create data streams
    this.logger.log('Creating data streams...');
    let createdCount = 0;
    let existingCount = 0;

    for (const streamDef of this.WEATHER_DATA_STREAMS) {
      const existing = await this.streamRepo.findOne({
        asset: weatherAsset,
        name: streamDef.name,
      });

      if (!existing) {
        const stream = new DataStream({
          asset: weatherAsset,
          name: streamDef.name,
          unit: streamDef.unit,
          dataType: streamDef.dataType,
          isForecast: true, // Mark as forecast stream
        });
        await this.em.persist(stream);
        createdCount++;
        this.logger.log(`  ✓ Created stream: ${streamDef.name}`);
      } else {
        existingCount++;
        this.logger.log(`  - Stream already exists: ${streamDef.name}`);
      }
    }

    if (createdCount > 0) {
      await this.em.flush();
    }

    this.logger.log(
      `✓ Setup complete! Created ${createdCount} streams, ${existingCount} already existed`,
    );
  }

  /**
   * Get the Weather API asset
   */
  async getWeatherAsset(): Promise<Asset | null> {
    return this.assetRepo.findOne(
      { name: 'Weather API' },
      { populate: ['dataStreams'] },
    );
  }
}
