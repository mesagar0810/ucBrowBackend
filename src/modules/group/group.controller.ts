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
import { GroupService } from './group.service';
import { CreateGroupDto } from './dto/create-group.dto';
import { UpdateGroupDto } from './dto/update-group.dto';
import { AssignFarmsDto } from './dto/assign-farms.dto';
import { AssignSupervisorsDto } from './dto/assign-supervisors.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User } from '../user/entities/user.entity';
import { SortOrder } from '../../common/constants/sort-order.enum';
import { GROUP_SORT_FIELDS } from '../../common/constants/sort-fields.constants';
import { ValidateSortFieldPipe } from '../../common/pipes/validate-sort-field.pipe';
import { RequirePermission } from '../../common/decorators/permissions.decorator';
import { PermissionsGuard } from '../../common/guards/permissions.guard';

@ApiTags('Groups')
@Controller('groups')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class GroupController {
  constructor(private readonly groupService: GroupService) {}

  @Post()
  @RequirePermission('groups:create')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Create new group',
    description: 'Create a new group with a name and optional free-text type.',
  })
  @ApiBody({ type: CreateGroupDto })
  @ApiResponse({ status: 201, description: 'Group created successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  create(@Body() createGroupDto: CreateGroupDto) {
    return this.groupService.create(createGroupDto);
  }

  @Get()
  @RequirePermission('groups:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'List all groups',
    description:
      'Get paginated list of groups with their farms and supervisors',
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
    enum: GROUP_SORT_FIELDS,
    description: 'Field to sort by',
  })
  @ApiQuery({
    name: 'order',
    required: false,
    enum: SortOrder,
    description: 'Sort order (ASC or DESC)',
  })
  @ApiQuery({ name: 'q', required: false, description: 'Search by group name' })
  @ApiResponse({ status: 200, description: 'Groups retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findAll(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
    @Query('sort', new ValidateSortFieldPipe(GROUP_SORT_FIELDS)) sort?: string,
    @Query('order') order?: SortOrder,
    @Query('q') q?: string,
  ) {
    return this.groupService.findAll(
      parseInt(page),
      parseInt(limit),
      sort,
      order,
      q?.trim() || undefined,
    );
  }

  @Get('my-groups')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'List my groups',
    description:
      'Returns the groups the authenticated user supervises, each with its farms. Requires authentication only.',
  })
  @ApiResponse({ status: 200, description: 'Supervised groups retrieved' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findMyGroups(@CurrentUser() user: User) {
    return this.groupService.findMyGroups(user.id);
  }

  @Get(':id')
  @RequirePermission('groups:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get group by ID',
    description: 'Retrieve a group with its farms and supervisors',
  })
  @ApiParam({ name: 'id', description: 'Group UUID' })
  @ApiResponse({ status: 200, description: 'Group found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Group not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.groupService.findOne(id);
  }

  @Patch(':id')
  @RequirePermission('groups:update')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Update group',
    description: 'Update group name or type',
  })
  @ApiParam({ name: 'id', description: 'Group UUID' })
  @ApiBody({ type: UpdateGroupDto })
  @ApiResponse({ status: 200, description: 'Group updated successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Group not found' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateGroupDto: UpdateGroupDto,
  ) {
    return this.groupService.update(id, updateGroupDto);
  }

  @Delete(':id')
  @RequirePermission('groups:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Delete group', description: 'Soft delete a group' })
  @ApiParam({ name: 'id', description: 'Group UUID' })
  @ApiResponse({ status: 204, description: 'Group deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Group not found' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.groupService.remove(id);
  }

  @Post(':id/farms')
  @RequirePermission('groups:manage')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Attach farms to group',
    description:
      'Add one or more farms to the group. Already-linked farms are ignored.',
  })
  @ApiParam({ name: 'id', description: 'Group UUID' })
  @ApiBody({ type: AssignFarmsDto })
  @ApiResponse({ status: 201, description: 'Farms attached to group' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Group or farm(s) not found' })
  assignFarms(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() assignFarmsDto: AssignFarmsDto,
  ) {
    return this.groupService.assignFarms(id, assignFarmsDto.farmIds);
  }

  @Delete(':id/farms/:farmId')
  @RequirePermission('groups:manage')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Detach farm from group' })
  @ApiParam({ name: 'id', description: 'Group UUID' })
  @ApiParam({ name: 'farmId', description: 'Farm UUID' })
  @ApiResponse({ status: 204, description: 'Farm detached from group' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 404,
    description: 'Group not found or farm not in group',
  })
  removeFarm(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('farmId', ParseUUIDPipe) farmId: string,
  ) {
    return this.groupService.removeFarm(id, farmId);
  }

  @Post(':id/supervisors')
  @RequirePermission('groups:manage')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Assign supervisors to group',
    description:
      'Assign one or more users as supervisors. Already-assigned users are ignored.',
  })
  @ApiParam({ name: 'id', description: 'Group UUID' })
  @ApiBody({ type: AssignSupervisorsDto })
  @ApiResponse({ status: 201, description: 'Supervisors assigned to group' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Group or user(s) not found' })
  assignSupervisors(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() assignSupervisorsDto: AssignSupervisorsDto,
  ) {
    return this.groupService.assignSupervisors(
      id,
      assignSupervisorsDto.userIds,
    );
  }

  @Delete(':id/supervisors/:userId')
  @RequirePermission('groups:manage')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Remove supervisor from group' })
  @ApiParam({ name: 'id', description: 'Group UUID' })
  @ApiParam({ name: 'userId', description: 'User UUID' })
  @ApiResponse({ status: 204, description: 'Supervisor removed from group' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 404,
    description: 'Group not found or user not a supervisor',
  })
  removeSupervisor(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('userId', ParseUUIDPipe) userId: string,
  ) {
    return this.groupService.removeSupervisor(id, userId);
  }
}
