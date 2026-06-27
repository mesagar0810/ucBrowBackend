import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
  ApiBody,
} from '@nestjs/swagger';
import { ObservationService } from '../services/observation.service';
import {
  CreateObservationDto,
  CreateObservationBatchDto,
} from '../dto/create-observation.dto';
import { CreateMqttObservationDto } from '../dto/create-mqtt-observation.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { MqttBasicAuthGuard } from '../guards/mqtt-basic-auth.guard';
import { Public } from '../../auth/decorators/public.decorator';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermission } from '../../../common/decorators/permissions.decorator';

@ApiTags('Sensors - Observations')
@Controller('observations')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ObservationController {
  constructor(private readonly service: ObservationService) { }

  @Post()
  @RequirePermission('sensor-observations:create')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Create observation',
    description: 'Create a single sensor observation record',
  })
  @ApiBody({ type: CreateObservationDto })
  @ApiResponse({ status: 201, description: 'Observation created successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  create(@Body() dto: CreateObservationDto) {
    return this.service.create(dto);
  }

  @Post('batch')
  @RequirePermission('sensor-observations:create')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Create observations batch',
    description: 'Create multiple sensor observations in a single request',
  })
  @ApiBody({ type: CreateObservationBatchDto })
  @ApiResponse({ status: 201, description: 'Observations created successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  createBatch(@Body() dto: CreateObservationBatchDto) {
    return this.service.createBatch(dto);
  }

  @Get('by-stream/:streamId')
  @RequirePermission('sensor-observations:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'List observations by stream',
    description: 'Retrieve observations for a specific data stream with optional time range filtering',
  })
  @ApiParam({ name: 'streamId', description: 'Data stream UUID' })
  @ApiQuery({ name: 'from', required: false, description: 'Start timestamp (ISO 8601)', example: '2024-01-01T00:00:00Z' })
  @ApiQuery({ name: 'to', required: false, description: 'End timestamp (ISO 8601)', example: '2024-01-31T23:59:59Z' })
  @ApiQuery({ name: 'limit', required: false, description: 'Maximum number of records', example: 100 })
  @ApiQuery({ name: 'orderBy', required: false, enum: ['ASC', 'DESC'], description: 'Sort order' })
  @ApiResponse({ status: 200, description: 'Observations retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  list(
    @Param('streamId', ParseUUIDPipe) streamId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('limit') limit?: string,
    @Query('orderBy') orderBy?: 'ASC' | 'DESC',
  ) {
    return this.service.list(streamId, {
      from,
      to,
      limit: limit ? parseInt(limit) : undefined,
      orderBy,
    });
  }

  @Get('by-stream-and-entity/:streamId')
  @RequirePermission('sensor-observations:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'List observations by stream and entity',
    description: 'Retrieve observations for a specific data stream filtered by entity (farm/plot) with time range options',
  })
  @ApiParam({ name: 'streamId', description: 'Data stream UUID' })
  @ApiQuery({ name: 'entityType', required: true, description: 'Entity type (e.g., farm, plot)', example: 'farm' })
  @ApiQuery({ name: 'entityId', required: true, description: 'Entity UUID' })
  @ApiQuery({ name: 'fromObservedAt', required: false, description: 'Start observed timestamp (ISO 8601)' })
  @ApiQuery({ name: 'toObservedAt', required: false, description: 'End observed timestamp (ISO 8601)' })
  @ApiQuery({ name: 'fromCreatedAt', required: false, description: 'Start created timestamp (ISO 8601)' })
  @ApiQuery({ name: 'toCreatedAt', required: false, description: 'End created timestamp (ISO 8601)' })
  @ApiQuery({ name: 'date', required: false, description: 'Specific date (YYYY-MM-DD)', example: '2024-01-15' })
  @ApiQuery({ name: 'limit', required: false, description: 'Maximum number of records' })
  @ApiQuery({ name: 'orderBy', required: false, enum: ['ASC', 'DESC'] })
  @ApiResponse({ status: 200, description: 'Observations retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  listByStreamAndEntity(
    @Param('streamId', ParseUUIDPipe) streamId: string,
    @Query('entityType') entityType: string,
    @Query('entityId') entityId: string,
    @Query('fromObservedAt') fromObservedAt?: string,
    @Query('toObservedAt') toObservedAt?: string,
    @Query('fromCreatedAt') fromCreatedAt?: string,
    @Query('toCreatedAt') toCreatedAt?: string,
    @Query('date') date?: string,
    @Query('limit') limit?: string,
    @Query('orderBy') orderBy?: 'ASC' | 'DESC',
  ) {
    return this.service.listByStreamAndEntity(streamId, entityType, entityId, {
      fromObservedAt,
      toObservedAt,
      fromCreatedAt,
      toCreatedAt,
      date,
      limit: limit ? parseInt(limit) : undefined,
      orderBy,
    });
  }

  @Get('by-stream-name/:streamName')
  @RequirePermission('sensor-observations:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'List observations by stream name',
    description: 'Retrieve observations using stream name (snake_case) instead of UUID',
  })
  @ApiParam({ name: 'streamName', description: 'Data stream name (snake_case)', example: 'temperature' })
  @ApiQuery({ name: 'from', required: false, description: 'Start timestamp (ISO 8601)' })
  @ApiQuery({ name: 'to', required: false, description: 'End timestamp (ISO 8601)' })
  @ApiQuery({ name: 'date', required: false, description: 'Specific date (YYYY-MM-DD)' })
  @ApiQuery({ name: 'limit', required: false, description: 'Maximum number of records' })
  @ApiQuery({ name: 'orderBy', required: false, enum: ['ASC', 'DESC'] })
  @ApiResponse({ status: 200, description: 'Observations retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  listByStreamName(
    @Param('streamName') streamName: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('date') date?: string,
    @Query('limit') limit?: string,
    @Query('orderBy') orderBy?: 'ASC' | 'DESC',
  ) {
    return this.service.listByStreamName(streamName, {
      from,
      to,
      date,
      limit: limit ? parseInt(limit) : undefined,
      orderBy,
    });
  }

  @Post('mqtt/ingest')
  @Public()
  @UseGuards(MqttBasicAuthGuard)
  @ApiOperation({
    summary: 'MQTT observation ingestion',
    description: 'Ingest observations from MQTT devices (requires MQTT basic auth)',
  })
  @ApiBody({ type: CreateMqttObservationDto })
  @ApiResponse({ status: 201, description: 'Observation ingested successfully' })
  @ApiResponse({ status: 401, description: 'Invalid MQTT credentials' })
  async createFromMqtt(@Body() dto: CreateMqttObservationDto) {
    const result = await this.service.createFromMqtt(dto);
    return {
      success: true,
      ...result,
    };
  }

  @Get('streams-by-entity')
  @RequirePermission('sensor-observations:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get stream names by entity',
    description: 'Retrieve all available data stream names for a specific entity',
  })
  @ApiQuery({ name: 'entityType', required: true, description: 'Entity type', example: 'farm' })
  @ApiQuery({ name: 'entityId', required: true, description: 'Entity UUID' })
  @ApiResponse({ status: 200, description: 'Stream names retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  getStreamNamesByEntity(
    @Query('entityType') entityType: string,
    @Query('entityId') entityId: string,
  ) {
    return this.service.getStreamNamesByEntity(entityType, entityId);
  }

  @Get('values')
  @RequirePermission('sensor-observations:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get aggregated observations',
    description: 'Retrieve time-series observations with aggregation (min/max/avg/sum) and custom intervals',
  })
  @ApiQuery({ name: 'streamName', required: true, description: 'Stream name (snake_case)', example: 'temperature' })
  @ApiQuery({ name: 'entityType', required: true, description: 'Entity type', example: 'farm' })
  @ApiQuery({ name: 'entityId', required: true, description: 'Entity UUID' })
  @ApiQuery({ name: 'observedFrom', required: true, description: 'Start timestamp (ISO 8601)', example: '2024-01-01T00:00:00Z' })
  @ApiQuery({ name: 'observedTo', required: true, description: 'End timestamp (ISO 8601)', example: '2024-01-31T23:59:59Z' })
  @ApiQuery({ name: 'aggregationTypes', required: false, description: 'Comma-separated aggregations', example: 'min,max,avg' })
  @ApiQuery({ name: 'interval', required: false, description: 'Time interval (e.g., 1h, 5m, 1d)', example: '1h' })
  @ApiQuery({ name: 'qualityFlag', required: false, description: 'Max quality flag to include (0=good)', example: 0 })
  @ApiResponse({ status: 200, description: 'Aggregated observations retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  getAggregatedObservations(
    @Query('streamName') streamName: string,
    @Query('entityType') entityType: string,
    @Query('entityId') entityId: string,
    @Query('observedFrom') observedFrom: string,
    @Query('observedTo') observedTo: string,
    @Query('aggregationTypes') aggregationTypes?: string,
    @Query('interval') interval?: string,
    @Query('qualityFlag') qualityFlag?: string,
  ) {
    const aggregationTypesArray = aggregationTypes
      ? aggregationTypes
        .split(',')
        .map((agg) => agg.trim())
        .filter((agg) => agg.length > 0)
      : undefined;
    return this.service.getAggregatedObservations(
      streamName,
      entityType,
      entityId,
      aggregationTypesArray,
      interval,
      observedFrom,
      observedTo,
      qualityFlag ? parseInt(qualityFlag) : undefined,
    );
  }

  @Get('values/v2')
  @RequirePermission('sensor-observations:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get aggregated observations for multiple streams and entities (V2)',
    description:
      'Retrieve time-series observations for multiple data streams and entities with aggregation support. Includes intelligent Redis caching (7-day retention) for optimal performance. Observations are immutable, ensuring cache consistency.',
  })
  @ApiQuery({
    name: 'streamNames',
    required: true,
    type: [String],
    description: 'Stream names (snake_case)',
    example: ['temperature', 'humidity'],
  })
  @ApiQuery({
    name: 'entityType',
    required: true,
    description: 'Entity type',
    example: 'farm',
  })
  @ApiQuery({
    name: 'entityIds',
    required: true,
    type: [String],
    description: 'Entity UUIDs',
  })
  @ApiQuery({
    name: 'observedFrom',
    required: true,
    description: 'Start timestamp (ISO 8601)',
    example: '2024-01-01T00:00:00Z',
  })
  @ApiQuery({
    name: 'observedTo',
    required: true,
    description: 'End timestamp (ISO 8601)',
    example: '2024-01-31T23:59:59Z',
  })
  @ApiQuery({
    name: 'aggregationTypes',
    required: false,
    description: 'Comma-separated aggregations',
    example: 'min,max,avg',
  })
  @ApiQuery({
    name: 'interval',
    required: false,
    description: 'Time interval (e.g., 1h, 5m, 1d)',
    example: '1h',
  })
  @ApiQuery({
    name: 'qualityFlag',
    required: false,
    description: 'Max quality flag to include (0=good)',
    example: 0,
  })
  @ApiResponse({
    status: 200,
    description: 'Aggregated observations retrieved successfully',
    schema: {
      example: {
        data: [
          {
            streamName: 'temperature',
            streamKey: 'temperature',
            unit: '°C',
            dataType: 'numeric',
            entityType: 'farm',
            entityId: '123e4567-e89b-12d3-a456-426614174000',
            values: [
              {
                timestamp: '2024-01-01T00:00:00Z',
                min: 18.5,
                max: 25.3,
                avg: 21.8,
              },
            ],
          },
        ],
        metadata: {
          totalStreams: 2,
          totalEntities: 3,
          totalCombinations: 6,
          cached: false,
          timeRange: {
            from: '2024-01-01T00:00:00Z',
            to: '2024-01-31T23:59:59Z',
          },
          aggregation: { types: ['min', 'max', 'avg'], interval: '1h' },
        },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getAggregatedObservationsV2(
    @Query('streamNames') streamNames: string | string[],
    @Query('entityIds') entityIds: string | string[],
    @Query('entityType') entityType: string,
    @Query('observedFrom') observedFrom: string,
    @Query('observedTo') observedTo: string,
    @Query('aggregationTypes') aggregationTypes?: string,
    @Query('interval') interval?: string,
    @Query('qualityFlag') qualityFlag?: string,
  ) {
    // Validate required parameters
    if (!streamNames) {
      throw new BadRequestException(
        'streamNames is required. Use ?streamNames=temperature (note: plural)',
      );
    }
    if (!entityIds) {
      throw new BadRequestException(
        'entityIds is required. Use ?entityIds=uuid (note: plural)',
      );
    }

    // Normalize arrays - handle both array format and comma-separated string
    let streamNamesArray: string[];
    if (Array.isArray(streamNames)) {
      streamNamesArray = streamNames;
    } else {
      // Split comma-separated string into array
      streamNamesArray = streamNames.split(',').map(s => s.trim());
    }

    let entityIdsArray: string[];
    if (Array.isArray(entityIds)) {
      entityIdsArray = entityIds;
    } else {
      // Split comma-separated string into array
      entityIdsArray = entityIds.split(',').map(e => e.trim());
    }

    // Filter out any undefined/null/empty values
    const validStreamNames = streamNamesArray.filter((s) => s != null && s !== '');
    const validEntityIds = entityIdsArray.filter((e) => e != null && e !== '');

    if (validStreamNames.length === 0) {
      throw new BadRequestException('At least one valid streamName is required');
    }
    if (validEntityIds.length === 0) {
      throw new BadRequestException('At least one valid entityId is required');
    }

    const dto = {
      streamNames: validStreamNames,
      entityType,
      entityIds: validEntityIds,
      observedFrom,
      observedTo,
      aggregationTypes,
      interval,
      qualityFlag: qualityFlag ? parseInt(qualityFlag) : undefined,
    };

    return this.service.getAggregatedObservationsV2(dto);
  }

  @Get('aggregation-metadata')
  @RequirePermission('sensor-observations:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get aggregation metadata',
    description: 'Retrieve available aggregation types and interval formats',
  })
  @ApiResponse({ status: 200, description: 'Metadata retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  getAggregationMetadata() {
    return this.service.getAggregationMetadata();
  }
}
