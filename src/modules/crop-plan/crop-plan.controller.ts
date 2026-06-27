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
import { CropPlanService } from './crop-plan.service';
import { CreateCropPlanDto } from './dto/create-crop-plan.dto';
import { UpdateCropPlanDto } from './dto/update-crop-plan.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ParseUUIDArrayPipe } from '../../common/pipes/parse-uuid-array.pipe';
import { SortOrder } from '../../common/constants/sort-order.enum';
import { CROP_PLAN_SORT_FIELDS } from '../../common/constants/sort-fields.constants';
import { ValidateSortFieldPipe } from '../../common/pipes/validate-sort-field.pipe';
import { RequirePermission } from '../../common/decorators/permissions.decorator';
import { PermissionsGuard } from '../../common/guards/permissions.guard';

@ApiTags('Crop Plans')
@Controller('crop-plans')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class CropPlanController {
  constructor(private readonly cropPlanService: CropPlanService) { }

  @Post()
  @RequirePermission('crop-plans:create')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Create new crop plan', description: 'Create a new crop plan for a farm with type and notes' })
  @ApiBody({ type: CreateCropPlanDto })
  @ApiResponse({ status: 201, description: 'Crop plan created successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Farm not found' })
  create(@Body() createCropPlanDto: CreateCropPlanDto) {
    return this.cropPlanService.create(createCropPlanDto);
  }

  @Get()
  @RequirePermission('crop-plans:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'List all crop plans', description: 'Get paginated list of crop plans, optionally filtered by farm(s). Supports multiple farm IDs (comma-separated UUIDs).' })
  @ApiQuery({ name: 'farmId', required: false, type: [String], description: 'Filter by farm UUID(s). Supports multiple values (comma-separated)', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page', example: 10 })
  @ApiQuery({ name: 'sort', required: false, enum: CROP_PLAN_SORT_FIELDS, description: 'Field to sort by' })
  @ApiQuery({ name: 'order', required: false, enum: SortOrder, description: 'Sort order' })
  @ApiResponse({ status: 200, description: 'Crop plans retrieved successfully' })
  @ApiResponse({ status: 400, description: 'Invalid UUID format in query parameters' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findAll(
    @Query('farmId', ParseUUIDArrayPipe) farmId?: string[],
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
    @Query('sort', new ValidateSortFieldPipe(CROP_PLAN_SORT_FIELDS)) sort?: string,
    @Query('order') order?: SortOrder,
  ) {
    return this.cropPlanService.findAll(
      farmId,
      parseInt(page),
      parseInt(limit),
      sort,
      order,
    );
  }

  @Get(':id')
  @RequirePermission('crop-plans:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get crop plan by ID', description: 'Retrieve crop plan details by UUID' })
  @ApiParam({ name: 'id', description: 'Crop plan UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 200, description: 'Crop plan found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Crop plan not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.cropPlanService.findOne(id);
  }

  @Patch(':id')
  @RequirePermission('crop-plans:update')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update crop plan', description: 'Update crop plan details including status, notes, and dates' })
  @ApiParam({ name: 'id', description: 'Crop plan UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiBody({ type: UpdateCropPlanDto })
  @ApiResponse({ status: 200, description: 'Crop plan updated successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Crop plan not found' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateCropPlanDto: UpdateCropPlanDto,
  ) {
    return this.cropPlanService.update(id, updateCropPlanDto);
  }

  @Delete(':id')
  @RequirePermission('crop-plans:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Delete crop plan', description: 'Soft delete a crop plan' })
  @ApiParam({ name: 'id', description: 'Crop plan UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 204, description: 'Crop plan deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Crop plan not found' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.cropPlanService.remove(id);
  }
}
