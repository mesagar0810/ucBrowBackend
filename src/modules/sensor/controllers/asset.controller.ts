import {
  Body,
  Controller,
  Delete,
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
import { AssetService } from '../services/asset.service';
import { CreateAssetDto } from '../dto/create-asset.dto';
import { UpdateAssetDto } from '../dto/update-asset.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { ParseUUIDArrayPipe } from '../../../common/pipes/parse-uuid-array.pipe';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermission } from '../../../common/decorators/permissions.decorator';

@ApiTags('Sensors - Assets')
@Controller('assets')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AssetController {
  constructor(private readonly service: AssetService) {}

  @Post()
  @RequirePermission('sensor-assets:create')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Create new asset', description: 'Create a new sensor asset with type, location, and configuration' })
  @ApiBody({ type: CreateAssetDto })
  @ApiResponse({ status: 201, description: 'Asset created successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Asset type not found' })
  @ApiResponse({ status: 409, description: 'External ID already exists' })
  create(@Body() dto: CreateAssetDto) {
    return this.service.create(dto);
  }

  @Get()
  @RequirePermission('sensor-assets:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'List all assets', description: 'Get list of assets, optionally filtered by asset type' })
  @ApiQuery({ name: 'assetTypeId', required: false, description: 'Filter by asset type UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 200, description: 'Assets retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findAll(@Query('assetTypeId') assetTypeId?: string) {
    return this.service.findAllByType(assetTypeId);
  }

  @Get('by-entity')
  @RequirePermission('sensor-assets:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get assets by entity', description: 'Retrieve assets with their data streams for specific entity/entities (farm/plot). Supports multiple entity IDs (comma-separated UUIDs).' })
  @ApiQuery({ name: 'entityType', required: true, description: 'Entity type', example: 'farm' })
  @ApiQuery({ name: 'entityId', required: true, type: [String], description: 'Entity UUID(s). Supports multiple values (comma-separated)', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 200, description: 'Assets retrieved successfully' })
  @ApiResponse({ status: 400, description: 'Missing required query parameters or invalid UUID format' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findByEntity(
    @Query('entityType') entityType: string,
    @Query('entityId', ParseUUIDArrayPipe) entityId: string[],
  ) {
    return this.service.findAssetsWithStreamsByEntity(entityType, entityId);
  }

  @Get(':id')
  @RequirePermission('sensor-assets:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get asset by ID', description: 'Retrieve asset details by UUID' })
  @ApiParam({ name: 'id', description: 'Asset UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 200, description: 'Asset found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Asset not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  @RequirePermission('sensor-assets:update')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update asset', description: 'Update asset details including name, location, and status' })
  @ApiParam({ name: 'id', description: 'Asset UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiBody({ type: UpdateAssetDto })
  @ApiResponse({ status: 200, description: 'Asset updated successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Asset not found' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateAssetDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @RequirePermission('sensor-assets:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Delete asset', description: 'Soft delete an asset' })
  @ApiParam({ name: 'id', description: 'Asset UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 204, description: 'Asset deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Asset not found' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id);
  }
}
