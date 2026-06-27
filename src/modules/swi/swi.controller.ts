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
import { SwiService } from './swi.service';
import { CreateSwiDto } from './dto/create-swi.dto';
import { UpdateSwiDto } from './dto/update-swi.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermission } from '../../common/decorators/permissions.decorator';

@ApiTags('Standard Work Instructions (SWI)')
@Controller('swi')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class SwiController {
  constructor(private readonly swiService: SwiService) {}

  @Post()
  @RequirePermission('swi:create')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Create new SWI', description: 'Create a new Standard Work Instruction' })
  @ApiBody({ type: CreateSwiDto })
  @ApiResponse({ status: 201, description: 'SWI created successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 409, description: 'SWI code already exists' })
  create(@Body() createSwiDto: CreateSwiDto) {
    return this.swiService.create(createSwiDto);
  }

  @Get()
  @RequirePermission('swi:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'List all SWIs', description: 'Get paginated list of all Standard Work Instructions' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page', example: 10 })
  @ApiResponse({ status: 200, description: 'SWIs retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findAll(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
  ) {
    return this.swiService.findAll(parseInt(page), parseInt(limit));
  }

  @Get(':id')
  @RequirePermission('swi:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get SWI by ID', description: 'Retrieve SWI details by UUID' })
  @ApiParam({ name: 'id', description: 'SWI UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 200, description: 'SWI found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'SWI not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.swiService.findOne(id);
  }

  @Patch(':id')
  @RequirePermission('swi:update')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update SWI', description: 'Update SWI details' })
  @ApiParam({ name: 'id', description: 'SWI UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiBody({ type: UpdateSwiDto })
  @ApiResponse({ status: 200, description: 'SWI updated successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'SWI not found' })
  @ApiResponse({ status: 409, description: 'SWI code already exists' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateSwiDto: UpdateSwiDto,
  ) {
    return this.swiService.update(id, updateSwiDto);
  }

  @Delete(':id')
  @RequirePermission('swi:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Delete SWI', description: 'Soft delete a SWI' })
  @ApiParam({ name: 'id', description: 'SWI UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 204, description: 'SWI deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'SWI not found' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.swiService.remove(id);
  }
}

