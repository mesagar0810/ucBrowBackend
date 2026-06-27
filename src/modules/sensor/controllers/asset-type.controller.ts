import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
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
  ApiBody,
} from '@nestjs/swagger';
import { AssetTypeService } from '../services/asset-type.service';
import { CreateAssetTypeDto } from '../dto/create-asset-type.dto';
import { UpdateAssetTypeDto } from '../dto/update-asset-type.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermission } from '../../../common/decorators/permissions.decorator';

@ApiTags('Sensors - Asset Types')
@Controller('asset-types')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AssetTypeController {
  constructor(private readonly service: AssetTypeService) {}

  @Post()
  @RequirePermission('sensor-asset-types:create')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Create new asset type', description: 'Create a new asset type (e.g., Weather Station, Soil Sensor)' })
  @ApiBody({ type: CreateAssetTypeDto })
  @ApiResponse({ status: 201, description: 'Asset type created successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 409, description: 'Asset type name already exists' })
  create(@Body() dto: CreateAssetTypeDto) {
    return this.service.create(dto);
  }

  @Get()
  @RequirePermission('sensor-asset-types:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'List all asset types', description: 'Get all asset types' })
  @ApiResponse({ status: 200, description: 'Asset types retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  @RequirePermission('sensor-asset-types:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get asset type by ID', description: 'Retrieve asset type details by UUID' })
  @ApiParam({ name: 'id', description: 'Asset type UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 200, description: 'Asset type found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Asset type not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  @RequirePermission('sensor-asset-types:update')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update asset type', description: 'Update asset type details including name, description, and status' })
  @ApiParam({ name: 'id', description: 'Asset type UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiBody({ type: UpdateAssetTypeDto })
  @ApiResponse({ status: 200, description: 'Asset type updated successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Asset type not found' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAssetTypeDto,
  ) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @RequirePermission('sensor-asset-types:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Delete asset type', description: 'Soft delete an asset type' })
  @ApiParam({ name: 'id', description: 'Asset type UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 204, description: 'Asset type deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Asset type not found' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id);
  }
}
