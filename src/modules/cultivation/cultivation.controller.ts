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
import { CultivationService } from './cultivation.service';
import { CreateCultivationDto } from './dto/create-cultivation.dto';
import { UpdateCultivationDto } from './dto/update-cultivation.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermission } from '../../common/decorators/permissions.decorator';
import { ParseUUIDArrayPipe } from '../../common/pipes/parse-uuid-array.pipe';
import { SortOrder } from '../../common/constants/sort-order.enum';
import { CULTIVATION_SORT_FIELDS } from '../../common/constants/sort-fields.constants';
import { ValidateSortFieldPipe } from '../../common/pipes/validate-sort-field.pipe';

@ApiTags('Cultivations')
@Controller('cultivations')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class CultivationController {
  constructor(private readonly cultivationService: CultivationService) { }

  @Post()
  @RequirePermission('cultivations:create')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Create new cultivation', description: 'Create a new cultivation record for a crop variety on a plot' })
  @ApiBody({ type: CreateCultivationDto })
  @ApiResponse({ status: 201, description: 'Cultivation created successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Crop plan, variety, or plot not found' })
  create(@Body() createCultivationDto: CreateCultivationDto) {
    return this.cultivationService.create(createCultivationDto);
  }

  @Get()
  @RequirePermission('cultivations:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'List all cultivations', description: 'Get paginated list of cultivations with optional filters. Supports multiple values per filter (comma-separated UUIDs).' })
  @ApiQuery({ name: 'cropPlanId', required: false, type: [String], description: 'Filter by crop plan UUID(s). Supports multiple values (comma-separated)', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiQuery({ name: 'plotId', required: false, type: [String], description: 'Filter by plot UUID(s). Supports multiple values (comma-separated)', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiQuery({ name: 'farmId', required: false, type: [String], description: 'Filter by farm UUID(s). Supports multiple values (comma-separated)', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page', example: 10 })
  @ApiQuery({ name: 'sort', required: false, enum: CULTIVATION_SORT_FIELDS, description: 'Field to sort by' })
  @ApiQuery({ name: 'order', required: false, enum: SortOrder, description: 'Sort order' })
  @ApiResponse({ status: 200, description: 'Cultivations retrieved successfully' })
  @ApiResponse({ status: 400, description: 'Invalid UUID format in query parameters' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findAll(
    @Query('cropPlanId', ParseUUIDArrayPipe) cropPlanId?: string[],
    @Query('plotId', ParseUUIDArrayPipe) plotId?: string[],
    @Query('farmId', ParseUUIDArrayPipe) farmId?: string[],
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
    @Query('sort', new ValidateSortFieldPipe(CULTIVATION_SORT_FIELDS)) sort?: string,
    @Query('order') order?: SortOrder,
  ) {
    return this.cultivationService.findAll(
      cropPlanId,
      plotId,
      farmId,
      parseInt(page),
      parseInt(limit),
      sort,
      order,
    );
  }

  @Get(':id')
  @RequirePermission('cultivations:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get cultivation by ID', description: 'Retrieve cultivation details by UUID' })
  @ApiParam({ name: 'id', description: 'Cultivation UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 200, description: 'Cultivation found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Cultivation not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.cultivationService.findOne(id);
  }

  @Patch(':id')
  @RequirePermission('cultivations:update')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update cultivation', description: 'Update cultivation details including stage, dates, and notes' })
  @ApiParam({ name: 'id', description: 'Cultivation UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiBody({ type: UpdateCultivationDto })
  @ApiResponse({ status: 200, description: 'Cultivation updated successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Cultivation not found' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateCultivationDto: UpdateCultivationDto,
  ) {
    return this.cultivationService.update(id, updateCultivationDto);
  }

  @Delete(':id')
  @RequirePermission('cultivations:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Delete cultivation', description: 'Soft delete a cultivation' })
  @ApiParam({ name: 'id', description: 'Cultivation UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 204, description: 'Cultivation deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Cultivation not found' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.cultivationService.remove(id);
  }
}
