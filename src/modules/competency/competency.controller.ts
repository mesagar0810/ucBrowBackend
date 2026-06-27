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
import { CompetencyService } from './competency.service';
import { CreateCompetencyDto } from './dto/create-competency.dto';
import { UpdateCompetencyDto } from './dto/update-competency.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermission } from '../../common/decorators/permissions.decorator';

@ApiTags('Competencies')
@Controller('competencies')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class CompetencyController {
  constructor(private readonly competencyService: CompetencyService) {}

  @Post()
  @RequirePermission('competencies:create')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Create new competency', description: 'Create a new competency record' })
  @ApiBody({ type: CreateCompetencyDto })
  @ApiResponse({ status: 201, description: 'Competency created successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 409, description: 'Competency code already exists' })
  create(@Body() createCompetencyDto: CreateCompetencyDto) {
    return this.competencyService.create(createCompetencyDto);
  }

  @Get()
  @RequirePermission('competencies:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'List all competencies', description: 'Get paginated list of all competencies' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page', example: 10 })
  @ApiResponse({ status: 200, description: 'Competencies retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findAll(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
  ) {
    return this.competencyService.findAll(parseInt(page), parseInt(limit));
  }

  @Get(':id')
  @RequirePermission('competencies:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get competency by ID', description: 'Retrieve competency details by UUID' })
  @ApiParam({ name: 'id', description: 'Competency UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 200, description: 'Competency found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Competency not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.competencyService.findOne(id);
  }

  @Patch(':id')
  @RequirePermission('competencies:update')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update competency', description: 'Update competency details' })
  @ApiParam({ name: 'id', description: 'Competency UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiBody({ type: UpdateCompetencyDto })
  @ApiResponse({ status: 200, description: 'Competency updated successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Competency not found' })
  @ApiResponse({ status: 409, description: 'Competency code already exists' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateCompetencyDto: UpdateCompetencyDto,
  ) {
    return this.competencyService.update(id, updateCompetencyDto);
  }

  @Delete(':id')
  @RequirePermission('competencies:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Delete competency', description: 'Soft delete a competency' })
  @ApiParam({ name: 'id', description: 'Competency UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 204, description: 'Competency deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Competency not found' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.competencyService.remove(id);
  }
}

