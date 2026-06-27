import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ParseUUIDPipe,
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
import { FarmService } from './farm.service';
import { CreateFarmDto } from './dto/create-farm.dto';
import { UpdateFarmDto } from './dto/update-farm.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ParseUUIDArrayPipe } from '../../common/pipes/parse-uuid-array.pipe';
import { SortOrder } from '../../common/constants/sort-order.enum';
import { FARM_SORT_FIELDS } from '../../common/constants/sort-fields.constants';
import { ValidateSortFieldPipe } from '../../common/pipes/validate-sort-field.pipe';
import { RequirePermission } from '../../common/decorators/permissions.decorator';
import { PermissionsGuard } from '../../common/guards/permissions.guard';

@ApiTags('Farms')
@Controller('farms')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class FarmController {
  constructor(private readonly farmService: FarmService) { }

  @Post()
  @RequirePermission('farms:create')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Create new farm', description: 'Create a new farm with location, area, and boundary information' })
  @ApiBody({ type: CreateFarmDto })
  @ApiResponse({ status: 201, description: 'Farm created successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Owner not found (if ownerId provided)' })
  create(@Body() createFarmDto: CreateFarmDto) {
    return this.farmService.create(createFarmDto);
  }

  @Get()
  @RequirePermission('farms:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'List all farms', description: 'Get paginated list of all farms' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page', example: 10 })
  @ApiQuery({ name: 'sort', required: false, enum: FARM_SORT_FIELDS, description: 'Field to sort by' })
  @ApiQuery({ name: 'order', required: false, enum: SortOrder, description: 'Sort order (ASC or DESC)' })
  @ApiQuery({ name: 'q', required: false, description: 'Search by name, code or location address' })
  @ApiResponse({ status: 200, description: 'Farms retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findAll(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
    @Query('sort', new ValidateSortFieldPipe(FARM_SORT_FIELDS)) sort?: string,
    @Query('order') order?: SortOrder,
    @Query('q') q?: string,
  ) {
    return this.farmService.findAll(parseInt(page), parseInt(limit), sort, order, q?.trim() || undefined);
  }

  @Get(':id')
  @RequirePermission('farms:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get farm by ID', description: 'Retrieve farm details by UUID' })
  @ApiParam({ name: 'id', description: 'Farm UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 200, description: 'Farm found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Farm not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.farmService.findOne(id);
  }

  @Patch(':id')
  @RequirePermission('farms:update')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update farm', description: 'Update farm details including name, location, area, and boundary' })
  @ApiParam({ name: 'id', description: 'Farm UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiBody({ type: UpdateFarmDto })
  @ApiResponse({ status: 200, description: 'Farm updated successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Farm not found' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateFarmDto: UpdateFarmDto,
  ) {
    return this.farmService.update(id, updateFarmDto);
  }

  @Delete(':id')
  @RequirePermission('farms:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Delete farm', description: 'Soft delete a farm' })
  @ApiParam({ name: 'id', description: 'Farm UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 204, description: 'Farm deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Farm not found' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.farmService.remove(id);
  }
}
