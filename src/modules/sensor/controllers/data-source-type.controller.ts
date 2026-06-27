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
import { DataSourceTypeService } from '../services/data-source-type.service';
import { CreateDataSourceTypeDto } from '../dto/create-data-source-type.dto';
import { UpdateDataSourceTypeDto } from '../dto/update-data-source-type.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermission } from '../../../common/decorators/permissions.decorator';

@ApiTags('Sensors - Data Source Types')
@Controller('data-source-types')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class DataSourceTypeController {
    constructor(private readonly service: DataSourceTypeService) { }

    @Post()
    @RequirePermission('sensor-data-source-types:create')
    @HttpCode(HttpStatus.CREATED)
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({
        summary: 'Create data source type',
        description:
            'Create a new data source type with protocol and configuration schema',
    })
    @ApiBody({ type: CreateDataSourceTypeDto })
    @ApiResponse({
        status: 201,
        description: 'Data source type created successfully',
    })
    @ApiResponse({ status: 400, description: 'Validation error' })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({
        status: 409,
        description: 'Data source type name already exists',
    })
    create(@Body() dto: CreateDataSourceTypeDto) {
        return this.service.create(dto);
    }

    @Get()
    @RequirePermission('sensor-data-source-types:read')
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({
        summary: 'List data source types',
        description: 'Get list of all data source types',
    })
    @ApiResponse({
        status: 200,
        description: 'Data source types retrieved successfully',
    })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    findAll() {
        return this.service.findAll();
    }

    @Get(':id')
    @RequirePermission('sensor-data-source-types:read')
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({
        summary: 'Get data source type by ID',
        description: 'Retrieve data source type details by UUID',
    })
    @ApiParam({
        name: 'id',
        description: 'Data source type UUID',
        example: '123e4567-e89b-12d3-a456-426614174000',
    })
    @ApiResponse({ status: 200, description: 'Data source type found' })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 404, description: 'Data source type not found' })
    findOne(@Param('id', ParseUUIDPipe) id: string) {
        return this.service.findOne(id);
    }

    @Patch(':id')
    @RequirePermission('sensor-data-source-types:update')
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({
        summary: 'Update data source type',
        description:
            'Update data source type details including name, protocol, and configuration schema',
    })
    @ApiParam({
        name: 'id',
        description: 'Data source type UUID',
        example: '123e4567-e89b-12d3-a456-426614174000',
    })
    @ApiBody({ type: UpdateDataSourceTypeDto })
    @ApiResponse({
        status: 200,
        description: 'Data source type updated successfully',
    })
    @ApiResponse({ status: 400, description: 'Validation error' })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 404, description: 'Data source type not found' })
    @ApiResponse({
        status: 409,
        description: 'Data source type name already exists',
    })
    update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateDataSourceTypeDto,
    ) {
        return this.service.update(id, dto);
    }

    @Delete(':id')
    @RequirePermission('sensor-data-source-types:delete')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({
        summary: 'Delete data source type',
        description: 'Soft delete a data source type',
    })
    @ApiParam({
        name: 'id',
        description: 'Data source type UUID',
        example: '123e4567-e89b-12d3-a456-426614174000',
    })
    @ApiResponse({
        status: 204,
        description: 'Data source type deleted successfully',
    })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 404, description: 'Data source type not found' })
    remove(@Param('id', ParseUUIDPipe) id: string) {
        return this.service.remove(id);
    }
}
