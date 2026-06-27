import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  HttpCode,
  HttpStatus,
  UseGuards,
  ParseUUIDPipe,
  Query,
  Headers,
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
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { AssignRolesDto } from './dto/assign-roles.dto';
import { AssignFarmAccessDto } from './dto/assign-farm-access.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { RequirePermission } from '../../common/decorators/permissions.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { SortOrder } from '../../common/constants/sort-order.enum';
import { USER_SORT_FIELDS } from '../../common/constants/sort-fields.constants';
import { ValidateSortFieldPipe } from '../../common/pipes/validate-sort-field.pipe';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User } from './entities/user.entity';
import { UpdatePreferencesDto } from './dto/update-preferences.dto';
import { CreateUserDeletionRequestDto } from './dto/create-user-deletion-request.dto';

@ApiTags('Users')
@Controller('users')
@UseGuards(RolesGuard, PermissionsGuard)
export class UserController {
  constructor(private readonly userService: UserService) { }

  @Post('deletion-request')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Request account deletion',
    description:
      'Records a deletion request for the current user. Does not delete the account.',
  })
  @ApiBody({ type: CreateUserDeletionRequestDto })
  @ApiResponse({ status: 201, description: 'Deletion request recorded' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async requestDeletion(
    @CurrentUser() user: User,
    @Body() dto: CreateUserDeletionRequestDto,
    @Headers('user-agent') userAgent?: string,
  ) {
    const source = dto.source || userAgent;
    const { request, alreadyExisted } = await this.userService.requestDeletion(
      user,
      dto.reason,
      source,
    );
    return {
      message: alreadyExisted
        ? 'Deletion request already exists'
        : 'Deletion request submitted',
      alreadyRequested: alreadyExisted,
      requestId: request.id,
      status: request.status,
    };
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Roles('admin')
  @RequirePermission('users:create')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Create new user', description: 'Create a new user account (Admin only)' })
  @ApiBody({ type: CreateUserDto })
  @ApiResponse({ status: 201, description: 'User created successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin role required' })
  create(@Body() createUserDto: CreateUserDto) {
    return this.userService.create(createUserDto);
  }

  @Get()
  @RequirePermission('users:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'List all users', description: 'Get paginated list of all users' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page', example: 10 })
  @ApiQuery({ name: 'sort', required: false, enum: USER_SORT_FIELDS, description: 'Field to sort by' })
  @ApiQuery({ name: 'order', required: false, enum: SortOrder, description: 'Sort order' })
  @ApiQuery({ name: 'q', required: false, description: 'Search by name, email or username' })
  @ApiResponse({ status: 200, description: 'Users retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findAll(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
    @Query('sort', new ValidateSortFieldPipe(USER_SORT_FIELDS)) sort?: string,
    @Query('order') order?: SortOrder,
    @Query('q') q?: string,
  ) {
    return this.userService.findAll(parseInt(page), parseInt(limit), sort, order, q?.trim() || undefined);
  }

  @Get('active/list')
  @RequirePermission('users:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'List active users', description: 'Get all users with active status' })
  @ApiResponse({ status: 200, description: 'Active users retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findActiveUsers() {
    return this.userService.findActiveUsers();
  }

  @Get(':id')
  @RequirePermission('users:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get user by ID', description: 'Retrieve user details by UUID' })
  @ApiParam({ name: 'id', description: 'User UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 200, description: 'User found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'User not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.userService.findOne(id);
  }

  @Get(':id/with-roles')
  @RequirePermission('users:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get user with roles', description: 'Retrieve user details including assigned roles' })
  @ApiParam({ name: 'id', description: 'User UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 200, description: 'User with roles found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'User not found' })
  findWithRoles(@Param('id', ParseUUIDPipe) id: string) {
    return this.userService.findWithRoles(id);
  }

  @Get(':id/with-roles-permissions')
  @RequirePermission('users:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get user with roles and permissions', description: 'Retrieve user details including roles and all permissions' })
  @ApiParam({ name: 'id', description: 'User UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 200, description: 'User with roles and permissions found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'User not found' })
  findWithRolesAndPermissions(@Param('id', ParseUUIDPipe) id: string) {
    return this.userService.findWithRolesAndPermissions(id);
  }

  @Patch(':id')
  @Roles('admin')
  @RequirePermission('users:update')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update user', description: 'Update user details (Admin only)' })
  @ApiParam({ name: 'id', description: 'User UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiBody({ type: UpdateUserDto })
  @ApiResponse({ status: 200, description: 'User updated successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin role required' })
  @ApiResponse({ status: 404, description: 'User not found' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    return this.userService.update(id, updateUserDto);
  }

  @Patch('me/preferences')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Update current user preferences',
    description: 'Update preferences for the authenticated user',
  })
  @ApiBody({ type: UpdatePreferencesDto })
  @ApiResponse({ status: 200, description: 'Preferences updated successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  updateMyPreferences(
    @CurrentUser() user: User,
    @Body() updatePreferencesDto: UpdatePreferencesDto,
  ) {
    return this.userService.updateMyPreferences(user.id, updatePreferencesDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission('users:delete')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Delete user', description: 'Soft delete user (Requires users:delete permission)' })
  @ApiParam({ name: 'id', description: 'User UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 204, description: 'User deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - users:delete permission required' })
  @ApiResponse({ status: 404, description: 'User not found' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.userService.remove(id);
  }

  @Post(':id/verify-email')
  @Roles('admin')
  @RequirePermission('users:update')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Verify user email', description: 'Mark user email as verified (Admin only)' })
  @ApiParam({ name: 'id', description: 'User UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 200, description: 'Email verified successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin role required' })
  @ApiResponse({ status: 404, description: 'User not found' })
  verifyEmail(@Param('id', ParseUUIDPipe) id: string) {
    return this.userService.verifyEmail(id);
  }

  @Post(':id/roles')
  @Roles('admin')
  @RequirePermission('users:manage')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Assign roles to user', description: 'Assign one or more roles to a user (Admin only)' })
  @ApiParam({ name: 'id', description: 'User UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiBody({ type: AssignRolesDto })
  @ApiResponse({ status: 200, description: 'Roles assigned successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin role required' })
  @ApiResponse({ status: 404, description: 'User not found' })
  assignRoles(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() assignRolesDto: AssignRolesDto,
  ) {
    return this.userService.assignRoles(id, assignRolesDto);
  }

  @Post(':id/farm-access')
  @Roles('admin')
  @RequirePermission('users:manage')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Assign farm access', description: 'Grant user access to specific farms (Admin only)' })
  @ApiParam({ name: 'id', description: 'User UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiBody({ type: AssignFarmAccessDto })
  @ApiResponse({ status: 200, description: 'Farm access assigned successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin role required' })
  @ApiResponse({ status: 404, description: 'User not found' })
  assignFarmAccess(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() assignFarmAccessDto: AssignFarmAccessDto,
  ) {
    return this.userService.assignFarmAccess(id, assignFarmAccessDto);
  }

  @Get(':id/farm-access')
  @RequirePermission('users:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get user farm access', description: 'Retrieve list of farms user has access to' })
  @ApiParam({ name: 'id', description: 'User UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 200, description: 'Farm access retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'User not found' })
  getUserFarmAccess(@Param('id', ParseUUIDPipe) id: string) {
    return this.userService.getUserFarmAccess(id);
  }

  @Delete(':id/farm-access')
  @Roles('admin')
  @RequirePermission('users:manage')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Revoke farm access', description: 'Remove user access from specific farms (Admin only)' })
  @ApiParam({ name: 'id', description: 'User UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiBody({ schema: { type: 'object', properties: { farmIds: { type: 'array', items: { type: 'string' }, example: ['123e4567-e89b-12d3-a456-426614174000'] } } } })
  @ApiResponse({ status: 200, description: 'Farm access revoked successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin role required' })
  @ApiResponse({ status: 404, description: 'User not found' })
  revokeFarmAccess(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { farmIds: string[] },
  ) {
    return this.userService.revokeFarmAccess(id, body.farmIds);
  }
}
