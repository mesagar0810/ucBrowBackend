import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import { Observation } from '../entities/observation.entity';
import { ObservationRepository } from '../repositories/observation.repository';
import { DataStreamRepository } from '../repositories/data-stream.repository';
import {
  CreateObservationDto,
  CreateObservationBatchDto,
} from '../dto/create-observation.dto';
import { CreateMqttObservationDto } from '../dto/create-mqtt-observation.dto';
import {
  GetAggregatedObservationsV2QueryDto,
  ObservationV2ResponseDto,
} from '../dto/observation-v2.dto';
import { AssetRepository } from '../repositories/asset.repository';
import { AssetAssignmentRepository } from '../repositories/asset-assignment.repository';
import { toSnakeCase, convertIntervalShorthand } from '../utils/string.utils';
import { redisConnection } from '../../../config/redis.config';
import * as crypto from 'crypto';

@Injectable()
export class ObservationService {
  // Mapping from MQTT field names to DataStream names
  private readonly fieldToStreamMap: Record<string, string> = {
    temperature01: 'Temperature 01',
    temperature02: 'Temperature 02',
    temperature03: 'Temperature 03',
    humidity: 'Humidity',
    pressure: 'Pressure',
    gas_resistance: 'Gas Resistance',
    moisture01: 'Moisture 01',
    moisture02: 'Moisture 02',
    moisture03: 'Moisture 03',
    lux: 'Lux',
    soil_temperature: 'Soil Temperature',
    soil_moisture: 'Soil Moisture',
    soil_ec: 'Soil EC',
    soil_ph: 'Soil pH',
    soil_tds: 'Soil TDS',
    rain: 'Rain',
    soil_salinity: 'Soil Salinity',
  };

  constructor(
    @InjectRepository(Observation)
    private readonly obsRepo: ObservationRepository,
    @InjectRepository('DataStream')
    private readonly streamRepo: DataStreamRepository,
    @InjectRepository('Asset')
    private readonly assetRepo: AssetRepository,
    @InjectRepository('AssetAssignment')
    private readonly assignmentRepo: AssetAssignmentRepository,
    private readonly em: EntityManager,
  ) { }

  private validateValue(dto: { valueNumeric?: number; valueText?: string }) {
    const hasNum = dto.valueNumeric != null;
    const hasTxt = dto.valueText != null && dto.valueText !== '';
    if ((hasNum && hasTxt) || (!hasNum && !hasTxt)) {
      throw new BadRequestException(
        'Provide exactly one of valueNumeric or valueText',
      );
    }
  }

  async create(dto: CreateObservationDto): Promise<Observation> {
    const stream = await this.streamRepo.findOne({ id: dto.dataStreamId });
    if (!stream) throw new NotFoundException('Data stream not found');
    this.validateValue(dto);
    const entity = new Observation({
      dataStream: stream,
      observedAt: new Date(dto.observedAt),
      valueNumeric: dto.valueNumeric,
      valueText: dto.valueText,
    });
    entity.location = dto.location as any;
    entity.entityType = dto.entityType;
    entity.entityId = dto.entityId;
    entity.entityName = dto.entityName;
    if (dto.qualityFlag != null) entity.qualityFlag = dto.qualityFlag;
    await this.em.persistAndFlush(entity);
    return entity;
  }

  async createBatch(batch: CreateObservationBatchDto): Promise<number> {
    const stream = await this.streamRepo.findOne({ id: batch.dataStreamId });
    if (!stream) throw new NotFoundException('Data stream not found');
    const entities: Observation[] = [];
    for (const dto of batch.observations) {
      this.validateValue(dto);
      const obs = new Observation({
        dataStream: stream,
        observedAt: new Date(dto.observedAt),
        valueNumeric: dto.valueNumeric,
        valueText: dto.valueText,
      });
      obs.location = dto.location as any;
      obs.entityType = dto.entityType;
      obs.entityId = dto.entityId;
      obs.entityName = dto.entityName;
      if (dto.qualityFlag != null) obs.qualityFlag = dto.qualityFlag;
      entities.push(obs);
    }
    await this.em.persistAndFlush(entities);
    return entities.length;
  }

  async list(
    streamId: string,
    params: {
      from?: string;
      to?: string;
      limit?: number;
      orderBy?: 'ASC' | 'DESC';
    } = {},
  ): Promise<Observation[]> {
    const where: any = { dataStream: { id: streamId } };
    if (params.from || params.to) {
      where.observedAt = {} as any;
      if (params.from) where.observedAt.$gte = new Date(params.from);
      if (params.to) where.observedAt.$lte = new Date(params.to);
    }
    const limit = params.limit ?? 15000;
    const orderDirection = params.orderBy || 'DESC';
    return this.obsRepo.find(where, {
      orderBy: { observedAt: orderDirection },
      limit,
    });
  }

  async listByStreamAndEntity(
    streamId: string,
    entityType: string,
    entityId: string,
    params: {
      fromObservedAt?: string;
      toObservedAt?: string;
      fromCreatedAt?: string;
      toCreatedAt?: string;
      date?: string;
      limit?: number;
      orderBy?: 'ASC' | 'DESC';
    } = {},
  ): Promise<Observation[]> {
    const where: any = { dataStream: { id: streamId }, entityType, entityId };

    // Particular date (UTC day range) - accepts both date-only (YYYY-MM-DD) and full timestamps (ISO 8601)
    if (params.date) {
      const dateStr = params.date;
      // Check if it's a date-only string (YYYY-MM-DD) or a full timestamp
      const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
      const d = isDateOnly
        ? new Date(dateStr + 'T00:00:00.000Z')
        : new Date(dateStr);
      const d2 = new Date(d);
      d2.setUTCDate(d.getUTCDate() + 1);
      where.observedAt = { $gte: d, $lt: d2 };
    } else {
      if (params.fromObservedAt || params.toObservedAt) {
        where.observedAt = {} as any;
        if (params.fromObservedAt)
          where.observedAt.$gte = new Date(params.fromObservedAt);
        if (params.toObservedAt)
          where.observedAt.$lte = new Date(params.toObservedAt);
      }
    }

    if (params.fromCreatedAt || params.toCreatedAt) {
      where.createdAt = {} as any;
      if (params.fromCreatedAt)
        where.createdAt.$gte = new Date(params.fromCreatedAt);
      if (params.toCreatedAt)
        where.createdAt.$lte = new Date(params.toCreatedAt);
    }

    const limit = params.limit ?? 15000;
    const orderDirection = params.orderBy || 'DESC';
    return this.obsRepo.find(where, {
      orderBy: [{ observedAt: orderDirection }, { createdAt: orderDirection }],
      limit,
    });
  }

  async listByStreamName(
    streamName: string,
    params: {
      from?: string;
      to?: string;
      date?: string;
      limit?: number;
      orderBy?: 'ASC' | 'DESC';
    } = {},
  ): Promise<Observation[]> {
    // First find all data streams with this name
    const streams = await this.streamRepo.find({ name: streamName });
    if (streams.length === 0) {
      return [];
    }

    const streamIds = streams.map((s) => s.id);
    const where: any = { dataStream: { id: { $in: streamIds } } };

    // Handle date range or single date - accepts both date-only (YYYY-MM-DD) and full timestamps (ISO 8601)
    if (params.date) {
      const dateStr = params.date;
      // Check if it's a date-only string (YYYY-MM-DD) or a full timestamp
      const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
      const d = isDateOnly
        ? new Date(dateStr + 'T00:00:00.000Z')
        : new Date(dateStr);
      const d2 = new Date(d);
      d2.setUTCDate(d.getUTCDate() + 1);
      where.observedAt = { $gte: d, $lt: d2 };
    } else {
      if (params.from || params.to) {
        where.observedAt = {} as any;
        if (params.from) where.observedAt.$gte = new Date(params.from);
        if (params.to) where.observedAt.$lte = new Date(params.to);
      }
    }

    const limit = params.limit ?? 15000;
    const orderDirection = params.orderBy || 'DESC';
    return this.obsRepo.find(where, {
      populate: ['dataStream', 'dataStream.asset'],
      orderBy: { observedAt: orderDirection },
      limit,
    });
  }

  async createFromMqtt(
    dto: CreateMqttObservationDto,
  ): Promise<{ created: number; skipped: number }> {
    const searchName = dto.device_id || dto.asset_name;

    if (!searchName) {
      throw new BadRequestException(
        'Either device_id or asset_name must be provided',
      );
    }

    // Find asset by name
    const asset = await this.assetRepo.findOne(
      { name: searchName },
      { populate: ['dataStreams'] },
    );

    if (!asset) {
      throw new NotFoundException(`Asset with name '${searchName}' not found`);
    }

    // Get active assignment for entity info (assignedTo is null or in the future)
    const now = new Date();
    const activeAssignments = await this.assignmentRepo.find(
      { asset: asset.id },
      { populate: [] },
    );

    const activeAssignment = activeAssignments.find(
      (assignment) => !assignment.assignedTo || assignment.assignedTo > now,
    );

    // Prepare entity info (optional, will be null if no active assignment)
    const entityType = activeAssignment?.entityType || null;
    const entityId = activeAssignment?.entityId || null;
    const entityName = activeAssignment?.entityName || null;

    // Parse timestamp
    const observedAt = dto.timestamp ? new Date(dto.timestamp) : new Date();

    // Prepare location if provided
    let location: { type: 'Point'; coordinates: [number, number] } | undefined;
    if (dto.latitude != null && dto.longitude != null) {
      location = {
        type: 'Point',
        coordinates: [dto.longitude, dto.latitude], // GeoJSON format: [lon, lat]
      };
    }

    // Build a map of stream name -> DataStream for quick lookup
    const streamMap = new Map<string, any>();
    for (const stream of asset.dataStreams.getItems()) {
      streamMap.set(stream.name, stream);
    }

    // Process each field and create observations
    const observations: Observation[] = [];
    let skipped = 0;

    for (const [fieldName, streamName] of Object.entries(
      this.fieldToStreamMap,
    )) {
      const value = dto[fieldName as keyof CreateMqttObservationDto] as
        | number
        | undefined;

      // Skip if value is null, undefined, or NaN
      if (value == null || (typeof value === 'number' && isNaN(value))) {
        skipped++;
        continue;
      }

      // Find the data stream
      const stream = streamMap.get(streamName);
      if (!stream) {
        // Stream doesn't exist for this asset, skip
        skipped++;
        continue;
      }

      // Create observation
      const observation = new Observation({
        dataStream: stream,
        observedAt,
        valueNumeric: value,
      });

      observation.location = location;
      observation.entityType = entityType || undefined;
      observation.entityId = entityId || undefined;
      observation.entityName = entityName || undefined;

      observations.push(observation);
    }

    // Persist all observations
    if (observations.length > 0) {
      await this.em.persistAndFlush(observations);
    }

    return {
      created: observations.length,
      skipped,
    };
  }

  /**
   * Get unique stream names for a given entity (entityType + entityId)
   * Returns stream information with snake_case key, original name, unit, and dataType
   */
  async getStreamNamesByEntity(
    entityType: string,
    entityId: string,
  ): Promise<
    Array<{ key: string; name: string; unit: string | null; dataType: string }>
  > {
    // Use raw SQL for efficient distinct query
    // MikroORM execute uses positional parameters
    const result = await this.em
      .getConnection()
      .execute<{ name: string; unit: string | null; data_type: string }[]>(
        `
        SELECT DISTINCT ds.name, ds.unit, ds.data_type
        FROM observations o
        INNER JOIN data_streams ds ON o.data_stream_id = ds.id
        WHERE o.entity_type = ? 
          AND o.entity_id = ?
          AND o.deleted_at IS NULL
          AND ds.deleted_at IS NULL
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
   * Get aggregated observations for a stream, entity, and time range
   * Supports multiple aggregation types (min, max, avg, sum) and time intervals
   * If aggregation types or interval are not provided, returns direct values
   */
  async getAggregatedObservations(
    streamNameSnakeCase: string,
    entityType: string,
    entityId: string,
    aggregationTypes: string[] | undefined,
    interval: string | undefined,
    observedFrom: string,
    observedTo: string,
    qualityFlag?: number,
    actualStreamName?: string, // Optional: pass pre-resolved stream name to avoid lookup
  ): Promise<any[]> {
    // Find the actual stream name by matching snake_case versions (only if not provided)
    let resolvedStreamName = actualStreamName;
    if (!resolvedStreamName) {
      const allStreams = await this.streamRepo.find({}, { fields: ['name'] });
      const streamNameMap = new Map<string, string>();
      allStreams.forEach((stream) => {
        streamNameMap.set(toSnakeCase(stream.name), stream.name);
      });

      resolvedStreamName = streamNameMap.get(
        streamNameSnakeCase.toLowerCase(),
      );
      if (!resolvedStreamName) {
        throw new NotFoundException(
          `Stream with snake_case name '${streamNameSnakeCase}' not found`,
        );
      }
    }

    // Parse dates
    const fromDate = new Date(observedFrom);
    const toDate = new Date(observedTo);

    if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
      throw new BadRequestException(
        'Invalid date format. Use ISO 8601 timestamps.',
      );
    }

    if (fromDate >= toDate) {
      throw new BadRequestException('observedFrom must be before observedTo');
    }

    // Validate mutual dependency: if one of aggregationTypes or interval is provided, both must be provided
    const hasAggregationTypes = aggregationTypes && aggregationTypes.length > 0;
    const hasInterval = interval && interval.trim().length > 0;

    if (hasAggregationTypes && !hasInterval) {
      throw new BadRequestException(
        'interval is required when aggregationTypes is provided',
      );
    }

    if (hasInterval && !hasAggregationTypes) {
      throw new BadRequestException(
        'aggregationTypes is required when interval is provided',
      );
    }

    // Quality flag filter: if provided, use it; otherwise default to 0
    const qualityFlagValue = qualityFlag !== undefined ? qualityFlag : 0;

    // If no aggregation types or interval provided, return direct values
    if (!hasAggregationTypes && !hasInterval) {
      const sql = `
        SELECT 
          o.id,
          o.observed_at,
          o.value_numeric as value,
          o.quality_flag as quality_flag
        FROM observations o
        INNER JOIN data_streams ds ON o.data_stream_id = ds.id
        WHERE ds.name = ?
          AND o.entity_type = ?
          AND o.entity_id = ?
          AND o.observed_at >= ?
          AND o.observed_at <= ?
          AND o.value_numeric IS NOT NULL
          AND o.quality_flag <= ?
          AND o.deleted_at IS NULL
          AND ds.deleted_at IS NULL
        ORDER BY o.observed_at ASC
        LIMIT 10000
      `;

      const result = await this.em
        .getConnection()
        .execute<
          any[]
        >(sql, [resolvedStreamName, entityType, entityId, fromDate, toDate, qualityFlagValue]);

      return result.map((row) => ({
        id: row.id,
        observedAt: row.observed_at,
        value: row.value != null ? parseFloat(row.value) : null,
        qualityFlag: row.quality_flag != null ? parseInt(row.quality_flag) : 0,
      }));
    }

    // At this point, we know both aggregationTypes and interval are provided (validated above)
    if (!aggregationTypes || !interval) {
      throw new BadRequestException(
        'Both aggregationTypes and interval are required for aggregation',
      );
    }

    // Validate aggregation types
    const validAggregations = ['min', 'max', 'avg', 'sum'];
    const invalidAggregations = aggregationTypes.filter(
      (agg) => !validAggregations.includes(agg.toLowerCase()),
    );
    if (invalidAggregations.length > 0) {
      throw new BadRequestException(
        `Invalid aggregation types: ${invalidAggregations.join(', ')}. Valid types are: ${validAggregations.join(', ')}`,
      );
    }

    // Convert shorthand interval to full format if needed (e.g., "1h" -> "1 hour")
    const fullInterval = convertIntervalShorthand(interval);

    // Validate interval format (PostgreSQL interval format)
    const intervalRegex = /^\d+\s+(second|minute|hour|day|week|month|year)s?$/i;
    if (!intervalRegex.test(fullInterval.trim())) {
      throw new BadRequestException(
        `Invalid interval format: '${interval}'. Expected format: '1h', '5m', '1d' (shorthand) or '1 hour', '30 minutes', '1 day' (full format).`,
      );
    }

    // Build aggregation SQL
    const aggregationSelects: string[] = [];
    const aggregationAliases: string[] = [];

    aggregationTypes.forEach((agg) => {
      const aggLower = agg.toLowerCase();
      if (aggLower === 'min') {
        aggregationSelects.push('MIN(o.value_numeric) as min_value');
        aggregationAliases.push('min');
      } else if (aggLower === 'max') {
        aggregationSelects.push('MAX(o.value_numeric) as max_value');
        aggregationAliases.push('max');
      } else if (aggLower === 'avg') {
        aggregationSelects.push('AVG(o.value_numeric) as avg_value');
        aggregationAliases.push('avg');
      } else if (aggLower === 'sum') {
        aggregationSelects.push('SUM(o.value_numeric) as sum_value');
        aggregationAliases.push('sum');
      }
    });

    if (aggregationSelects.length === 0) {
      throw new BadRequestException(
        'At least one aggregation type must be provided',
      );
    }

    // Use PostgreSQL's generate_series for time buckets with flexible intervals
    // Parameters: fromDate, toDate, interval, actualStreamName, entityType, entityId, qualityFlagValue (used multiple times), fullInterval (used multiple times)
    const sql = `
      WITH time_buckets AS (
        SELECT generate_series(
          date_trunc('minute', ?::timestamptz),
          ?::timestamptz,
          ?::interval
        ) AS bucket_start
      )
      SELECT 
        (SELECT o2.id FROM observations o2 
         INNER JOIN data_streams ds2 ON o2.data_stream_id = ds2.id
         WHERE ds2.name = ?
           AND o2.entity_type = ?
           AND o2.entity_id = ?
           AND o2.observed_at >= tb.bucket_start 
           AND o2.observed_at < tb.bucket_start + ?::interval
           AND o2.value_numeric IS NOT NULL
           AND o2.quality_flag <= ?
           AND o2.deleted_at IS NULL
           AND ds2.deleted_at IS NULL
         ORDER BY o2.observed_at ASC
         LIMIT 1) as id,
        (SELECT o3.quality_flag FROM observations o3 
         INNER JOIN data_streams ds3 ON o3.data_stream_id = ds3.id
         WHERE ds3.name = ?
           AND o3.entity_type = ?
           AND o3.entity_id = ?
           AND o3.observed_at >= tb.bucket_start 
           AND o3.observed_at < tb.bucket_start + ?::interval
           AND o3.value_numeric IS NOT NULL
           AND o3.quality_flag <= ?
           AND o3.deleted_at IS NULL
           AND ds3.deleted_at IS NULL
         ORDER BY o3.observed_at ASC
         LIMIT 1) as quality_flag,
        tb.bucket_start as observed_at,
        ${aggregationSelects.join(', ')}
      FROM time_buckets tb
      INNER JOIN observations o ON 
        o.observed_at >= tb.bucket_start 
        AND o.observed_at < tb.bucket_start + ?::interval 
        AND o.entity_type = ?
        AND o.entity_id = ?
        AND o.value_numeric IS NOT NULL
        AND o.quality_flag <= ?
        AND o.deleted_at IS NULL
      INNER JOIN data_streams ds ON o.data_stream_id = ds.id
      WHERE ds.name = ?
        AND ds.deleted_at IS NULL
      GROUP BY tb.bucket_start
      ORDER BY observed_at ASC
    `;

    // Parameter order: fromDate, toDate, fullInterval, resolvedStreamName, entityType, entityId, fullInterval (for id subquery), qualityFlagValue (for id subquery), resolvedStreamName, entityType, entityId, fullInterval (for quality_flag subquery), qualityFlagValue (for quality_flag subquery), fullInterval (for main query), entityType, entityId, qualityFlagValue (for main query), resolvedStreamName
    const result = await this.em
      .getConnection()
      .execute<
        any[]
      >(sql, [fromDate, toDate, fullInterval, resolvedStreamName, entityType, entityId, fullInterval, qualityFlagValue, resolvedStreamName, entityType, entityId, fullInterval, qualityFlagValue, fullInterval, entityType, entityId, qualityFlagValue, resolvedStreamName]);

    return result.map((row) => {
      const result: any = {
        id: row.id,
        observedAt: row.observed_at,
        qualityFlag: row.quality_flag != null ? parseInt(row.quality_flag) : 0,
      };

      // Add aggregation values
      aggregationAliases.forEach((alias) => {
        const valueKey = `${alias}_value`;
        if (row[valueKey] != null) {
          result[alias] = parseFloat(row[valueKey]);
        }
      });

      return result;
    });
  }

  /**
   * Generate cache key for observation values
   * Key format: obs:v2:{hash}
   * Hash includes: streamNames, entityType, entityIds, timeRange, aggregation params
   */
  private generateCacheKey(params: {
    streamNames: string[];
    entityType: string;
    entityIds: string[];
    observedFrom: string;
    observedTo: string;
    aggregationTypes?: string[];
    interval?: string;
    qualityFlag?: number;
  }): string {
    const sortedStreams = [...params.streamNames].sort();
    const sortedEntities = [...params.entityIds].sort();

    const keyData = {
      streams: sortedStreams,
      entityType: params.entityType,
      entities: sortedEntities,
      from: params.observedFrom,
      to: params.observedTo,
      agg: params.aggregationTypes?.sort() || null,
      interval: params.interval || null,
      qf: params.qualityFlag ?? 0,
    };

    const hash = crypto
      .createHash('sha256')
      .update(JSON.stringify(keyData))
      .digest('hex')
      .substring(0, 16);

    return `obs:v2:${hash}`;
  }

  /**
   * Get aggregated observations for multiple streams and entities (V2)
   * Supports Redis caching with 7-day retention for immutable observation data
   */
  async getAggregatedObservationsV2(
    dto: GetAggregatedObservationsV2QueryDto,
  ): Promise<ObservationV2ResponseDto> {
    const aggregationTypesArray = dto.aggregationTypes
      ? dto.aggregationTypes
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0)
      : undefined;

    // Generate cache key
    const cacheKey = this.generateCacheKey({
      streamNames: dto.streamNames,
      entityType: dto.entityType,
      entityIds: dto.entityIds,
      observedFrom: dto.observedFrom,
      observedTo: dto.observedTo,
      aggregationTypes: aggregationTypesArray,
      interval: dto.interval,
      qualityFlag: dto.qualityFlag,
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
      // Cache miss or error - continue to fetch from DB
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
    const streamNameMap = new Map<string, { unit: string | null; dataType: string; actualName: string }>();
    allStreams.forEach((stream) => {
      const unit = stream.unit != null ? stream.unit : null;
      streamNameMap.set(toSnakeCase(stream.name), {
        unit,
        dataType: stream.dataType,
        actualName: stream.name,
      });
    });

    // Fetch data for all combinations
    const results: any[] = [];
    const streamMetadataMap = new Map<
      string,
      { unit: string | null; dataType: string }
    >();

    for (const streamName of dto.streamNames) {
      // Get stream metadata (only once per stream)
      if (!streamMetadataMap.has(streamName)) {
        const streamData = streamNameMap.get(streamName.toLowerCase());
        if (streamData) {
          streamMetadataMap.set(streamName, {
            unit: streamData.unit,
            dataType: streamData.dataType,
          });
        } else {
          streamMetadataMap.set(streamName, {
            unit: null,
            dataType: 'numeric',
          });
        }
      }

      // Get actual stream name for this iteration
      const streamData = streamNameMap.get(streamName.toLowerCase());
      const actualStreamName = streamData?.actualName;

      for (const entityId of dto.entityIds) {
        try {
          const values = await this.getAggregatedObservations(
            streamName,
            dto.entityType,
            entityId,
            aggregationTypesArray,
            dto.interval,
            dto.observedFrom,
            dto.observedTo,
            dto.qualityFlag,
            actualStreamName || undefined, // Pass pre-resolved stream name to avoid lookup
          );

          const streamMeta = streamMetadataMap.get(streamName)!;

          results.push({
            streamName,
            streamKey: streamName,
            unit: streamMeta.unit,
            dataType: streamMeta.dataType,
            entityType: dto.entityType,
            entityId,
            values,
          });
        } catch (error) {
          // If a specific combination fails, log and continue
          console.error(
            `Error fetching data for ${streamName} / ${entityId}:`,
            error.message,
          );
          results.push({
            streamName,
            streamKey: streamName,
            unit: null,
            dataType: 'numeric',
            entityType: dto.entityType,
            entityId,
            values: [],
            error: error.message,
          });
        }
      }
    }

    const response: ObservationV2ResponseDto = {
      data: results,
      metadata: {
        totalStreams: dto.streamNames.length,
        totalEntities: dto.entityIds.length,
        totalCombinations: dto.streamNames.length * dto.entityIds.length,
        cached: false,
        timeRange: {
          from: dto.observedFrom,
          to: dto.observedTo,
        },
      },
    };

    if (aggregationTypesArray && dto.interval) {
      response.metadata.aggregation = {
        types: aggregationTypesArray,
        interval: dto.interval,
      };
    }

    // Cache the response for 7 days (604800 seconds)
    // Observations are immutable, so this is safe
    try {
      const SEVEN_DAYS = 7 * 24 * 60 * 60;
      await redisConnection.setex(cacheKey, SEVEN_DAYS, JSON.stringify(response));
    } catch (error) {
      console.warn('Failed to cache response:', error.message);
    }

    return response;
  }

  /**
   * Get aggregation metadata (available intervals and aggregation types)
   */
  getAggregationMetadata(): {
    intervals: Array<{ key: string; value: string }>;
    aggregations: Array<{ key: string; label: string }>;
  } {
    return {
      intervals: [
        { key: '1m', value: '1 minute' },
        { key: '5m', value: '5 minutes' },
        { key: '15m', value: '15 minutes' },
        { key: '30m', value: '30 minutes' },
        { key: '1h', value: '1 hour' },
        { key: '3h', value: '3 hours' },
        { key: '6h', value: '6 hours' },
        { key: '12h', value: '12 hours' },
        { key: '1d', value: '1 day' },
        { key: '1w', value: '1 week' },
        { key: '1M', value: '1 month' },
      ],
      aggregations: [
        { key: 'min', label: 'Minimum' },
        { key: 'max', label: 'Maximum' },
        { key: 'avg', label: 'Average' },
        { key: 'sum', label: 'Sum' },
      ],
    };
  }
}
