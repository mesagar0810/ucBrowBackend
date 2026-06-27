import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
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
import { ForecastService } from '../services/forecast.service';
import { CreateForecastRunDto } from '../dto/create-forecast-run.dto';
import {
  CreateForecastValueBatchDto,
  CreateForecastValueDto,
} from '../dto/create-forecast-value.dto';
import { GetForecastValuesV2QueryDto } from '../dto/forecast-v2.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { ParseStringArrayPipe } from '../../../common/pipes/parse-string-array.pipe';
import { ParseUUIDArrayPipe } from '../../../common/pipes/parse-uuid-array.pipe';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermission } from '../../../common/decorators/permissions.decorator';

@ApiTags('Sensors - Forecasts')
@Controller('forecasts')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ForecastController {
  constructor(private readonly service: ForecastService) { }

  @Post('runs')
  @RequirePermission('sensor-forecasts:run')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Create forecast run', description: 'Create a new forecast run for an asset with model and horizon information' })
  @ApiBody({ type: CreateForecastRunDto })
  @ApiResponse({ status: 201, description: 'Forecast run created successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Asset not found' })
  createRun(@Body() dto: CreateForecastRunDto) {
    return this.service.createRun(dto);
  }

  @Post('values')
  @RequirePermission('sensor-forecasts:run')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Add forecast value', description: 'Add a single forecast value to a forecast run' })
  @ApiBody({ type: CreateForecastValueDto })
  @ApiResponse({ status: 201, description: 'Forecast value added successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Forecast run or data stream not found' })
  addValue(@Body() dto: CreateForecastValueDto) {
    return this.service.addValue(dto);
  }

  @Post('values/batch')
  @RequirePermission('sensor-forecasts:run')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Add forecast values batch', description: 'Add multiple forecast values to a forecast run in a single request' })
  @ApiBody({ type: CreateForecastValueBatchDto })
  @ApiResponse({ status: 201, description: 'Forecast values added successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Forecast run or data stream not found' })
  addBatch(@Body() dto: CreateForecastValueBatchDto) {
    return this.service.addBatch(dto);
  }

  @Get('values/by-stream/:streamId')
  @RequirePermission('sensor-forecasts:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'List forecast values by stream', description: 'Retrieve forecast values for a specific data stream with optional time range filtering' })
  @ApiParam({ name: 'streamId', description: 'Data stream UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiQuery({ name: 'from', required: false, description: 'Start timestamp (ISO 8601)', example: '2024-01-01T00:00:00Z' })
  @ApiQuery({ name: 'to', required: false, description: 'End timestamp (ISO 8601)', example: '2024-01-31T23:59:59Z' })
  @ApiQuery({ name: 'limit', required: false, description: 'Maximum number of records', example: 100 })
  @ApiResponse({ status: 200, description: 'Forecast values retrieved successfully' })
  @ApiResponse({ status: 400, description: 'Invalid date format' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Data stream not found' })
  listValues(
    @Param('streamId', ParseUUIDPipe) streamId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('limit') limit?: string,
  ) {
    return this.service.listValuesByStream(streamId, {
      from,
      to,
      limit: limit ? parseInt(limit) : undefined,
    });
  }

  @Get('values/by-stream-and-entity/:streamId')
  @RequirePermission('sensor-forecasts:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'List forecast values by stream and entity', description: 'Retrieve forecast values for a specific data stream filtered by entity (farm/plot) with time range options' })
  @ApiParam({ name: 'streamId', description: 'Data stream UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiQuery({ name: 'entityType', required: true, description: 'Entity type (e.g., farm, plot)', example: 'farm' })
  @ApiQuery({ name: 'entityId', required: true, description: 'Entity UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiQuery({ name: 'fromValidFrom', required: false, description: 'Start valid timestamp (ISO 8601)' })
  @ApiQuery({ name: 'toValidFrom', required: false, description: 'End valid timestamp (ISO 8601)' })
  @ApiQuery({ name: 'fromCreatedAt', required: false, description: 'Start created timestamp (ISO 8601)' })
  @ApiQuery({ name: 'toCreatedAt', required: false, description: 'End created timestamp (ISO 8601)' })
  @ApiQuery({ name: 'date', required: false, description: 'Specific date (YYYY-MM-DD)', example: '2024-01-15' })
  @ApiQuery({ name: 'limit', required: false, description: 'Maximum number of records', example: 100 })
  @ApiResponse({ status: 200, description: 'Forecast values retrieved successfully' })
  @ApiResponse({ status: 400, description: 'Invalid date format or missing required parameters' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Data stream not found' })
  listValuesByStreamAndEntity(
    @Param('streamId', ParseUUIDPipe) streamId: string,
    @Query('entityType') entityType: string,
    @Query('entityId') entityId: string,
    @Query('fromValidFrom') fromValidFrom?: string,
    @Query('toValidFrom') toValidFrom?: string,
    @Query('fromCreatedAt') fromCreatedAt?: string,
    @Query('toCreatedAt') toCreatedAt?: string,
    @Query('date') date?: string,
    @Query('limit') limit?: string,
  ) {
    return this.service.listValuesByStreamAndEntity(
      streamId,
      entityType,
      entityId,
      {
        fromValidFrom,
        toValidFrom,
        fromCreatedAt,
        toCreatedAt,
        date,
        limit: limit ? parseInt(limit) : undefined,
      },
    );
  }

  @Get('streams-by-entity')
  @RequirePermission('sensor-forecasts:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get forecast stream names by entity', description: 'Retrieve all available forecast data stream names for a specific entity' })
  @ApiQuery({ name: 'entityType', required: true, description: 'Entity type', example: 'farm' })
  @ApiQuery({ name: 'entityId', required: true, description: 'Entity UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 200, description: 'Stream names retrieved successfully' })
  @ApiResponse({ status: 400, description: 'Missing required query parameters' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  getStreamNamesByEntity(
    @Query('entityType') entityType: string,
    @Query('entityId') entityId: string,
  ) {
    return this.service.getStreamNamesByEntity(entityType, entityId);
  }

  @Get('values')
  @RequirePermission('sensor-forecasts:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get forecast values', description: 'Retrieve forecast values for stream(s) and entity/entities using stream name(s) (snake_case). Supports multiple stream names and entity IDs (comma-separated). Defaults to now and 7 days ahead if dates not provided. Returns grouped results when multiple values are provided.' })
  @ApiQuery({ name: 'streamName', required: true, type: [String], description: 'Stream name(s) (snake_case). Supports multiple values (comma-separated)', example: 'air_pressure_at_sea_level' })
  @ApiQuery({ name: 'entityType', required: true, description: 'Entity type', example: 'farm' })
  @ApiQuery({ name: 'entityId', required: true, type: [String], description: 'Entity UUID(s). Supports multiple values (comma-separated)', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiQuery({ name: 'forecastFrom', required: false, description: 'Start timestamp (ISO 8601, defaults to now)', example: '2024-01-01T00:00:00Z' })
  @ApiQuery({ name: 'forecastTo', required: false, description: 'End timestamp (ISO 8601, defaults to 7 days from now)', example: '2024-01-08T00:00:00Z' })
  @ApiQuery({ name: 'forecastedAt', required: false, description: 'Use closest forecast run to this time (ISO 8601)', example: '2024-01-01T00:00:00Z' })
  @ApiResponse({ status: 200, description: 'Forecast values retrieved successfully. Returns flat array for single values, grouped array for multiple values.' })
  @ApiResponse({ status: 400, description: 'Invalid date format or missing required parameters' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Data stream not found, no forecast runs found, or forecast run not found' })
  getForecastValues(
    @Query('streamName', ParseStringArrayPipe) streamName: string[],
    @Query('entityType') entityType: string,
    @Query('entityId', ParseUUIDArrayPipe) entityId: string[],
    @Query('forecastFrom') forecastFrom?: string,
    @Query('forecastTo') forecastTo?: string,
    @Query('forecastedAt') forecastedAt?: string,
  ) {
    return this.service.getForecastValues(
      streamName,
      entityType,
      entityId,
      forecastFrom,
      forecastTo,
      forecastedAt,
    );
  }

  @Get('values/v2')
  @RequirePermission('sensor-forecasts:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get forecast values V2 (with caching)',
    description: 'Retrieve forecast values for multiple streams. Supports two modes: Entity mode (entityType + entityIds) or Location mode (latitude + longitude). Returns structured response with metadata including cache status.',
  })
  @ApiQuery({ name: 'streamNames', required: true, type: [String], description: 'Stream names (snake_case, comma-separated)', example: 'air_pressure_at_sea_level,air_temperature' })
  @ApiQuery({ name: 'entityType', required: false, description: 'Entity type (required for entity mode)', example: 'farm' })
  @ApiQuery({ name: 'entityIds', required: false, type: [String], description: 'Entity UUIDs (comma-separated, required for entity mode)', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiQuery({ name: 'latitude', required: false, type: Number, description: 'Latitude (required for location mode)', example: 24.67273 })
  @ApiQuery({ name: 'longitude', required: false, type: Number, description: 'Longitude (required for location mode)', example: 73.654212 })
  @ApiQuery({ name: 'forecastFrom', required: false, description: 'Start timestamp (ISO 8601, defaults to now)', example: '2024-01-01T00:00:00Z' })
  @ApiQuery({ name: 'forecastTo', required: false, description: 'End timestamp (ISO 8601, defaults to 7 days from now)', example: '2024-01-08T00:00:00Z' })
  @ApiQuery({ name: 'forecastedAt', required: false, description: 'Use closest forecast run to this time (ISO 8601)', example: '2024-01-01T00:00:00Z' })
  @ApiResponse({ status: 200, description: 'Forecast values retrieved successfully with metadata' })
  @ApiResponse({ status: 400, description: 'Invalid parameters or date format' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getForecastValuesV2(
    @Query('streamNames') streamNames: string | string[],
    @Query('entityIds') entityIds?: string | string[],
    @Query('entityType') entityType?: string,
    @Query('latitude') latitude?: string,
    @Query('longitude') longitude?: string,
    @Query('forecastFrom') forecastFrom?: string,
    @Query('forecastTo') forecastTo?: string,
    @Query('forecastedAt') forecastedAt?: string,
  ) {
    // Normalize arrays - handle both array format and comma-separated string
    let streamNamesArray: string[];
    if (Array.isArray(streamNames)) {
      streamNamesArray = streamNames;
    } else {
      // Split comma-separated string into array
      streamNamesArray = streamNames.split(',').map(s => s.trim());
    }

    // Filter out empty values
    const validStreamNames = streamNamesArray.filter((s) => s != null && s !== '');

    const dto: GetForecastValuesV2QueryDto = {
      streamNames: validStreamNames,
      forecastFrom,
      forecastTo,
      forecastedAt,
    };

    // Handle entity mode parameters
    if (entityType || entityIds) {
      dto.entityType = entityType;
      
      if (entityIds) {
        let entityIdsArray: string[];
        if (Array.isArray(entityIds)) {
          entityIdsArray = entityIds;
        } else {
          entityIdsArray = entityIds.split(',').map(e => e.trim());
        }
        dto.entityIds = entityIdsArray.filter((e) => e != null && e !== '');
      }
    }

    // Handle location mode parameters
    if (latitude !== undefined || longitude !== undefined) {
      dto.latitude = latitude ? parseFloat(latitude) : undefined;
      dto.longitude = longitude ? parseFloat(longitude) : undefined;
    }

    return this.service.getForecastValuesV2(dto);
  }
}
