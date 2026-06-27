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
import { PlotService } from './plot.service';
import { CreatePlotDto } from './dto/create-plot.dto';
import { UpdatePlotDto } from './dto/update-plot.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermission } from '../../common/decorators/permissions.decorator';
import { ParseUUIDArrayPipe } from '../../common/pipes/parse-uuid-array.pipe';
import { SortOrder } from '../../common/constants/sort-order.enum';
import { PLOT_SORT_FIELDS } from '../../common/constants/sort-fields.constants';
import { ValidateSortFieldPipe } from '../../common/pipes/validate-sort-field.pipe';

@ApiTags('Plots')
@Controller('plots')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class PlotController {
  constructor(private readonly plotService: PlotService) { }

  @Post()
  @RequirePermission('plots:create')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Create new plot', description: 'Create a new plot within a farm with area and boundary information' })
  @ApiBody({ type: CreatePlotDto })
  @ApiResponse({ status: 201, description: 'Plot created successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Farm not found' })
  create(@Body() createPlotDto: CreatePlotDto) {
    return this.plotService.create(createPlotDto);
  }

  @Get()
  @RequirePermission('plots:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'List all plots', description: 'Get paginated list of plots, optionally filtered by farm(s). Supports multiple farm IDs (comma-separated UUIDs).' })
  @ApiQuery({ name: 'farmId', required: false, type: [String], description: 'Filter by farm UUID(s). Supports multiple values (comma-separated)', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page', example: 10 })
  @ApiQuery({ name: 'sort', required: false, enum: PLOT_SORT_FIELDS, description: 'Field to sort by' })
  @ApiQuery({ name: 'order', required: false, enum: SortOrder, description: 'Sort order' })
  @ApiQuery({ name: 'q', required: false, description: 'Search by plot name or code' })
  @ApiResponse({ status: 200, description: 'Plots retrieved successfully' })
  @ApiResponse({ status: 400, description: 'Invalid UUID format in query parameters' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findAll(
    @Query('farmId', ParseUUIDArrayPipe) farmId?: string[],
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
    @Query('sort', new ValidateSortFieldPipe(PLOT_SORT_FIELDS)) sort?: string,
    @Query('order') order?: SortOrder,
    @Query('q') q?: string,
  ) {
    return this.plotService.findAll(farmId, parseInt(page), parseInt(limit), sort, order, q?.trim() || undefined);
  }

  @Get(':id')
  @RequirePermission('plots:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get plot by ID', description: 'Retrieve plot details by UUID' })
  @ApiParam({ name: 'id', description: 'Plot UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 200, description: 'Plot found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Plot not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.plotService.findOne(id);
  }

  @Patch(':id')
  @RequirePermission('plots:update')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update plot', description: 'Update plot details including code, name, area, and boundary' })
  @ApiParam({ name: 'id', description: 'Plot UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiBody({ type: UpdatePlotDto })
  @ApiResponse({ status: 200, description: 'Plot updated successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Plot not found' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updatePlotDto: UpdatePlotDto,
  ) {
    return this.plotService.update(id, updatePlotDto);
  }

  @Delete(':id')
  @RequirePermission('plots:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Delete plot', description: 'Soft delete a plot' })
  @ApiParam({ name: 'id', description: 'Plot UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 204, description: 'Plot deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Plot not found' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.plotService.remove(id);
  }
}
