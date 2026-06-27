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
import { ActivityService } from './activity.service';
import { CreateActivityDto } from './dto/create-activity.dto';
import { UpdateActivityDto } from './dto/update-activity.dto';
import { CreateActivityAttachmentDto } from './dto/create-activity-attachment.dto';
import { ActivityAttachmentService } from './services/activity-attachment.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OptionalUUIDPipe } from '../../common/pipes/optional-uuid.pipe';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User } from '../user/entities/user.entity';
import { ParseUUIDArrayPipe } from '../../common/pipes/parse-uuid-array.pipe';
import { ParseDatePipe } from '../../common/pipes/parse-date.pipe';
import { ParseEnumArrayPipe } from '../../common/pipes/parse-enum-array.pipe';
import { SortOrder } from '../../common/constants/sort-order.enum';
import { ACTIVITY_SORT_FIELDS } from '../../common/constants/sort-fields.constants';
import { ValidateSortFieldPipe } from '../../common/pipes/validate-sort-field.pipe';
import { TaskStatus } from '../task/entities/task.entity';
import { RequirePermission } from '../../common/decorators/permissions.decorator';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { TranslatableFields } from '../translation/translatable-fields.decorator';

@ApiTags('Activities')
@Controller('activities')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ActivityController {
  constructor(
    private readonly activityService: ActivityService,
    private readonly attachmentService: ActivityAttachmentService,
  ) { }

  @Post()
  @RequirePermission('activities:create')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Create activity', description: 'Create a new farm activity with details about execution, resources, and location' })
  @ApiBody({ type: CreateActivityDto })
  @ApiResponse({ status: 201, description: 'Activity created successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  create(
    @Body() createActivityDto: CreateActivityDto,
    @CurrentUser() user?: User,
  ) {
    return this.activityService.create(createActivityDto, user?.id);
  }

  @Get()
  @RequirePermission('activities:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'List activities', description: 'Retrieve paginated list of activities with filtering options' })
  @ApiQuery({ name: 'taskId', required: false, type: [String], description: 'Filter by task UUID(s)' })
  @ApiQuery({ name: 'farmId', required: false, type: [String], description: 'Filter by farm UUID(s)' })
  @ApiQuery({ name: 'plotId', required: false, type: [String], description: 'Filter by plot UUID(s)' })
  @ApiQuery({ name: 'cropPlanId', required: false, type: [String], description: 'Filter by crop plan UUID(s)' })
  @ApiQuery({ name: 'cultivationId', required: false, type: [String], description: 'Filter by cultivation UUID(s)' })
  @ApiQuery({ name: 'executorId', required: false, type: [String], description: 'Filter by executor UUID(s)' })
  @ApiQuery({ name: 'status', required: false, isArray: true, enum: ['TODO', 'IN_PROGRESS', 'ON_HOLD', 'IN_REVIEW', 'COMPLETED', 'CANCELLED'], description: 'Filter by activity status' })
  @ApiQuery({ name: 'createdFrom', required: false, description: 'Filter by creation date from (ISO 8601)' })
  @ApiQuery({ name: 'createdTo', required: false, description: 'Filter by creation date to (ISO 8601)' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 10 })
  @ApiQuery({ name: 'sort', required: false, enum: ACTIVITY_SORT_FIELDS, description: 'Field to sort by' })
  @ApiQuery({ name: 'order', required: false, enum: SortOrder, description: 'Sort order' })
  @ApiResponse({ status: 200, description: 'Activities retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @TranslatableFields('description')
  findAll(
    @Query('taskId', ParseUUIDArrayPipe) taskId?: string[],
    @Query('farmId', ParseUUIDArrayPipe) farmId?: string[],
    @Query('plotId', ParseUUIDArrayPipe) plotId?: string[],
    @Query('cropPlanId', ParseUUIDArrayPipe) cropPlanId?: string[],
    @Query('cultivationId', ParseUUIDArrayPipe) cultivationId?: string[],
    @Query('executorId', ParseUUIDArrayPipe) executorId?: string[],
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
    @Query('createdFrom', ParseDatePipe) createdFrom?: string,
    @Query('createdTo', ParseDatePipe) createdTo?: string,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
    @Query('sort', new ValidateSortFieldPipe(ACTIVITY_SORT_FIELDS)) sort?: string,
    @Query('order') order?: SortOrder,
  ) {
    return this.activityService.findAll(
      taskId,
      farmId,
      plotId,
      cropPlanId,
      cultivationId,
      executorId,
      status,
      createdFrom,
      createdTo,
      parseInt(page),
      parseInt(limit),
      sort,
      order,
    );
  }

  @Get(':id')
  @RequirePermission('activities:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get activity by ID', description: 'Retrieve detailed information about a specific activity' })
  @ApiParam({ name: 'id', description: 'Activity UUID' })
  @ApiResponse({ status: 200, description: 'Activity retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Activity not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @TranslatableFields('description')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.activityService.findOne(id);
  }

  @Patch(':id')
  @RequirePermission('activities:update')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update activity', description: 'Update activity details' })
  @ApiParam({ name: 'id', description: 'Activity UUID' })
  @ApiBody({ type: UpdateActivityDto })
  @ApiResponse({ status: 200, description: 'Activity updated successfully' })
  @ApiResponse({ status: 404, description: 'Activity not found' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateActivityDto: UpdateActivityDto,
    @CurrentUser() user?: User,
  ) {
    return this.activityService.update(id, updateActivityDto, user?.id);
  }

  @Delete(':id')
  @RequirePermission('activities:delete')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Delete activity', description: 'Soft delete an activity' })
  @ApiParam({ name: 'id', description: 'Activity UUID' })
  @ApiResponse({ status: 200, description: 'Activity deleted successfully' })
  @ApiResponse({ status: 404, description: 'Activity not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user?: User) {
    return this.activityService.remove(id, user?.id);
  }

  @Post(':id/attachments')
  @RequirePermission('activities:update')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Add attachment to activity',
    description: 'Add a file attachment to an activity. Frontend can use either direct upload or presigned URL to upload files.',
  })
  @ApiParam({ name: 'id', description: 'Activity UUID' })
  @ApiBody({ type: CreateActivityAttachmentDto })
  @ApiResponse({ status: 201, description: 'Attachment added successfully' })
  @ApiResponse({ status: 404, description: 'Activity not found' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  addAttachment(
    @Param('id', ParseUUIDPipe) activityId: string,
    @Body() createDto: CreateActivityAttachmentDto,
    @CurrentUser() user?: User,
  ) {
    return this.attachmentService.create(activityId, createDto, user?.id);
  }

  @Get(':id/attachments')
  @RequirePermission('activities:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get activity attachments',
    description: 'Retrieve all attachments for an activity',
  })
  @ApiParam({ name: 'id', description: 'Activity UUID' })
  @ApiResponse({ status: 200, description: 'Attachments retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Activity not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  getAttachments(@Param('id', ParseUUIDPipe) activityId: string) {
    return this.attachmentService.findByActivity(activityId);
  }

  @Delete(':id/attachments/:attachmentId')
  @RequirePermission('activities:update')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Remove attachment from activity',
    description: 'Delete an attachment from an activity. Also deletes the file from S3 if fileKey is present.',
  })
  @ApiParam({ name: 'id', description: 'Activity UUID' })
  @ApiParam({ name: 'attachmentId', description: 'Attachment UUID' })
  @ApiResponse({ status: 200, description: 'Attachment removed successfully' })
  @ApiResponse({ status: 404, description: 'Activity or attachment not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  removeAttachment(
    @Param('id', ParseUUIDPipe) activityId: string,
    @Param('attachmentId', ParseUUIDPipe) attachmentId: string,
    @CurrentUser() user?: User,
  ) {
    return this.attachmentService.remove(attachmentId, user?.id);
  }
}
