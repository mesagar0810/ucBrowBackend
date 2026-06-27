import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import { HttpService } from '@nestjs/axios';
import { ForecastRun } from '../entities/forecast-run.entity';
import { ForecastValue } from '../entities/forecast-value.entity';
import { ForecastRunRepository } from '../repositories/forecast-run.repository';
import { ForecastValueRepository } from '../repositories/forecast-value.repository';
import { AssetRepository } from '../repositories/asset.repository';
import { DataStreamRepository } from '../repositories/data-stream.repository';
import { CreateForecastRunDto } from '../dto/create-forecast-run.dto';
import {
  CreateForecastValueBatchDto,
  CreateForecastValueDto,
} from '../dto/create-forecast-value.dto';
import {
  GetForecastValuesV2QueryDto,
  ForecastV2ResponseDto,
} from '../dto/forecast-v2.dto';
import { toSnakeCase } from '../utils/string.utils';
import {
  fetchYrNoForecast,
  normalizeCoordinates,
  mapYrNoStreamValue,
  calculateCacheTTL,
  YrNoApiResponse,
} from '../utils/yr-no.utils';
import { redisConnection } from '../../../config/redis.config';
import * as crypto from 'crypto';

@Injectable()
export class ForecastService {
  private readonly logger = new Logger(ForecastService.name);

  constructor(
    @InjectRepository(ForecastRun)
    private readonly runRepo: ForecastRunRepository,
    @InjectRepository(ForecastValue)
    private readonly valueRepo: ForecastValueRepository,
    @InjectRepository('Asset')
    private readonly assetRepo: AssetRepository,
    @InjectRepository('DataStream')
    private readonly streamRepo: DataStreamRepository,
    private readonly em: EntityManager,
    private readonly httpService: HttpService,
  ) { }

  async createRun(dto: CreateForecastRunDto): Promise<ForecastRun> {
    const asset = await this.assetRepo.findOne({ id: dto.assetId });
    if (!asset) throw new NotFoundException('Asset not found');
    const run = new ForecastRun({
      asset,
      issuedAt: new Date(dto.issuedAt),
      horizonHours: dto.horizonHours,
      modelName: dto.modelName,
    });
    await this.em.persistAndFlush(run);
    return run;
  }

  private validateValue(dto: CreateForecastValueDto) {
    const hasNum = dto.valueNumeric != null && dto.valueNumeric !== '';
    const hasTxt = dto.valueText != null && dto.valueText !== '';
    if ((hasNum && hasTxt) || (!hasNum && !hasTxt)) {
      throw new BadRequestException(
        'Provide exactly one of valueNumeric or valueText',
      );
    }
  }

  async addValue(dto: CreateForecastValueDto): Promise<ForecastValue> {
    const run = await this.runRepo.findOne(
      { id: dto.forecastRunId },
      { populate: ['asset'] },
    );
    if (!run) throw new NotFoundException('Forecast run not found');
    const stream = await this.streamRepo.findOne({ id: dto.dataStreamId });
    if (!stream) throw new NotFoundException('Data stream not found');
    this.validateValue(dto);
    const fv = new ForecastValue({
      forecastRun: run,
      dataStream: stream,
      validFrom: new Date(dto.validFrom),
      valueNumeric: dto.valueNumeric,
      valueText: dto.valueText,
    });
    fv.confidenceLow = dto.confidenceLow;
    fv.confidenceHigh = dto.confidenceHigh;
    fv.entityType = dto.entityType;
    fv.entityId = dto.entityId;
    fv.entityName = dto.entityName;
    await this.em.persistAndFlush(fv);
    return fv;
  }

  async addBatch(batch: CreateForecastValueBatchDto): Promise<number> {
    const run = await this.runRepo.findOne({ id: batch.forecastRunId });
    if (!run) throw new NotFoundException('Forecast run not found');
    const values: ForecastValue[] = [];
    for (const dto of batch.values) {
      const stream = await this.streamRepo.findOne({ id: dto.dataStreamId });
      if (!stream)
        throw new NotFoundException(
          `Data stream not found: ${dto.dataStreamId}`,
        );
      this.validateValue(dto);
      const fv = new ForecastValue({
        forecastRun: run,
        dataStream: stream,
        validFrom: new Date(dto.validFrom),
        valueNumeric: dto.valueNumeric,
        valueText: dto.valueText,
      });
      fv.confidenceLow = dto.confidenceLow;
      fv.confidenceHigh = dto.confidenceHigh;
      fv.entityType = dto.entityType;
      fv.entityId = dto.entityId;
      fv.entityName = dto.entityName;
      values.push(fv);
    }
    await this.em.persistAndFlush(values);
    return values.length;
  }

  async listValuesByStream(
    streamId: string,
    params: { from?: string; to?: string; limit?: number } = {},
  ): Promise<ForecastValue[]> {
    const where: any = { dataStream: { id: streamId } };
    if (params.from || params.to) {
      where.validFrom = {} as any;
      if (params.from) where.validFrom.$gte = new Date(params.from);
      if (params.to) where.validFrom.$lte = new Date(params.to);
    }
    const limit = params.limit ?? 500;
    return this.valueRepo.find(where, {
      orderBy: { validFrom: 'DESC' },
      limit,
    });
  }

  async listValuesByStreamAndEntity(
    streamId: string,
    entityType: string,
    entityId: string,
    params: {
      fromValidFrom?: string;
      toValidFrom?: string;
      fromCreatedAt?: string;
      toCreatedAt?: string;
      date?: string;
      limit?: number;
    } = {},
  ): Promise<ForecastValue[]> {
    const where: any = { dataStream: { id: streamId }, entityType, entityId };

    if (params.date) {
      const d = new Date(params.date + 'T00:00:00.000Z');
      const d2 = new Date(d);
      d2.setUTCDate(d.getUTCDate() + 1);
      where.validFrom = { $gte: d, $lt: d2 };
    } else {
      if (params.fromValidFrom || params.toValidFrom) {
        where.validFrom = {} as any;
        if (params.fromValidFrom)
          where.validFrom.$gte = new Date(params.fromValidFrom);
        if (params.toValidFrom)
          where.validFrom.$lte = new Date(params.toValidFrom);
      }
    }

    if (params.fromCreatedAt || params.toCreatedAt) {
      where.createdAt = {} as any;
      if (params.fromCreatedAt)
        where.createdAt.$gte = new Date(params.fromCreatedAt);
      if (params.toCreatedAt)
        where.createdAt.$lte = new Date(params.toCreatedAt);
    }

    const limit = params.limit ?? 1000;
    return this.valueRepo.find(where, {
      orderBy: [{ validFrom: 'DESC' }, { createdAt: 'DESC' }],
      limit,
    });
  }

  /**
   * Get unique stream names for a given entity (entityType + entityId) from forecast values
   * Returns stream information with snake_case key, original name, unit, and dataType
   */
  async getStreamNamesByEntity(
    entityType: string,
    entityId: string,
  ): Promise<
    Array<{ key: string; name: string; unit: string | null; dataType: string }>
  > {
    // Use raw SQL for efficient distinct query
    const result = await this.em
      .getConnection()
      .execute<{ name: string; unit: string | null; data_type: string }[]>(
        `
        SELECT DISTINCT ds.name, ds.unit, ds.data_type
        FROM forecast_values fv
        INNER JOIN data_streams ds ON fv.data_stream_id = ds.id
        WHERE fv.entity_type = ? 
          AND fv.entity_id = ?
          AND (fv.deleted_at IS NULL OR fv.deleted_at IS NOT NULL)
          AND (ds.deleted_at IS NULL OR ds.deleted_at IS NOT NULL)
        ORDER BY ds.name ASC
      `,
        [entityType, entityId],
      );

    // Return objects with snake_case key, original name, unit, and dataType
    return result.map((row) => ({
      key: toSnakeCase(row.name),
      name: row.name,
      unit: row.unit,
      dataType: row.data_type,
    }));
  }

  /**
   * Get forecast values for a given entity, data stream, and date range
   * Uses the latest forecast run unless forecastedAt is provided (then uses closest run to that time)
   * Returns array of { forecastedFor: timestamp, value: number|string|null }
   * Supports arrays for streamName and entityId - returns grouped results
   */
  async getForecastValues(
    streamName: string | string[], // snake_case stream name(s) (e.g., "air_pressure_at_sea_level")
    entityType: string,
    entityId: string | string[],
    forecastFrom?: string, // Optional: defaults to now
    forecastTo?: string, // Optional: defaults to 7 days from now
    forecastedAt?: string, // Optional: if provided, use closest forecast run to that time
  ): Promise<
    | Array<{ forecastedFor: Date; value: number | string | null }>
    | Array<{
      streamName: string;
      entityId: string;
      values: Array<{ forecastedFor: Date; value: number | string | null }>;
    }>
  > {
    // Handle arrays - return grouped results
    const streamNames = Array.isArray(streamName) ? streamName : [streamName];
    const entityIds = Array.isArray(entityId) ? entityId : [entityId];
    const isMultiple = streamNames.length > 1 || entityIds.length > 1;

    if (isMultiple) {
      // Multiple combinations - return grouped results
      const results: Array<{
        streamName: string;
        entityId: string;
        values: Array<{ forecastedFor: Date; value: number | string | null }>;
      }> = [];

      for (const sn of streamNames) {
        for (const eid of entityIds) {
          try {
            const values = await this.getForecastValuesSingle(
              sn,
              entityType,
              eid,
              forecastFrom,
              forecastTo,
              forecastedAt,
            );
            results.push({
              streamName: sn,
              entityId: eid,
              values,
            });
          } catch (error) {
            // Skip if not found, but continue with other combinations
            if (error instanceof NotFoundException) {
              continue;
            }
            throw error;
          }
        }
      }

      return results;
    }

    // Single combination - return flat array (backward compatible)
    return this.getForecastValuesSingle(
      streamNames[0],
      entityType,
      entityIds[0],
      forecastFrom,
      forecastTo,
      forecastedAt,
    );
  }

  /**
   * Internal method to get forecast values for a single streamName and entityId
   * This version queries for stream info (used when called individually)
   */
  private async getForecastValuesSingle(
    streamName: string,
    entityType: string,
    entityId: string,
    forecastFrom?: string,
    forecastTo?: string,
    forecastedAt?: string,
  ): Promise<Array<{ forecastedFor: Date; value: number | string | null }>> {
    // Find data stream by matching snake_case name
    // Query forecast streams that have data for this entity
    const streamResult = await this.em
      .getConnection()
      .execute<{ id: string; name: string; asset_id: string }[]>(
        `
        SELECT DISTINCT ds.id, ds.name, ds.asset_id
        FROM forecast_values fv
        INNER JOIN data_streams ds ON fv.data_stream_id = ds.id
        WHERE fv.entity_type = ?
          AND fv.entity_id = ?
          AND fv.deleted_at IS NULL
          AND ds.deleted_at IS NULL
      `,
        [entityType, entityId],
      );

    // Find the stream whose snake_case name matches the provided streamName
    const matchingStream = streamResult.find(
      (row) => toSnakeCase(row.name) === streamName.toLowerCase(),
    );

    if (!matchingStream) {
      throw new NotFoundException(
        `Data stream not found with name: ${streamName}`,
      );
    }

    return this.getForecastValuesSingleWithStreamInfo(
      streamName,
      entityType,
      entityId,
      matchingStream.id,
      matchingStream.asset_id,
      forecastFrom,
      forecastTo,
      forecastedAt,
    );
  }

  /**
   * Internal method to get forecast values using pre-resolved stream info
   * This avoids repeated stream lookups when called from getForecastValuesV2
   */
  private async getForecastValuesSingleWithStreamInfo(
    streamName: string,
    entityType: string,
    entityId: string,
    dataStreamId: string,
    assetId: string,
    forecastFrom?: string,
    forecastTo?: string,
    forecastedAt?: string,
  ): Promise<Array<{ forecastedFor: Date; value: number | string | null }>> {

    // Set default date range if not provided: now to 7 days from now
    const now = new Date();
    const defaultFrom =
      forecastFrom != null && forecastFrom !== ''
        ? forecastFrom
        : now.toISOString();
    const defaultTo =
      forecastTo != null && forecastTo !== ''
        ? forecastTo
        : new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();

    // Parse date range
    const fromDate = new Date(defaultFrom);
    const toDate = new Date(defaultTo);

    if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
      throw new BadRequestException(
        'Invalid date format for forecastFrom or forecastTo',
      );
    }

    if (fromDate > toDate) {
      throw new BadRequestException('forecastFrom must be before forecastTo');
    }

    // Convert to ISO strings for SQL parameters
    const fromDateISO = fromDate.toISOString();
    const toDateISO = toDate.toISOString();

    if (forecastedAt) {
      // Find closest forecast run to the provided forecastedAt time using SQL (much faster)
      const targetTime = new Date(forecastedAt);
      if (isNaN(targetTime.getTime())) {
        throw new BadRequestException('Invalid date format for forecastedAt');
      }

      // Use SQL to find the closest run by issued_at (faster than loading all runs)
      const runResult = await this.em.getConnection().execute<{ id: string }[]>(
        `
          SELECT id
          FROM forecast_runs
          WHERE asset_id = ?
            AND deleted_at IS NULL
          ORDER BY ABS(EXTRACT(EPOCH FROM (issued_at - ?::timestamptz))) ASC
          LIMIT 1
        `,
        [assetId, targetTime.toISOString()],
      );

      if (runResult.length === 0) {
        throw new NotFoundException(
          'No forecast runs found for this data stream',
        );
      }

      const targetRunId = runResult[0].id;

      // Query forecast values for the selected run, entity, and date range
      const result = await this.em.getConnection().execute<
        {
          valid_from: Date;
          value_numeric: string | null;
          value_text: string | null;
        }[]
      >(
        `
          SELECT fv.valid_from, fv.value_numeric, fv.value_text
          FROM forecast_values fv
          WHERE fv.forecast_run_id = ?
            AND fv.data_stream_id = ?
            AND fv.entity_type = ?
            AND fv.entity_id = ?
            AND fv.valid_from >= ?::timestamptz
            AND fv.valid_from <= ?::timestamptz
            AND fv.deleted_at IS NULL
          ORDER BY fv.valid_from ASC
        `,
        [
          targetRunId,
          dataStreamId,
          entityType,
          entityId,
          fromDateISO,
          toDateISO,
        ],
      );

      // Transform to response format
      // Convert valid_from from string to Date (PostgreSQL returns dates as strings in raw queries)
      return result.map((row) => ({
        forecastedFor: new Date(row.valid_from),
        value:
          row.value_numeric !== null
            ? parseFloat(row.value_numeric)
            : row.value_text,
      }));
    } else {
      // Composite Forecast: Get best available data for the range
      // Use DISTINCT ON to get only the latest value per valid_from in SQL (much faster than in-memory filtering)
      const result = await this.em.getConnection().execute<
        {
          valid_from: Date;
          value_numeric: string | null;
          value_text: string | null;
        }[]
      >(
        `
          SELECT DISTINCT ON (fv.valid_from)
            fv.valid_from,
            fv.value_numeric,
            fv.value_text
          FROM forecast_values fv
          INNER JOIN forecast_runs fr ON fv.forecast_run_id = fr.id
          WHERE fv.data_stream_id = ?
            AND fv.entity_type = ?
            AND fv.entity_id = ?
            AND fv.valid_from >= ?::timestamptz
            AND fv.valid_from <= ?::timestamptz
            AND fv.deleted_at IS NULL
            AND fr.deleted_at IS NULL
          ORDER BY fv.valid_from ASC, fr.issued_at DESC
        `,
        [dataStreamId, entityType, entityId, fromDateISO, toDateISO],
      );

      // Transform to response format
      return result.map((row) => ({
        forecastedFor: new Date(row.valid_from),
        value:
          row.value_numeric !== null
            ? parseFloat(row.value_numeric)
            : row.value_text,
      }));
    }
  }

  /**
   * Generate cache key for forecast values
   * Key format: forecast:v2:{hash}
   */

  /**
   * Generate cache key for location-based forecast values
   * Key format: forecast:v2:location:{hash}
   */
  private generateLocationCacheKey(params: {
    streamNames: string[];
    lat: number;
    lon: number;
    forecastFrom?: string;
    forecastTo?: string;
    forecastedAt?: string;
  }): string {
    const sortedStreams = [...params.streamNames].sort();
    const normalized = normalizeCoordinates(params.lat, params.lon);

    const keyData = {
      streams: sortedStreams,
      lat: normalized.lat,
      lon: normalized.lon,
      from: params.forecastFrom || null,
      to: params.forecastTo || null,
      forecastedAt: params.forecastedAt || null,
    };

    const hash = crypto
      .createHash('sha256')
      .update(JSON.stringify(keyData))
      .digest('hex')
      .substring(0, 16);

    return `forecast:v2:location:${hash}`;
  }

  /**
   * Fetch forecast data from yr.no API
   */
  private async fetchFromYrNo(
    lat: number,
    lon: number,
  ): Promise<YrNoApiResponse | null> {
    return fetchYrNoForecast(lat, lon, this.httpService, this.logger);
  }

  /**
   * Transform yr.no API response to V2 format
   */
  private transformYrNoToV2Format(
    yrData: YrNoApiResponse,
    streamNames: string[],
    lat: number,
    lon: number,
    forecastFrom?: string,
    forecastTo?: string,
  ): any[] {
    if (!yrData.data.properties?.timeseries) {
      return [];
    }

    const normalized = normalizeCoordinates(lat, lon);
    const results: any[] = [];

    // Parse date range for filtering
    const now = new Date();
    const fromDate = forecastFrom ? new Date(forecastFrom) : now;
    const toDate = forecastTo
      ? new Date(forecastTo)
      : new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    // Process each requested stream
    for (const streamName of streamNames) {
      const values: Array<{
        forecastedFor: Date;
        value: number | string | null;
      }> = [];

      // Extract values from yr.no timeseries
      for (const entry of yrData.data.properties.timeseries) {
        const forecastedFor = new Date(entry.time);

        // Filter by date range
        if (forecastedFor < fromDate || forecastedFor > toDate) {
          continue;
        }

        const value = mapYrNoStreamValue(entry, streamName);
        if (value !== null && value !== undefined) {
          values.push({
            forecastedFor,
            value,
          });
        }
      }

      // Determine data type and unit based on stream name
      let dataType = 'numeric';
      let unit: string | null = null;

      if (streamName.includes('temperature')) {
        unit = '°C';
      } else if (streamName.includes('humidity')) {
        unit = '%';
      } else if (streamName.includes('pressure')) {
        unit = 'hPa';
      } else if (streamName.includes('wind_speed')) {
        unit = 'm/s';
      } else if (streamName.includes('precipitation')) {
        unit = 'mm';
      } else if (streamName.includes('symbol')) {
        dataType = 'text';
      }

      results.push({
        streamName,
        streamKey: streamName,
        unit,
        dataType,
        entityType: null,
        entityId: null,
        latitude: normalized.lat,
        longitude: normalized.lon,
        values,
      });
    }

    return results;
  }

  private generateCacheKey(params: {
    streamNames: string[];
    entityType: string;
    entityIds: string[];
    forecastFrom?: string;
    forecastTo?: string;
    forecastedAt?: string;
  }): string {
    const sortedStreams = [...params.streamNames].sort();
    const sortedEntities = [...params.entityIds].sort();

    const keyData = {
      streams: sortedStreams,
      entityType: params.entityType,
      entities: sortedEntities,
      from: params.forecastFrom || null,
      to: params.forecastTo || null,
      forecastedAt: params.forecastedAt || null,
    };

    const hash = crypto
      .createHash('sha256')
      .update(JSON.stringify(keyData))
      .digest('hex')
      .substring(0, 16);

    return `forecast:v2:${hash}`;
  }

  /**
   * Get forecast values for multiple streams and entities (V2)
   * Supports both entity mode and location mode
   * - Entity mode: Requires entityType + entityIds
   * - Location mode: Requires latitude + longitude
   * Supports Redis caching with appropriate TTL for each mode
   */
  async getForecastValuesV2(
    dto: GetForecastValuesV2QueryDto,
  ): Promise<ForecastV2ResponseDto> {
    // Detect mode: entity vs location
    const isLocationMode = dto.latitude !== undefined && dto.longitude !== undefined;
    const isEntityMode = dto.entityType !== undefined && dto.entityIds !== undefined;

    // Validation: exactly one mode must be active
    if (isLocationMode && isEntityMode) {
      throw new BadRequestException(
        'Cannot use both entity mode (entityType/entityIds) and location mode (latitude/longitude) simultaneously',
      );
    }

    if (!isLocationMode && !isEntityMode) {
      throw new BadRequestException(
        'Must provide either entity parameters (entityType + entityIds) or location parameters (latitude + longitude)',
      );
    }

    // Handle location mode
    if (isLocationMode) {
      return this.getForecastValuesV2Location(dto);
    }

    // Handle entity mode (existing logic)
    return this.getForecastValuesV2Entity(dto);
  }

  /**
   * Find entity with matching coordinates (within 3 decimal precision)
   * Returns entity info if found, null otherwise
   */
  private async findEntityByCoordinates(
    lat: number,
    lon: number,
  ): Promise<{ entityType: string; entityId: string } | null> {
    try {
      // Query all entity types that might have coordinates
      // Farms use GeoJSON Point in 'location' field (PostGIS geometry)
      const result = await this.em
        .getConnection()
        .execute<{ entity_type: string; entity_id: string; lat: number; lon: number }[]>(
          `
          SELECT 
            'FARM' as entity_type,
            f.id as entity_id,
            ROUND(ST_Y(f.location::geometry)::numeric, 3) as lat,
            ROUND(ST_X(f.location::geometry)::numeric, 3) as lon
          FROM farms f
          WHERE f.location IS NOT NULL 
            AND f.deleted_at IS NULL
            AND ROUND(ST_Y(f.location::geometry)::numeric, 3) = ?
            AND ROUND(ST_X(f.location::geometry)::numeric, 3) = ?
          LIMIT 1
        `,
          [lat, lon],
        );

      if (result.length > 0) {
        this.logger.log(
          `Found matching entity: ${result[0].entity_type} ${result[0].entity_id} at (${result[0].lat}, ${result[0].lon})`,
        );
        return {
          entityType: result[0].entity_type,
          entityId: result[0].entity_id,
        };
      }

      return null;
    } catch (error) {
      this.logger.warn(`Error checking for matching coordinates: ${error.message}`);
      return null;
    }
  }

  /**
   * Get forecast values for location mode (lat/long)
   * Smart fallback: checks database for matching coordinates first, then yr.no
   */
  private async getForecastValuesV2Location(
    dto: GetForecastValuesV2QueryDto,
  ): Promise<ForecastV2ResponseDto> {
    const { latitude, longitude, streamNames, forecastFrom, forecastTo, forecastedAt } = dto;

    if (latitude === undefined || longitude === undefined) {
      throw new BadRequestException('Latitude and longitude are required for location mode');
    }

    const normalized = normalizeCoordinates(latitude, longitude);

    // SMART FALLBACK: Check if we have an entity with matching coordinates
    const matchingEntity = await this.findEntityByCoordinates(normalized.lat, normalized.lon);

    if (matchingEntity) {
      // Found matching entity - use database forecast instead
      this.logger.log(
        `Location query matched ${matchingEntity.entityType} ${matchingEntity.entityId} - using database forecast`,
      );

      // Delegate to entity mode with the matched entity
      return this.getForecastValuesV2Entity({
        ...dto,
        entityType: matchingEntity.entityType as 'FARM' | 'FIELD',
        entityIds: [matchingEntity.entityId],
        // Clear lat/long to avoid confusion
        latitude: undefined,
        longitude: undefined,
      });
    }

    // No matching entity found - proceed with yr.no
    this.logger.log(
      `No matching entity for (${normalized.lat}, ${normalized.lon}) - fetching from yr.no`,
    );

    // Generate cache key
    const cacheKey = this.generateLocationCacheKey({
      streamNames,
      lat: normalized.lat,
      lon: normalized.lon,
      forecastFrom,
      forecastTo,
      forecastedAt,
    });

    // Try to get from cache
    try {
      const cached = await redisConnection.get(cacheKey);
      if (cached) {
        const parsedData = JSON.parse(cached);
        return {
          ...parsedData,
          metadata: {
            ...parsedData.metadata,
            cached: true,
            cacheKey,
          },
        };
      }
    } catch (error) {
      this.logger.warn(
        'Redis cache error (continuing without cache):',
        error.message,
      );
    }

    // Fetch from yr.no
    const yrData = await this.fetchFromYrNo(normalized.lat, normalized.lon);
    if (!yrData) {
      throw new NotFoundException(
        `Failed to fetch forecast data from yr.no for coordinates (${normalized.lat}, ${normalized.lon})`,
      );
    }

    // Transform to V2 format
    const results = this.transformYrNoToV2Format(
      yrData,
      streamNames,
      normalized.lat,
      normalized.lon,
      forecastFrom,
      forecastTo,
    );

    const response: ForecastV2ResponseDto = {
      data: results,
      metadata: {
        totalStreams: streamNames.length,
        totalEntities: 1,
        totalCombinations: streamNames.length,
        cached: false,
        location: {
          latitude: normalized.lat,
          longitude: normalized.lon,
          normalized: true,
        },
        timeRange: {
          from: forecastFrom,
          to: forecastTo,
          forecastedAt,
        },
      },
    };

    // Cache the response using yr.no expiry
    try {
      const ttl = calculateCacheTTL(yrData.expiresAt, yrData.cacheMaxAge);
      await redisConnection.setex(cacheKey, ttl, JSON.stringify(response));
      this.logger.log(`Cached location forecast with TTL: ${ttl}s`);
    } catch (error) {
      this.logger.warn('Failed to cache location forecast:', error.message);
    }

    return response;
  }

  /**
   * Get forecast values for entity mode (existing logic)
   */
  private async getForecastValuesV2Entity(
    dto: GetForecastValuesV2QueryDto,
  ): Promise<ForecastV2ResponseDto> {
    const { entityType, entityIds, streamNames, forecastFrom, forecastTo, forecastedAt } = dto;

    if (!entityType || !entityIds) {
      throw new BadRequestException('entityType and entityIds are required for entity mode');
    }

    // Generate cache key
    const cacheKey = this.generateCacheKey({
      streamNames,
      entityType,
      entityIds,
      forecastFrom,
      forecastTo,
      forecastedAt,
    });

    // Try to get from cache
    try {
      const cached = await redisConnection.get(cacheKey);
      if (cached) {
        const parsedData = JSON.parse(cached);
        return {
          ...parsedData,
          metadata: {
            ...parsedData.metadata,
            cached: true,
            cacheKey,
          },
        };
      }
    } catch (error) {
      console.warn(
        'Redis cache error (continuing without cache):',
        error.message,
      );
    }

    // Prefetch all stream metadata once (instead of per stream)
    const allStreams = await this.streamRepo.find(
      {},
      { fields: ['name', 'unit', 'dataType'] },
    );
    const streamNameMap = new Map<string, { unit: string | null; dataType: string }>();
    allStreams.forEach((stream) => {
      const unit = stream.unit != null ? stream.unit : null;
      streamNameMap.set(toSnakeCase(stream.name), {
        unit,
        dataType: stream.dataType,
      });
    });

    // Prefetch stream mappings per entity (instead of per combination)
    const entityStreamMap = new Map<
      string,
      Map<string, { id: string; assetId: string }>
    >();
    for (const entityId of entityIds) {
      const streamResult = await this.em
        .getConnection()
        .execute<{ id: string; name: string; asset_id: string }[]>(
          `
          SELECT DISTINCT ds.id, ds.name, ds.asset_id
          FROM forecast_values fv
          INNER JOIN data_streams ds ON fv.data_stream_id = ds.id
          WHERE fv.entity_type = ?
            AND fv.entity_id = ?
            AND fv.deleted_at IS NULL
            AND ds.deleted_at IS NULL
        `,
          [entityType, entityId],
        );

      const streamMap = new Map<string, { id: string; assetId: string }>();
      streamResult.forEach((row) => {
        streamMap.set(toSnakeCase(row.name), {
          id: row.id,
          assetId: row.asset_id,
        });
      });
      entityStreamMap.set(entityId, streamMap);
    }

    // Fetch data for all combinations
    const results: any[] = [];
    const streamMetadataMap = new Map<
      string,
      { unit: string | null; dataType: string }
    >();

    for (const streamName of streamNames) {
      // Get stream metadata (only once per stream)
      if (!streamMetadataMap.has(streamName)) {
        const streamData = streamNameMap.get(streamName.toLowerCase());
        if (streamData) {
          streamMetadataMap.set(streamName, streamData);
        } else {
          streamMetadataMap.set(streamName, {
            unit: null,
            dataType: 'numeric',
          });
        }
      }

      for (const entityId of entityIds) {
        try {
          // Use pre-fetched stream info instead of querying again
          const streamInfo = entityStreamMap
            .get(entityId)
            ?.get(streamName.toLowerCase());

          if (!streamInfo) {
            throw new NotFoundException(
              `Data stream not found with name: ${streamName}`,
            );
          }

          const values = await this.getForecastValuesSingleWithStreamInfo(
            streamName,
            entityType,
            entityId,
            streamInfo.id,
            streamInfo.assetId,
            forecastFrom,
            forecastTo,
            forecastedAt,
          );

          const streamMeta = streamMetadataMap.get(streamName)!;

          results.push({
            streamName,
            streamKey: streamName,
            unit: streamMeta.unit,
            dataType: streamMeta.dataType,
            entityType,
            entityId,
            values,
          });
        } catch (error) {
          console.error(
            `Error fetching forecast for ${streamName} / ${entityId}:`,
            error.message,
          );
          results.push({
            streamName,
            streamKey: streamName,
            unit: null,
            dataType: 'numeric',
            entityType,
            entityId,
            values: [],
            error: error.message,
          });
        }
      }
    }

    const response: ForecastV2ResponseDto = {
      data: results,
      metadata: {
        totalStreams: streamNames.length,
        totalEntities: entityIds.length,
        totalCombinations: streamNames.length * entityIds.length,
        cached: false,
        timeRange: {
          from: forecastFrom,
          to: forecastTo,
          forecastedAt,
        },
      },
    };

    // Cache the response for 7 days (604800 seconds)
    try {
      const SEVEN_DAYS = 7 * 24 * 60 * 60;
      await redisConnection.setex(cacheKey, SEVEN_DAYS, JSON.stringify(response));
    } catch (error) {
      console.warn('Failed to cache forecast response:', error.message);
    }

    return response;
  }
}
