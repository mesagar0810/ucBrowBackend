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
  Query,
  UseGuards,
  ParseUUIDPipe,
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
import { PermissionService } from './permission.service';
import { CreatePermissionDto } from './dto/create-permission.dto';
import { UpdatePermissionDto } from './dto/update-permission.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { RequirePermission } from '../../common/decorators/permissions.decorator';
import { PermissionsGuard } from '../../common/guards/permissions.guard';

@ApiTags('Permissions')
@Controller('permissions')
@UseGuards(RolesGuard, PermissionsGuard)
export class PermissionController {
  constructor(private readonly permissionService: PermissionService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Roles('admin')
  @RequirePermission('permissions:create')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Create new permission', description: 'Create a new permission (Admin only)' })
  @ApiBody({ type: CreatePermissionDto })
  @ApiResponse({ status: 201, description: 'Permission created successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin role required' })
  @ApiResponse({ status: 409, description: 'Permission already exists' })
  create(@Body() createPermissionDto: CreatePermissionDto) {
    return this.permissionService.create(createPermissionDto);
  }

  @Get()
  @RequirePermission('permissions:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'List all permissions', description: 'Get paginated list of permissions, optionally filtered by resource' })
  @ApiQuery({ name: 'resource', required: false, description: 'Filter by resource name', example: 'users' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page', example: 10 })
  @ApiResponse({ status: 200, description: 'Permissions retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  findAll(
    @Query('resource') resource?: string,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
  ) {
    if (resource) {
      return this.permissionService.findByResource(resource);
    }
    return this.permissionService.findAll(parseInt(page), parseInt(limit));
  }

  @Get(':id')
  @RequirePermission('permissions:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get permission by ID', description: 'Retrieve permission details by UUID' })
  @ApiParam({ name: 'id', description: 'Permission UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 200, description: 'Permission found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Permission not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.permissionService.findOne(id);
  }

  @Get(':id/with-roles')
  @RequirePermission('permissions:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get permission with roles', description: 'Retrieve permission details including all roles that have this permission' })
  @ApiParam({ name: 'id', description: 'Permission UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 200, description: 'Permission with roles found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Permission not found' })
  findWithRoles(@Param('id', ParseUUIDPipe) id: string) {
    return this.permissionService.findWithRoles(id);
  }

  @Patch(':id')
  @Roles('admin')
  @RequirePermission('permissions:update')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Update permission', description: 'Update permission details (Admin only)' })
  @ApiParam({ name: 'id', description: 'Permission UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiBody({ type: UpdatePermissionDto })
  @ApiResponse({ status: 200, description: 'Permission updated successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin role required' })
  @ApiResponse({ status: 404, description: 'Permission not found' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updatePermissionDto: UpdatePermissionDto,
  ) {
    return this.permissionService.update(id, updatePermissionDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Roles('admin')
  @RequirePermission('permissions:delete')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Delete permission', description: 'Soft delete a permission (Admin only)' })
  @ApiParam({ name: 'id', description: 'Permission UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 204, description: 'Permission deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Admin role required' })
  @ApiResponse({ status: 404, description: 'Permission not found' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.permissionService.remove(id);
  }
}
