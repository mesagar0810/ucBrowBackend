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
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
  ApiBody,
  ApiConsumes,
} from '@nestjs/swagger';
import { CropService } from './crop.service';
import { VarietyService } from './variety.service';
import { CreateCropDto } from './dto/create-crop.dto';
import { UpdateCropDto } from './dto/update-crop.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermission } from '../../common/decorators/permissions.decorator';
import { SortOrder } from '../../common/constants/sort-order.enum';
import { CROP_SORT_FIELDS } from '../../common/constants/sort-fields.constants';
import { ValidateSortFieldPipe } from '../../common/pipes/validate-sort-field.pipe';

@ApiTags('Crops')
@Controller('crops')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class CropController {
  constructor(
    private readonly cropService: CropService,
    private readonly varietyService: VarietyService,
  ) { }

  @Post()
  @RequirePermission('crops:create')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Create new crop', description: 'Create a new crop type' })
  @ApiBody({ type: CreateCropDto })
  @ApiResponse({ status: 201, description: 'Crop created successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  create(@Body() createCropDto: CreateCropDto) {
    return this.cropService.create(createCropDto);
  }

  @Get()
  @RequirePermission('crops:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'List all crops', description: 'Get paginated list of all crops' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page', example: 10 })
  @ApiQuery({ name: 'sort', required: false, enum: CROP_SORT_FIELDS, description: 'Field to sort by' })
  @ApiQuery({ name: 'order', required: false, enum: SortOrder, description: 'Sort order' })
  @ApiQuery({ name: 'q', required: false, description: 'Search by crop name' })
  @ApiResponse({ status: 200, description: 'Crops retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findAll(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
    @Query('sort', new ValidateSortFieldPipe(CROP_SORT_FIELDS)) sort?: string,
    @Query('order') order?: SortOrder,
    @Query('q') q?: string,
  ) {
    return this.cropService.findAll(parseInt(page), parseInt(limit), sort, order, q?.trim() || undefined);
  }

  @Get(':id')
  @RequirePermission('crops:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get crop by ID', description: 'Retrieve crop details by UUID' })
  @ApiParam({ name: 'id', description: 'Crop UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 200, description: 'Crop found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Crop not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.cropService.findOne(id);
  }

  @Get(':cropId/varieties')
  @RequirePermission('crops:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'List varieties by crop',
    description: 'Get paginated list of varieties belonging to a crop',
  })
  @ApiParam({
    name: 'cropId',
    description: 'Crop UUID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Page number',
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Items per page',
    example: 10,
  })
  @ApiQuery({ name: 'q', required: false, description: 'Search by variety name' })
  @ApiResponse({ status: 200, description: 'Varieties retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findVarietiesByCrop(
    @Param('cropId', ParseUUIDPipe) cropId: string,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
    @Query('q') q?: string,
  ) {
    return this.varietyService.findAll(
      cropId,
      parseInt(page),
      parseInt(limit),
      'name',
      undefined,
      q?.trim() || undefined,
    );
  }

  @Patch(':id')
  @RequirePermission('crops:update')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update crop', description: 'Update crop name' })
  @ApiParam({ name: 'id', description: 'Crop UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiBody({ type: UpdateCropDto })
  @ApiResponse({ status: 200, description: 'Crop updated successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Crop not found' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateCropDto: UpdateCropDto,
  ) {
    return this.cropService.update(id, updateCropDto);
  }

  @Delete(':id')
  @RequirePermission('crops:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Delete crop', description: 'Soft delete a crop' })
  @ApiParam({ name: 'id', description: 'Crop UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 204, description: 'Crop deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Crop not found' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.cropService.remove(id);
  }

  @Post('import')
  @RequirePermission('crops:create')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Import crops and varieties', description: 'Bulk import crops and varieties from CSV file' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'CSV file containing crops and varieties data',
        },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Crops and varieties imported successfully', schema: { example: { message: 'Crops and varieties imported successfully', created: 10, updated: 5, skipped: 2, total: 17 } } })
  @ApiResponse({ status: 400, description: 'No file uploaded or invalid file type' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UseInterceptors(FileInterceptor('file'))
  async importCrops(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const allowedMimeTypes = [
      'text/csv',
      'application/vnd.ms-excel',
      'text/plain',
    ];
    if (
      !allowedMimeTypes.includes(file.mimetype) &&
      !file.originalname.endsWith('.csv')
    ) {
      throw new BadRequestException(
        'Invalid file type. Please upload a CSV file.',
      );
    }

    const result = await this.cropService.importFromCsv(file.buffer);

    return {
      message: 'Crops and varieties imported successfully',
      ...result,
    };
  }
}
