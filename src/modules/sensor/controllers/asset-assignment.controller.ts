import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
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
  ApiBody,
} from '@nestjs/swagger';
import { AssetAssignmentService } from '../services/asset-assignment.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermission } from '../../../common/decorators/permissions.decorator';

@ApiTags('Sensors - Asset Assignments')
@Controller('asset-assignments')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AssetAssignmentController {
  constructor(private readonly service: AssetAssignmentService) {}

  @Post('assign')
  @RequirePermission('sensor-asset-assignments:create')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Assign asset to entity', description: 'Assign a sensor asset to a farm or plot' })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['assetId', 'entityType', 'entityId'],
      properties: {
        assetId: { type: 'string', format: 'uuid', example: '123e4567-e89b-12d3-a456-426614174000', description: 'Asset UUID' },
        entityType: { type: 'string', example: 'farm', description: 'Entity type (farm or plot)' },
        entityId: { type: 'string', format: 'uuid', example: '123e4567-e89b-12d3-a456-426614174000', description: 'Entity UUID' },
        entityName: { type: 'string', example: 'Farm A', description: 'Entity name (optional)' },
        assignedFrom: { type: 'string', format: 'date-time', example: '2024-01-01T00:00:00Z', description: 'Assignment start date (ISO 8601)' },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Asset assigned successfully' })
  @ApiResponse({ status: 400, description: 'Validation error or active assignment already exists' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Asset or entity not found' })
  assign(
    @Body()
    body: {
      assetId: string;
      entityType: string;
      entityId: string;
      entityName?: string;
      assignedFrom?: string;
    },
  ) {
    return this.service.assign({
      assetId: body.assetId,
      entityType: body.entityType,
      entityId: body.entityId,
      entityName: body.entityName,
      assignedFrom: body.assignedFrom ? new Date(body.assignedFrom) : undefined,
    });
  }

  @Patch('end/:id')
  @RequirePermission('sensor-asset-assignments:update')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'End asset assignment', description: 'End an active asset assignment' })
  @ApiParam({ name: 'id', description: 'Assignment UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        assignedTo: { type: 'string', format: 'date-time', example: '2024-12-31T23:59:59Z', description: 'Assignment end date (ISO 8601)' },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Assignment ended successfully' })
  @ApiResponse({ status: 400, description: 'Validation error or assignment already ended' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Assignment not found' })
  end(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { assignedTo?: string },
  ) {
    return this.service.endAssignment(
      id,
      body.assignedTo ? new Date(body.assignedTo) : undefined,
    );
  }

  @Get('active/:assetId')
  @RequirePermission('sensor-asset-assignments:read')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get active assignments', description: 'Retrieve all active assignments for an asset' })
  @ApiParam({ name: 'assetId', description: 'Asset UUID', example: '123e4567-e89b-12d3-a456-426614174000' })
  @ApiResponse({ status: 200, description: 'Active assignments retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Asset not found' })
  getActive(@Param('assetId', ParseUUIDPipe) assetId: string) {
    return this.service.getActiveAssignments(assetId);
  }
}
