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
import { Res } from '@nestjs/common'                          // add Res
import type { Response } from 'express'                            // add this
import { TaskTemplateService } from './services/task-import-template.service'
import { TaskService } from './task.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { CancelTaskDto } from './dto/cancel-task.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User } from '../user/entities/user.entity';
import { TaskStatus, TaskPriority } from './entities/task.entity';
import { OptionalUUIDPipe } from '../../common/pipes/optional-uuid.pipe';
import { ParseUUIDArrayPipe } from '../../common/pipes/parse-uuid-array.pipe';
import { ParseEnumArrayPipe } from '../../common/pipes/parse-enum-array.pipe';
import { ParseDatePipe } from '../../common/pipes/parse-date.pipe';
import { TaskUploadService } from './services/task-upload.service';
import { CsvParserUtil } from './utils/csv-parser.util';
import { taskUploadProducer } from './queue/task-upload.producer';
import { v4 as uuidv4 } from 'uuid';
import { queueConfig } from '../../config/queue.config';
import { UploadStatusDto } from './dto/upload-csv-response.dto';
import { TaskMetricsResponseDto } from './dto/task-metrics-response.dto';
import { UserService } from '../user/user.service';
import { redisConnection } from '../../config/redis.config';
import { Logger } from '@nestjs/common';
import { SortOrder } from '../../common/constants/sort-order.enum';
import { TASK_SORT_FIELDS } from '../../common/constants/sort-fields.constants';
import { ValidateSortFieldPipe } from '../../common/pipes/validate-sort-field.pipe';
import { RequirePermission } from '../../common/decorators/permissions.decorator';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { TranslatableFields } from '../translation/translatable-fields.decorator';
import {
  TaskMetricsV2Service,
  MetricDimension,
} from './services/task-metrics-v2.service';

@ApiTags('Tasks')
@Controller('tasks')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class TaskController {
  private readonly logger = new Logger(TaskController.name);
  private static readonly DEFAULT_TASK_LIMIT = 10;
  private static readonly FIELD_SUPERVISOR_TASK_LIMIT = 500;

  constructor(
    private readonly taskTemplateService: TaskTemplateService,  
    private readonly taskService: TaskService,
    private readonly taskUploadService: TaskUploadService,
    private readonly userService: UserService,
    private readonly taskMetricsV2Service: TaskMetricsV2Service,
  ) {}

  private getTaskListLimitForUser(user: User, requestedLimit?: string): number {
    const parsedLimit = Number.parseInt(
      requestedLimit ?? String(TaskController.DEFAULT_TASK_LIMIT),
      10,
    );
    const normalizedLimit = Number.isNaN(parsedLimit)
      ? TaskController.DEFAULT_TASK_LIMIT
      : parsedLimit;

    const isFieldSupervisor = [...(user.roles ?? [])].some(
      (role) => role.name === 'field_supervisor',
    );

    if (!isFieldSupervisor) {
      return normalizedLimit;
    }

    return TaskController.FIELD_SUPERVISOR_TASK_LIMIT;
  }

  @Post()
  @RequirePermission('tasks:create')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Create task',
    description: 'Create a new task with assignment and scheduling details',
  })
  @ApiBody({ type: CreateTaskDto })
  @ApiResponse({ status: 201, description: 'Task created successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  create(@Body() createTaskDto: CreateTaskDto, @CurrentUser() user: User) {
    return this.taskService.create(createTaskDto, user);
  }

  @Get()
  @RequirePermission('tasks:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'List all tasks',
    description:
      'Retrieve paginated list of tasks with comprehensive filtering options. Use timelineContextFrom/To to find all tasks that were active during a date range.',
  })
  @ApiQuery({
    name: 'timelineContextFrom',
    required: false,
    description:
      'Timeline window start — include tasks active on or after this date (ISO 8601)',
    example: '2024-03-01',
  })
  @ApiQuery({
    name: 'timelineContextTo',
    required: false,
    description:
      'Timeline window end — include tasks scheduled on or before this date (ISO 8601)',
    example: '2024-03-07',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    isArray: true,
    enum: [
      'TODO',
      'IN_PROGRESS',
      'ON_HOLD',
      'IN_REVIEW',
      'COMPLETED',
      'CANCELLED',
    ],
    description: 'Filter by task status',
  })
  @ApiQuery({
    name: 'priority',
    required: false,
    isArray: true,
    enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'],
    description: 'Filter by task priority',
  })
  @ApiQuery({
    name: 'assigneeId',
    required: false,
    type: [String],
    description: 'Filter by assignee UUID(s)',
  })
  @ApiQuery({
    name: 'farmId',
    required: false,
    type: [String],
    description: 'Filter by farm UUID(s)',
  })
  @ApiQuery({
    name: 'plotId',
    required: false,
    type: [String],
    description: 'Filter by plot UUID(s)',
  })
  @ApiQuery({
    name: 'categoryId',
    required: false,
    type: [String],
    description: 'Filter by category UUID(s)',
  })
  @ApiQuery({
    name: 'cultivationId',
    required: false,
    type: [String],
    description: 'Filter by cultivation UUID(s)',
  })
  @ApiQuery({
    name: 'cropId',
    required: false,
    type: [String],
    description: 'Filter by crop UUID(s)',
  })
  @ApiQuery({
    name: 'cropPlanId',
    required: false,
    type: [String],
    description: 'Filter by crop plan UUID(s)',
  })
  @ApiQuery({
    name: 'createdFrom',
    required: false,
    description: 'Filter by creation date from (ISO 8601)',
  })
  @ApiQuery({
    name: 'createdTo',
    required: false,
    description: 'Filter by creation date to (ISO 8601)',
  })
  @ApiQuery({
    name: 'assignedFrom',
    required: false,
    description: 'Filter by assignment date from (ISO 8601)',
  })
  @ApiQuery({
    name: 'assignedTo',
    required: false,
    description: 'Filter by assignment date to (ISO 8601)',
  })
  @ApiQuery({
    name: 'scheduledFrom',
    required: false,
    description: 'Filter by scheduled date from (ISO 8601)',
  })
  @ApiQuery({
    name: 'scheduledTo',
    required: false,
    description: 'End date for scheduled date range (ISO 8601)',
    example: '2024-12-31',
  })
  @ApiQuery({
    name: 'completedFrom',
    required: false,
    description: 'Filter by completion date from (ISO 8601)',
  })
  @ApiQuery({
    name: 'completedTo',
    required: false,
    description: 'Filter by completion date to (ISO 8601)',
  })
  @ApiQuery({
    name: 'cancelledFrom',
    required: false,
    description: 'Filter by cancellation date from (ISO 8601)',
  })
  @ApiQuery({
    name: 'cancelledTo',
    required: false,
    description: 'Filter by cancellation date to (ISO 8601)',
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
  @ApiQuery({
    name: 'sort',
    required: false,
    enum: TASK_SORT_FIELDS,
    description: 'Field to sort by',
  })
  @ApiQuery({
    name: 'order',
    required: false,
    enum: SortOrder,
    description: 'Sort order (ASC or DESC)',
  })
  @ApiResponse({ status: 200, description: 'Tasks retrieved successfully' })
  @ApiResponse({ status: 400, description: 'Invalid query parameters' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @TranslatableFields(
    'title',
    'description',
    'instructions',
    'cancellationReason',
  )
  findAll(
    @CurrentUser() user: User,
    @Query('timelineContextFrom', ParseDatePipe) timelineContextFrom?: string,
    @Query('timelineContextTo', ParseDatePipe) timelineContextTo?: string,
    @Query(
      'status',
      new ParseEnumArrayPipe([
        'TODO',
        'IN_PROGRESS',
        'ON_HOLD',
        'IN_REVIEW',
        'COMPLETED',
        'CANCELLED',
      ] as const),
    )
    status?: TaskStatus[],
    @Query(
      'priority',
      new ParseEnumArrayPipe(['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const),
    )
    priority?: TaskPriority[],
    @Query('assigneeId', ParseUUIDArrayPipe) assigneeId?: string[],
    @Query('farmId', ParseUUIDArrayPipe) farmId?: string[],
    @Query('plotId', ParseUUIDArrayPipe) plotId?: string[],
    @Query('categoryId', ParseUUIDArrayPipe) categoryId?: string[],
    @Query('cultivationId', ParseUUIDArrayPipe) cultivationId?: string[],
    @Query('cropId', ParseUUIDArrayPipe) cropId?: string[],
    @Query('cropPlanId', ParseUUIDArrayPipe) cropPlanId?: string[],
    @Query('createdFrom', ParseDatePipe) createdFrom?: string,
    @Query('createdTo', ParseDatePipe) createdTo?: string,
    @Query('assignedFrom', ParseDatePipe) assignedFrom?: string,
    @Query('assignedTo', ParseDatePipe) assignedTo?: string,
    @Query('scheduledFrom', ParseDatePipe) scheduledFrom?: string,
    @Query('scheduledTo', ParseDatePipe) scheduledTo?: string,
    @Query('completedFrom', ParseDatePipe) completedFrom?: string,
    @Query('completedTo', ParseDatePipe) completedTo?: string,
    @Query('cancelledFrom', ParseDatePipe) cancelledFrom?: string,
    @Query('cancelledTo', ParseDatePipe) cancelledTo?: string,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
    @Query('sort', new ValidateSortFieldPipe(TASK_SORT_FIELDS)) sort?: string,
    @Query('order') order?: SortOrder,
  ) {
    const resolvedLimit = this.getTaskListLimitForUser(user, limit);

    return this.taskService.findAll(
      {
        timelineContextFrom,
        timelineContextTo,
        status,
        priority,
        assigneeId,
        farmId,
        plotId,
        categoryId,
        cultivationId,
        cropId,
        cropPlanId,
        createdFrom,
        createdTo,
        assignedFrom,
        assignedTo,
        scheduledFrom,
        scheduledTo,
        completedFrom,
        completedTo,
        cancelledFrom,
        cancelledTo,
      },
      parseInt(page),
      resolvedLimit,
      sort,
      order,
    );
  }

  @Get('metrics')
  @RequirePermission('tasks:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get task metrics' })
  @ApiQuery({ name: 'timelineContextFrom', required: false })
  @ApiQuery({ name: 'timelineContextTo', required: false })
  @ApiQuery({ name: 'status', required: false, isArray: true })
  @ApiQuery({ name: 'priority', required: false, isArray: true })
  @ApiQuery({ name: 'assigneeId', required: false, type: [String] })
  @ApiQuery({ name: 'farmId', required: false, type: [String] })
  @ApiQuery({ name: 'plotId', required: false, type: [String] })
  @ApiQuery({ name: 'categoryId', required: false, type: [String] })
  @ApiQuery({ name: 'cultivationId', required: false, type: [String] })
  @ApiQuery({ name: 'cropId', required: false, type: [String] })
  @ApiQuery({ name: 'cropPlanId', required: false, type: [String] })
  @ApiQuery({ name: 'createdFrom', required: false })
  @ApiQuery({ name: 'createdTo', required: false })
  @ApiQuery({ name: 'assignedFrom', required: false })
  @ApiQuery({ name: 'assignedTo', required: false })
  @ApiQuery({ name: 'scheduledFrom', required: false })
  @ApiQuery({ name: 'scheduledTo', required: false })
  @ApiQuery({ name: 'completedFrom', required: false })
  @ApiQuery({ name: 'completedTo', required: false })
  @ApiQuery({ name: 'cancelledFrom', required: false })
  @ApiQuery({ name: 'cancelledTo', required: false })
  @ApiResponse({ status: 200, type: TaskMetricsResponseDto })
  getMetrics(
    @Query('timelineContextFrom', ParseDatePipe) timelineContextFrom?: string,
    @Query('timelineContextTo', ParseDatePipe) timelineContextTo?: string,
    @Query(
      'status',
      new ParseEnumArrayPipe([
        'TODO',
        'IN_PROGRESS',
        'ON_HOLD',
        'IN_REVIEW',
        'COMPLETED',
        'CANCELLED',
      ] as const),
    )
    status?: TaskStatus[],
    @Query(
      'priority',
      new ParseEnumArrayPipe(['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const),
    )
    priority?: TaskPriority[],
    @Query('assigneeId', ParseUUIDArrayPipe) assigneeId?: string[],
    @Query('farmId', ParseUUIDArrayPipe) farmId?: string[],
    @Query('plotId', ParseUUIDArrayPipe) plotId?: string[],
    @Query('categoryId', ParseUUIDArrayPipe) categoryId?: string[],
    @Query('cultivationId', ParseUUIDArrayPipe) cultivationId?: string[],
    @Query('cropId', ParseUUIDArrayPipe) cropId?: string[],
    @Query('cropPlanId', ParseUUIDArrayPipe) cropPlanId?: string[],
    @Query('createdFrom', ParseDatePipe) createdFrom?: string,
    @Query('createdTo', ParseDatePipe) createdTo?: string,
    @Query('assignedFrom', ParseDatePipe) assignedFrom?: string,
    @Query('assignedTo', ParseDatePipe) assignedTo?: string,
    @Query('scheduledFrom', ParseDatePipe) scheduledFrom?: string,
    @Query('scheduledTo', ParseDatePipe) scheduledTo?: string,
    @Query('completedFrom', ParseDatePipe) completedFrom?: string,
    @Query('completedTo', ParseDatePipe) completedTo?: string,
    @Query('cancelledFrom', ParseDatePipe) cancelledFrom?: string,
    @Query('cancelledTo', ParseDatePipe) cancelledTo?: string,
  ) {
    return this.taskService.getMetrics({
      timelineContextFrom,
      timelineContextTo,
      status,
      priority,
      assigneeId,
      farmId,
      plotId,
      categoryId,
      cultivationId,
      cropId,
      cropPlanId,
      createdFrom,
      createdTo,
      assignedFrom,
      assignedTo,
      scheduledFrom,
      scheduledTo,
      completedFrom,
      completedTo,
      cancelledFrom,
      cancelledTo,
    });
  }

  @Get('my-tasks')
  @RequirePermission('tasks:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get my tasks',
    description:
      'Retrieve tasks assigned to the current user with filtering options. Use timelineContextFrom/To to find all tasks that were active during a date range.',
  })
  @ApiQuery({
    name: 'timelineContextFrom',
    required: false,
    description: 'Timeline window start (ISO 8601)',
    example: '2024-03-01',
  })
  @ApiQuery({
    name: 'timelineContextTo',
    required: false,
    description: 'Timeline window end (ISO 8601)',
    example: '2024-03-07',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    isArray: true,
    enum: [
      'TODO',
      'IN_PROGRESS',
      'ON_HOLD',
      'IN_REVIEW',
      'COMPLETED',
      'CANCELLED',
    ],
  })
  @ApiQuery({
    name: 'priority',
    required: false,
    isArray: true,
    enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'],
  })
  @ApiQuery({ name: 'farmId', required: false, type: [String] })
  @ApiQuery({ name: 'plotId', required: false, type: [String] })
  @ApiQuery({ name: 'categoryId', required: false, type: [String] })
  @ApiQuery({ name: 'cultivationId', required: false, type: [String] })
  @ApiQuery({ name: 'cropId', required: false, type: [String] })
  @ApiQuery({ name: 'cropPlanId', required: false, type: [String] })
  @ApiQuery({ name: 'createdFrom', required: false })
  @ApiQuery({ name: 'createdTo', required: false })
  @ApiQuery({ name: 'assignedFrom', required: false })
  @ApiQuery({ name: 'assignedTo', required: false })
  @ApiQuery({ name: 'scheduledFrom', required: false })
  @ApiQuery({ name: 'scheduledTo', required: false })
  @ApiQuery({ name: 'completedFrom', required: false })
  @ApiQuery({ name: 'completedTo', required: false })
  @ApiQuery({ name: 'cancelledFrom', required: false })
  @ApiQuery({ name: 'cancelledTo', required: false })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 10 })
  @ApiQuery({
    name: 'sort',
    required: false,
    enum: TASK_SORT_FIELDS,
    description: 'Field to sort by',
  })
  @ApiQuery({
    name: 'order',
    required: false,
    enum: SortOrder,
    description: 'Sort order (ASC or DESC)',
  })
  @ApiResponse({ status: 200, description: 'My tasks retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @TranslatableFields(
    'title',
    'description',
    'instructions',
    'cancellationReason',
  )
  findMyTasks(
    @CurrentUser() user: User,
    @Query('timelineContextFrom', ParseDatePipe) timelineContextFrom?: string,
    @Query('timelineContextTo', ParseDatePipe) timelineContextTo?: string,
    @Query(
      'status',
      new ParseEnumArrayPipe([
        'TODO',
        'IN_PROGRESS',
        'ON_HOLD',
        'IN_REVIEW',
        'COMPLETED',
        'CANCELLED',
      ] as const),
    )
    status?: TaskStatus[],
    @Query(
      'priority',
      new ParseEnumArrayPipe(['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const),
    )
    priority?: TaskPriority[],
    @Query('farmId', ParseUUIDArrayPipe) farmId?: string[],
    @Query('plotId', ParseUUIDArrayPipe) plotId?: string[],
    @Query('categoryId', ParseUUIDArrayPipe) categoryId?: string[],
    @Query('cultivationId', ParseUUIDArrayPipe) cultivationId?: string[],
    @Query('cropId', ParseUUIDArrayPipe) cropId?: string[],
    @Query('cropPlanId', ParseUUIDArrayPipe) cropPlanId?: string[],
    @Query('createdFrom', ParseDatePipe) createdFrom?: string,
    @Query('createdTo', ParseDatePipe) createdTo?: string,
    @Query('assignedFrom', ParseDatePipe) assignedFrom?: string,
    @Query('assignedTo', ParseDatePipe) assignedTo?: string,
    @Query('scheduledFrom', ParseDatePipe) scheduledFrom?: string,
    @Query('scheduledTo', ParseDatePipe) scheduledTo?: string,
    @Query('completedFrom', ParseDatePipe) completedFrom?: string,
    @Query('completedTo', ParseDatePipe) completedTo?: string,
    @Query('cancelledFrom', ParseDatePipe) cancelledFrom?: string,
    @Query('cancelledTo', ParseDatePipe) cancelledTo?: string,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
    @Query('sort', new ValidateSortFieldPipe(TASK_SORT_FIELDS)) sort?: string,
    @Query('order') order?: SortOrder,
  ) {
    return this.taskService.findMyTasks(
      user,
      {
        timelineContextFrom,
        timelineContextTo,
        status,
        priority,
        farmId,
        plotId,
        categoryId,
        cultivationId,
        cropId,
        cropPlanId,
        createdFrom,
        createdTo,
        assignedFrom,
        assignedTo,
        scheduledFrom,
        scheduledTo,
        completedFrom,
        completedTo,
        cancelledFrom,
        cancelledTo,
      },
      parseInt(page),
      parseInt(limit),
      sort,
      order,
    );
  }
  @Get('import-template')
  @RequirePermission('tasks:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Download the task import .xlsx template' })
  @ApiResponse({ status: 200, description: 'Returns an .xlsx file' })
  async downloadImportTemplate(@Res() res: Response): Promise<void> {
    const buffer = await this.taskTemplateService.generateTemplate()
    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="task-import-template.xlsx"',
      'Content-Length': buffer.length,
      'X-Content-Type-Options': 'nosniff',
    })
    res.end(buffer)
  }

  @Get('my-tasks/metrics')
  @RequirePermission('tasks:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get my tasks metrics' })
  @ApiQuery({ name: 'timelineContextFrom', required: false })
  @ApiQuery({ name: 'timelineContextTo', required: false })
  @ApiQuery({ name: 'status', required: false, isArray: true })
  @ApiQuery({ name: 'priority', required: false, isArray: true })
  @ApiQuery({ name: 'farmId', required: false, type: [String] })
  @ApiQuery({ name: 'plotId', required: false, type: [String] })
  @ApiQuery({ name: 'categoryId', required: false, type: [String] })
  @ApiQuery({ name: 'cultivationId', required: false, type: [String] })
  @ApiQuery({ name: 'cropId', required: false, type: [String] })
  @ApiQuery({ name: 'cropPlanId', required: false, type: [String] })
  @ApiQuery({ name: 'createdFrom', required: false })
  @ApiQuery({ name: 'createdTo', required: false })
  @ApiQuery({ name: 'assignedFrom', required: false })
  @ApiQuery({ name: 'assignedTo', required: false })
  @ApiQuery({ name: 'scheduledFrom', required: false })
  @ApiQuery({ name: 'scheduledTo', required: false })
  @ApiQuery({ name: 'completedFrom', required: false })
  @ApiQuery({ name: 'completedTo', required: false })
  @ApiQuery({ name: 'cancelledFrom', required: false })
  @ApiQuery({ name: 'cancelledTo', required: false })
  @ApiResponse({ status: 200, type: TaskMetricsResponseDto })
  getMyTasksMetrics(
    @CurrentUser() user: User,
    @Query('timelineContextFrom', ParseDatePipe) timelineContextFrom?: string,
    @Query('timelineContextTo', ParseDatePipe) timelineContextTo?: string,
    @Query(
      'status',
      new ParseEnumArrayPipe([
        'TODO',
        'IN_PROGRESS',
        'ON_HOLD',
        'IN_REVIEW',
        'COMPLETED',
        'CANCELLED',
      ] as const),
    )
    status?: TaskStatus[],
    @Query(
      'priority',
      new ParseEnumArrayPipe(['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const),
    )
    priority?: TaskPriority[],
    @Query('farmId', ParseUUIDArrayPipe) farmId?: string[],
    @Query('plotId', ParseUUIDArrayPipe) plotId?: string[],
    @Query('categoryId', ParseUUIDArrayPipe) categoryId?: string[],
    @Query('cultivationId', ParseUUIDArrayPipe) cultivationId?: string[],
    @Query('cropId', ParseUUIDArrayPipe) cropId?: string[],
    @Query('cropPlanId', ParseUUIDArrayPipe) cropPlanId?: string[],
    @Query('createdFrom', ParseDatePipe) createdFrom?: string,
    @Query('createdTo', ParseDatePipe) createdTo?: string,
    @Query('assignedFrom', ParseDatePipe) assignedFrom?: string,
    @Query('assignedTo', ParseDatePipe) assignedTo?: string,
    @Query('scheduledFrom', ParseDatePipe) scheduledFrom?: string,
    @Query('scheduledTo', ParseDatePipe) scheduledTo?: string,
    @Query('completedFrom', ParseDatePipe) completedFrom?: string,
    @Query('completedTo', ParseDatePipe) completedTo?: string,
    @Query('cancelledFrom', ParseDatePipe) cancelledFrom?: string,
    @Query('cancelledTo', ParseDatePipe) cancelledTo?: string,
  ) {
    return this.taskService.getMyTasksMetrics(user, {
      timelineContextFrom,
      timelineContextTo,
      status,
      priority,
      farmId,
      plotId,
      categoryId,
      cultivationId,
      cropId,
      cropPlanId,
      createdFrom,
      createdTo,
      assignedFrom,
      assignedTo,
      scheduledFrom,
      scheduledTo,
      completedFrom,
      completedTo,
      cancelledFrom,
      cancelledTo,
    });
  }

  @Get(':id')
  @RequirePermission('tasks:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get task by ID',
    description: 'Retrieve detailed information about a specific task',
  })
  @ApiParam({ name: 'id', description: 'Task UUID' })
  @ApiResponse({ status: 200, description: 'Task retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @TranslatableFields(
    'title',
    'description',
    'instructions',
    'cancellationReason',
  )
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.taskService.findOne(id);
  }

  @Patch(':id')
  @RequirePermission('tasks:update')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Update task',
    description:
      'Update task details including status, assignment, and scheduling',
  })
  @ApiParam({ name: 'id', description: 'Task UUID' })
  @ApiBody({ type: UpdateTaskDto })
  @ApiResponse({ status: 200, description: 'Task updated successfully' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateTaskDto: UpdateTaskDto,
    @CurrentUser() user?: User,
  ) {
    return this.taskService.update(id, updateTaskDto, user?.id);
  }

  @Get(':id/activities')
  @RequirePermission('activities:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get task activities',
    description: 'Retrieve all activities associated with a specific task',
  })
  @ApiParam({ name: 'id', description: 'Task UUID' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 10 })
  @ApiResponse({
    status: 200,
    description: 'Task activities retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Task not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  getTaskActivities(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
  ) {
    return this.taskService.getTaskActivities(
      id,
      parseInt(page),
      parseInt(limit),
    );
  }

  @Delete(':id')
  @RequirePermission('tasks:delete')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Delete task',
    description: 'Soft delete a task (marks as deleted)',
  })
  @ApiParam({ name: 'id', description: 'Task UUID' })
  @ApiResponse({ status: 200, description: 'Task deleted successfully' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user?: User) {
    return this.taskService.remove(id, user?.id);
  }

  @Post('upload-csv')
  @RequirePermission('tasks:upload_csv')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Upload tasks file',
    description:
      'Bulk upload tasks via CSV or Excel file. Required columns: Farm, Task Category, Assignee, Scheduled Date. Optional columns: Crop, Plot, Description, Instructions, Priority. Scheduled Date supports YYYY-MM-DD and DD/MM/YYYY. Assigned date is not an upload field—it is set automatically when each task is created. Supports batch processing with validation and error reporting. Max file size: 10MB',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description:
            'CSV/XLSX/XLS file containing tasks. Must include required columns: Farm, Task Category, Assignee, Scheduled Date. Optional columns: Crop, Plot, Description, Instructions, Priority. Scheduled Date supports YYYY-MM-DD and DD/MM/YYYY. Assigned date is auto-generated on task creation.',
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'CSV upload initiated successfully',
    schema: {
      example: {
        uploadId: '123e4567-e89b-12d3-a456-426614174000',
        message: 'Task file upload is being processed',
        totalRecords: 150,
        validationErrors: [],
        s3Key: 'uploads/tasks/2024-01-01/file.xlsx',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid CSV format or validation errors',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 10 * 1024 * 1024, // 10MB limit
        files: 1,
      },
    }),
  )


  async uploadCsv(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: User,
  ) {
    if (!file) {
      throw new BadRequestException('Upload file is required');
    }

    // Validate file type
    const allowedMimeTypes = [
      'text/csv',
      'application/vnd.ms-excel',
      'text/plain',
      'application/csv',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ];
    const lowerCaseName = file.originalname.toLowerCase();
    const fileExtension =
      lowerCaseName.endsWith('.csv') ||
      lowerCaseName.endsWith('.xlsx') ||
      lowerCaseName.endsWith('.xls');
    if (!allowedMimeTypes.includes(file.mimetype) && !fileExtension) {
      throw new BadRequestException(
        `Only CSV, XLSX, and XLS files are allowed. Received: ${file.mimetype}`,
      );
    }

    // Validate headers
    const headerValidation = CsvParserUtil.validateHeaders(
      file.buffer,
      file.originalname,
    );
    if (!headerValidation.valid) {
      throw new BadRequestException(
        `Missing required columns: ${headerValidation.missingColumns.join(', ')}`,
      );
    }

    // Upload to S3 for audit trail
    let s3Key: string | null = null;
    try {
      s3Key = await this.taskUploadService.uploadFileToS3(file, user.username);
    } catch (error) {
      // Log but don't fail - S3 upload is for audit only
      this.logger.warn(
        'Failed to upload to S3, continuing without audit trail',
        error instanceof Error ? error.stack : String(error),
      );
    }

    // Parse upload file
    const records = await CsvParserUtil.parseFile(
      file.buffer,
      file.originalname,
    );

    if (records.length === 0) {
      throw new BadRequestException('Upload file is empty');
    }

    // Validate records (format validation)
    const formatValidation = await CsvParserUtil.validateRecords(records);

    // Validate entities exist in database
    const entityValidation = await this.taskUploadService.validateEntities(
      formatValidation.valid,
    );

    // Combine validation errors
    const allErrors = [...formatValidation.errors, ...entityValidation.errors];

    // Generate upload ID
    const uploadId = uuidv4();

    // Initialize upload status in Redis with all errors
    await this.taskUploadService.initializeUpload(
      uploadId,
      entityValidation.valid.length,
      file.originalname,
      user.id,
    );

    // Store initial errors
    if (allErrors.length > 0) {
      const status = await this.taskUploadService.getUploadStatus(uploadId);
      if (status) {
        status.errors = allErrors;
        await redisConnection.setex(
          `task-upload:${uploadId}`,
          3600,
          JSON.stringify(status),
        );
      }
    }

    // Split into batches and queue
    const batches = CsvParserUtil.splitIntoBatches(
      entityValidation.valid,
      queueConfig.taskUpload.batchSize,
    );

    for (let i = 0; i < batches.length; i++) {
      const batchStartRow = i * queueConfig.taskUpload.batchSize;
      await taskUploadProducer.addBatchToQueue({
        uploadId,
        batch: batches[i],
        batchIndex: i,
        totalBatches: batches.length,
        userId: user.id,
        fileName: file.originalname,
        batchStartRow,
      });
    }

    return {
      uploadId,
      message: 'Task file upload is being processed',
      totalRecords: entityValidation.valid.length,
      validationErrors: allErrors,
      s3Key,
    };
  }

  @Get('upload-status/:uploadId')
  @RequirePermission('tasks:upload_csv')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get CSV upload status',
    description: 'Check the processing status of a CSV upload by upload ID',
  })
  @ApiParam({
    name: 'uploadId',
    description: 'Upload UUID from CSV upload response',
  })
  @ApiResponse({
    status: 200,
    description: 'Upload status retrieved successfully',
    type: UploadStatusDto,
  })
  @ApiResponse({ status: 400, description: 'Upload not found or expired' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getUploadStatus(
    @Param('uploadId', ParseUUIDPipe) uploadId: string,
  ): Promise<UploadStatusDto> {
    const status = await this.taskUploadService.getUploadStatus(uploadId);

    if (!status) {
      throw new BadRequestException('Upload not found or expired');
    }

    return status;
  }

  @Post(':id/start')
  @RequirePermission('tasks:update')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Start task',
    description:
      'Transition task from TODO to IN_PROGRESS status. Auto-sets startedAt timestamp.',
  })
  @ApiParam({
    name: 'id',
    description: 'Task UUID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiResponse({ status: 200, description: 'Task started successfully' })
  @ApiResponse({
    status: 400,
    description: 'Invalid status transition - task must be in TODO status',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  startTask(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user?: User,
  ) {
    return this.taskService.startTask(id, user?.id);
  }

  @Post(':id/complete')
  @RequirePermission('tasks:update')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Complete task',
    description:
      'Transition task from IN_PROGRESS to COMPLETED status. Auto-sets completedAt timestamp.',
  })
  @ApiParam({
    name: 'id',
    description: 'Task UUID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiResponse({ status: 200, description: 'Task completed successfully' })
  @ApiResponse({
    status: 400,
    description:
      'Invalid status transition - task must be in IN_PROGRESS status',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  completeTask(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user?: User,
  ) {
    return this.taskService.completeTask(id, user?.id);
  }

  @Post(':id/cancel')
  @RequirePermission('tasks:update')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Cancel task',
    description:
      'Transition task from TODO or IN_PROGRESS to CANCELLED status. Auto-sets cancelledAt timestamp and optional cancellation reason.',
  })
  @ApiParam({
    name: 'id',
    description: 'Task UUID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiBody({ type: CancelTaskDto, required: false })
  @ApiResponse({ status: 200, description: 'Task cancelled successfully' })
  @ApiResponse({
    status: 400,
    description:
      'Invalid status transition - task must be in TODO or IN_PROGRESS status',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Task not found' })
  cancelTask(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() cancelTaskDto: CancelTaskDto,
    @CurrentUser() user?: User,
  ) {
    return this.taskService.cancelTask(
      id,
      cancelTaskDto.cancellationReason,
      user?.id,
    );
  }

  // -------------------------------------------------------------------------
  // v2 metrics — dynamic groupBy
  // -------------------------------------------------------------------------

  @Get('v2/metrics')
  @RequirePermission('tasks:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: '[v2] Dynamic task metrics',
    description:
      'Returns status counts grouped by up to 3 dimensions (farm, category, status, plot, crop). ' +
      'All existing filter params are supported. Includes timeRangeMetrics when timelineContextFrom/To are supplied.',
  })
  @ApiQuery({
    name: 'groupBy',
    required: false,
    isArray: true,
    enum: ['farm', 'category', 'status', 'plot', 'crop'],
    description: 'Dimensions to group by (up to 3)',
  })
  @ApiQuery({
    name: 'breakdown',
    required: false,
    type: Boolean,
    description:
      'When true, each status entry includes a priority breakdown (default: false)',
  })
  @ApiQuery({ name: 'timelineContextFrom', required: false })
  @ApiQuery({ name: 'timelineContextTo', required: false })
  @ApiQuery({ name: 'status', required: false, isArray: true })
  @ApiQuery({ name: 'priority', required: false, isArray: true })
  @ApiQuery({ name: 'farmId', required: false, type: [String] })
  @ApiQuery({ name: 'plotId', required: false, type: [String] })
  @ApiQuery({ name: 'categoryId', required: false, type: [String] })
  @ApiQuery({ name: 'cultivationId', required: false, type: [String] })
  @ApiQuery({ name: 'cropId', required: false, type: [String] })
  @ApiQuery({ name: 'cropPlanId', required: false, type: [String] })
  @ApiQuery({ name: 'createdFrom', required: false })
  @ApiQuery({ name: 'createdTo', required: false })
  @ApiQuery({ name: 'assignedFrom', required: false })
  @ApiQuery({ name: 'assignedTo', required: false })
  @ApiQuery({ name: 'scheduledFrom', required: false })
  @ApiQuery({ name: 'scheduledTo', required: false })
  @ApiQuery({ name: 'completedFrom', required: false })
  @ApiQuery({ name: 'completedTo', required: false })
  @ApiQuery({ name: 'cancelledFrom', required: false })
  @ApiQuery({ name: 'cancelledTo', required: false })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Max grouped rows (default 200)',
  })
  @ApiQuery({
    name: 'offset',
    required: false,
    description: 'Offset for grouped rows (default 0)',
  })
  @ApiResponse({ status: 200, description: 'Dynamic metrics result' })
  getMetricsV2(
    @Query('groupBy') groupByRaw?: string | string[],
    @Query('breakdown') breakdownRaw?: string,
    @Query('timelineContextFrom', ParseDatePipe) timelineContextFrom?: string,
    @Query('timelineContextTo', ParseDatePipe) timelineContextTo?: string,
    @Query(
      'status',
      new ParseEnumArrayPipe([
        'TODO',
        'IN_PROGRESS',
        'ON_HOLD',
        'IN_REVIEW',
        'COMPLETED',
        'CANCELLED',
      ] as const),
    )
    status?: TaskStatus[],
    @Query(
      'priority',
      new ParseEnumArrayPipe(['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const),
    )
    priority?: TaskPriority[],
    @Query('farmId', ParseUUIDArrayPipe) farmId?: string[],
    @Query('plotId', ParseUUIDArrayPipe) plotId?: string[],
    @Query('categoryId', ParseUUIDArrayPipe) categoryId?: string[],
    @Query('cultivationId', ParseUUIDArrayPipe) cultivationId?: string[],
    @Query('cropId', ParseUUIDArrayPipe) cropId?: string[],
    @Query('cropPlanId', ParseUUIDArrayPipe) cropPlanId?: string[],
    @Query('createdFrom', ParseDatePipe) createdFrom?: string,
    @Query('createdTo', ParseDatePipe) createdTo?: string,
    @Query('assignedFrom', ParseDatePipe) assignedFrom?: string,
    @Query('assignedTo', ParseDatePipe) assignedTo?: string,
    @Query('scheduledFrom', ParseDatePipe) scheduledFrom?: string,
    @Query('scheduledTo', ParseDatePipe) scheduledTo?: string,
    @Query('completedFrom', ParseDatePipe) completedFrom?: string,
    @Query('completedTo', ParseDatePipe) completedTo?: string,
    @Query('cancelledFrom', ParseDatePipe) cancelledFrom?: string,
    @Query('cancelledTo', ParseDatePipe) cancelledTo?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    const groupBy = (
      Array.isArray(groupByRaw) ? groupByRaw : groupByRaw ? [groupByRaw] : []
    ) as MetricDimension[];

    return this.taskMetricsV2Service.getMetrics({
      groupBy,
      breakdown: breakdownRaw === 'true',
      timelineContextFrom,
      timelineContextTo,
      status,
      priority,
      farmId,
      plotId,
      categoryId,
      cultivationId,
      cropId,
      cropPlanId,
      createdFrom,
      createdTo,
      assignedFrom,
      assignedTo,
      scheduledFrom,
      scheduledTo,
      completedFrom,
      completedTo,
      cancelledFrom,
      cancelledTo,
      limit: limit ? parseInt(limit, 10) : undefined,
      offset: offset ? parseInt(offset, 10) : undefined,
    });
  }

  @Get('v2/my-tasks/metrics')
  @RequirePermission('tasks:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: '[v2] Dynamic metrics for my tasks',
    description:
      "Same as GET /tasks/v2/metrics but scoped to the authenticated user's assigned tasks.",
  })
  @ApiQuery({
    name: 'groupBy',
    required: false,
    isArray: true,
    enum: ['farm', 'category', 'status', 'plot', 'crop'],
  })
  @ApiQuery({
    name: 'breakdown',
    required: false,
    type: Boolean,
    description:
      'When true, each status entry includes a priority breakdown (default: false)',
  })
  @ApiQuery({ name: 'timelineContextFrom', required: false })
  @ApiQuery({ name: 'timelineContextTo', required: false })
  @ApiQuery({ name: 'status', required: false, isArray: true })
  @ApiQuery({ name: 'priority', required: false, isArray: true })
  @ApiQuery({ name: 'farmId', required: false, type: [String] })
  @ApiQuery({ name: 'plotId', required: false, type: [String] })
  @ApiQuery({ name: 'categoryId', required: false, type: [String] })
  @ApiQuery({ name: 'scheduledFrom', required: false })
  @ApiQuery({ name: 'scheduledTo', required: false })
  @ApiQuery({ name: 'completedFrom', required: false })
  @ApiQuery({ name: 'completedTo', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'offset', required: false })
  @ApiResponse({ status: 200, description: 'Dynamic my-tasks metrics result' })
  getMyTasksMetricsV2(
    @CurrentUser() user: User,
    @Query('groupBy') groupByRaw?: string | string[],
    @Query('breakdown') breakdownRaw?: string,
    @Query('timelineContextFrom', ParseDatePipe) timelineContextFrom?: string,
    @Query('timelineContextTo', ParseDatePipe) timelineContextTo?: string,
    @Query(
      'status',
      new ParseEnumArrayPipe([
        'TODO',
        'IN_PROGRESS',
        'ON_HOLD',
        'IN_REVIEW',
        'COMPLETED',
        'CANCELLED',
      ] as const),
    )
    status?: TaskStatus[],
    @Query(
      'priority',
      new ParseEnumArrayPipe(['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const),
    )
    priority?: TaskPriority[],
    @Query('farmId', ParseUUIDArrayPipe) farmId?: string[],
    @Query('plotId', ParseUUIDArrayPipe) plotId?: string[],
    @Query('categoryId', ParseUUIDArrayPipe) categoryId?: string[],
    @Query('scheduledFrom', ParseDatePipe) scheduledFrom?: string,
    @Query('scheduledTo', ParseDatePipe) scheduledTo?: string,
    @Query('completedFrom', ParseDatePipe) completedFrom?: string,
    @Query('completedTo', ParseDatePipe) completedTo?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    const groupBy = (
      Array.isArray(groupByRaw) ? groupByRaw : groupByRaw ? [groupByRaw] : []
    ) as MetricDimension[];

    return this.taskMetricsV2Service.getMetrics(
      {
        groupBy,
        breakdown: breakdownRaw === 'true',
        timelineContextFrom,
        timelineContextTo,
        status,
        priority,
        farmId,
        plotId,
        categoryId,
        scheduledFrom,
        scheduledTo,
        completedFrom,
        completedTo,
        limit: limit ? parseInt(limit, 10) : undefined,
        offset: offset ? parseInt(offset, 10) : undefined,
      },
      user.id,
    );
  }
}
