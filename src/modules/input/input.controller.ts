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
import { InputService } from './input.service';
import { CreateInputDto } from './dto/create-input.dto';
import { UpdateInputDto } from './dto/update-input.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermission } from '../../common/decorators/permissions.decorator';

@ApiTags('Inputs')
@Controller('inputs')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class InputController {
  constructor(private readonly inputService: InputService) {}

  @Post()
  @RequirePermission('inputs:create')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Create new input', description: 'Create a new input record' })
  @ApiBody({ type: CreateInputDto })
  @ApiResponse({ status: 201, description: 'Input created successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 409, description: 'Input code already exists' })
  create(@Body() createInputDto: CreateInputDto) {
    return this.inputService.create(createInputDto);
  }

  @Get()
  @RequirePermission('inputs:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'List all inputs', description: 'Get paginated list of all inputs' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page', example: 10 })
  @ApiResponse({ status: 200, description: 'Inputs retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findAll(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
  ) {
    return this.inputService.findAll(parseInt(page), parseInt(limit));
  }

  @Get(':id')
  @RequirePermission('inputs:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get input by ID', description: 'Retrieve input details by UUID' })
  @ApiParam({ name: 'id', description: 'Input UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 200, description: 'Input found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Input not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.inputService.findOne(id);
  }

  @Patch(':id')
  @RequirePermission('inputs:update')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update input', description: 'Update input details' })
  @ApiParam({ name: 'id', description: 'Input UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiBody({ type: UpdateInputDto })
  @ApiResponse({ status: 200, description: 'Input updated successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Input not found' })
  @ApiResponse({ status: 409, description: 'Input code already exists' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateInputDto: UpdateInputDto,
  ) {
    return this.inputService.update(id, updateInputDto);
  }

  @Delete(':id')
  @RequirePermission('inputs:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Delete input', description: 'Soft delete an input' })
  @ApiParam({ name: 'id', description: 'Input UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 204, description: 'Input deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Input not found' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.inputService.remove(id);
  }
}

