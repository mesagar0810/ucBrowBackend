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
import { TaskCategoryService } from './task-category.service';
import { CreateTaskCategoryDto } from './dto/create-task-category.dto';
import { UpdateTaskCategoryDto } from './dto/update-task-category.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermission } from '../../common/decorators/permissions.decorator';
import { TranslatableFields } from '../translation/translatable-fields.decorator';

@ApiTags('Task Categories')
@Controller('task-categories')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class TaskCategoryController {
  constructor(private readonly taskCategoryService: TaskCategoryService) {}

  @Post()
  @RequirePermission('task-categories:create')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Create new task category', description: 'Create a new task category with required entities configuration' })
  @ApiBody({ type: CreateTaskCategoryDto })
  @ApiResponse({ status: 201, description: 'Task category created successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  create(@Body() createTaskCategoryDto: CreateTaskCategoryDto) {
    return this.taskCategoryService.create(createTaskCategoryDto);
  }

  @Get()
  @RequirePermission('task-categories:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'List all task categories', description: 'Get paginated list of all task categories' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page', example: 10 })
  @ApiQuery({ name: 'q', required: false, description: 'Search by category name' })
  @ApiResponse({ status: 200, description: 'Task categories retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @TranslatableFields('name', 'description')
  findAll(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
    @Query('q') q?: string,
  ) {
    return this.taskCategoryService.findAll(parseInt(page), parseInt(limit), q?.trim() || undefined);
  }

  @Get(':id')
  @RequirePermission('task-categories:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get task category by ID', description: 'Retrieve task category details by UUID' })
  @ApiParam({ name: 'id', description: 'Task category UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 200, description: 'Task category found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Task category not found' })
  @TranslatableFields('name', 'description')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.taskCategoryService.findOne(id);
  }

  @Patch(':id')
  @RequirePermission('task-categories:update')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update task category', description: 'Update task category details including name, description, and required entities' })
  @ApiParam({ name: 'id', description: 'Task category UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiBody({ type: UpdateTaskCategoryDto })
  @ApiResponse({ status: 200, description: 'Task category updated successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Task category not found' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateTaskCategoryDto: UpdateTaskCategoryDto,
  ) {
    return this.taskCategoryService.update(id, updateTaskCategoryDto);
  }

  @Delete(':id')
  @RequirePermission('task-categories:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Delete task category', description: 'Soft delete a task category' })
  @ApiParam({ name: 'id', description: 'Task category UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 204, description: 'Task category deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Task category not found' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.taskCategoryService.remove(id);
  }
}
