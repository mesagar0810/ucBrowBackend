import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseUUIDPipe,
  UseGuards,
  Query,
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
import { VarietyService } from './variety.service';
import { CreateVarietyDto } from './dto/create-variety.dto';
import { UpdateVarietyDto } from './dto/update-variety.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermission } from '../../common/decorators/permissions.decorator';
import { ParseUUIDArrayPipe } from '../../common/pipes/parse-uuid-array.pipe';
import { SortOrder } from '../../common/constants/sort-order.enum';
import { VARIETY_SORT_FIELDS } from '../../common/constants/sort-fields.constants';
import { ValidateSortFieldPipe } from '../../common/pipes/validate-sort-field.pipe';

@ApiTags('Varieties')
@Controller('crop-varieties')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class VarietyController {
  constructor(private readonly varietyService: VarietyService) { }

  @Post()
  @RequirePermission('crops:create')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Create new variety', description: 'Create a new crop variety with harvest type and cycle information' })
  @ApiBody({ type: CreateVarietyDto })
  @ApiResponse({ status: 201, description: 'Variety created successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Crop not found' })
  create(@Body() createVarietyDto: CreateVarietyDto) {
    return this.varietyService.create(createVarietyDto);
  }

  @Get()
  @RequirePermission('crops:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'List all varieties', description: 'Get paginated list of varieties, optionally filtered by crop(s). Supports multiple crop IDs (comma-separated UUIDs).' })
  @ApiQuery({ name: 'cropId', required: false, type: [String], description: 'Filter by crop UUID(s). Supports multiple values (comma-separated)', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page', example: 10 })
  @ApiQuery({ name: 'sort', required: false, enum: VARIETY_SORT_FIELDS, description: 'Field to sort by' })
  @ApiQuery({ name: 'order', required: false, enum: SortOrder, description: 'Sort order' })
  @ApiResponse({ status: 200, description: 'Varieties retrieved successfully' })
  @ApiResponse({ status: 400, description: 'Invalid UUID format in query parameters' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findAll(
    @Query('cropId', ParseUUIDArrayPipe) cropId?: string[],
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
    @Query('sort', new ValidateSortFieldPipe(VARIETY_SORT_FIELDS)) sort?: string,
    @Query('order') order?: SortOrder,
  ) {
    return this.varietyService.findAll(cropId, parseInt(page), parseInt(limit), sort, order);
  }

  @Get(':id')
  @RequirePermission('crops:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get variety by ID', description: 'Retrieve variety details by UUID' })
  @ApiParam({ name: 'id', description: 'Variety UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 200, description: 'Variety found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Variety not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.varietyService.findOne(id);
  }

  @Patch(':id')
  @RequirePermission('crops:update')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update variety', description: 'Update variety details including name, harvest type, and cycles' })
  @ApiParam({ name: 'id', description: 'Variety UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiBody({ type: UpdateVarietyDto })
  @ApiResponse({ status: 200, description: 'Variety updated successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Variety not found' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateVarietyDto: UpdateVarietyDto,
  ) {
    return this.varietyService.update(id, updateVarietyDto);
  }

  @Delete(':id')
  @RequirePermission('crops:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Delete variety', description: 'Soft delete a variety' })
  @ApiParam({ name: 'id', description: 'Variety UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 204, description: 'Variety deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Variety not found' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.varietyService.remove(id);
  }
}
