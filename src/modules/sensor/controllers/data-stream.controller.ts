import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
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
import { DataStreamService } from '../services/data-stream.service';
import { CreateDataStreamDto } from '../dto/create-data-stream.dto';
import { UpdateDataStreamDto } from '../dto/update-data-stream.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { ParseUUIDArrayPipe } from '../../../common/pipes/parse-uuid-array.pipe';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermission } from '../../../common/decorators/permissions.decorator';

@ApiTags('Sensors - Data Streams')
@Controller('data-streams')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class DataStreamController {
  constructor(private readonly service: DataStreamService) { }

  @Post()
  @RequirePermission('sensor-data-streams:create')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Create new data stream', description: 'Create a new data stream for an asset (e.g., temperature, humidity)' })
  @ApiBody({ type: CreateDataStreamDto })
  @ApiResponse({ status: 201, description: 'Data stream created successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Asset not found' })
  @ApiResponse({ status: 409, description: 'Stream name must be unique per asset' })
  create(@Body() dto: CreateDataStreamDto) {
    return this.service.create(dto);
  }

  @Get('by-asset/:assetId')
  @RequirePermission('sensor-data-streams:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get data streams by asset', description: 'Retrieve all data streams for a specific asset' })
  @ApiParam({ name: 'assetId', description: 'Asset UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 200, description: 'Data streams retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Asset not found' })
  byAsset(@Param('assetId', ParseUUIDPipe) assetId: string) {
    return this.service.findByAsset(assetId);
  }

  @Get('by-entity')
  @RequirePermission('sensor-data-streams:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get data streams by entity', description: 'Retrieve data streams for specific entity/entities (farm/plot). Supports multiple entity IDs (comma-separated UUIDs).' })
  @ApiQuery({ name: 'entityType', required: true, description: 'Entity type', example: 'farm' })
  @ApiQuery({ name: 'entityIds', required: true, type: [String], description: 'Entity UUID(s). Supports multiple values (comma-separated)', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 200, description: 'Data streams retrieved successfully' })
  @ApiResponse({ status: 400, description: 'Missing required query parameters or invalid UUID format' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  byEntity(
    @Query('entityType') entityType: string,
    @Query('entityIds', ParseUUIDArrayPipe) entityIds: string[],
  ) {
    return this.service.findByEntity(entityType, entityIds);
  }

  @Get(':id')
  @RequirePermission('sensor-data-streams:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get data stream by ID', description: 'Retrieve data stream details by UUID' })
  @ApiParam({ name: 'id', description: 'Data stream UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 200, description: 'Data stream found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Data stream not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  @RequirePermission('sensor-data-streams:update')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update data stream', description: 'Update data stream details including name, unit, and type' })
  @ApiParam({ name: 'id', description: 'Data stream UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiBody({ type: UpdateDataStreamDto })
  @ApiResponse({ status: 200, description: 'Data stream updated successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Data stream not found' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDataStreamDto,
  ) {
    return this.service.update(id, dto);
  }

  @Get('by-name/:streamName')
  @RequirePermission('sensor-data-streams:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get data stream by name', description: 'Retrieve data stream by name (snake_case), optionally filtered by forecast type' })
  @ApiParam({ name: 'streamName', description: 'Data stream name (snake_case)', example: 'temperature' })
  @ApiQuery({ name: 'isForecast', required: false, description: 'Filter by forecast type', enum: ['true', 'false'], example: 'false' })
  @ApiResponse({ status: 200, description: 'Data stream found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Data stream not found' })
  findByName(
    @Param('streamName') streamName: string,
    @Query('isForecast') isForecast?: string,
  ) {
    const isForecastBool =
      isForecast === 'true' ? true : isForecast === 'false' ? false : undefined;
    return this.service.findByName(streamName, isForecastBool);
  }

  @Get('unique-names/list')
  @RequirePermission('sensor-data-streams:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get all unique stream names', description: 'Retrieve list of all unique data stream names in the system' })
  @ApiResponse({ status: 200, description: 'Stream names retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  getAllUniqueStreamNames() {
    return this.service.getAllUniqueStreamNames();
  }
}
