import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
    Query,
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
import { OnboardingTemplateService } from '../services/onboarding-template.service';
import { CreateOnboardingTemplateDto } from '../dto/create-onboarding-template.dto';
import { UpdateOnboardingTemplateDto } from '../dto/update-onboarding-template.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermission } from '../../../common/decorators/permissions.decorator';

@ApiTags('Sensors - Onboarding Templates')
@Controller('onboarding-templates')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class OnboardingTemplateController {
    constructor(private readonly service: OnboardingTemplateService) { }

    @Post()
    @RequirePermission('sensor-onboarding-templates:create')
    @HttpCode(HttpStatus.CREATED)
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({
        summary: 'Create onboarding template',
        description:
            'Create a new sensor onboarding template with configuration for a specific asset type',
    })
    @ApiBody({ type: CreateOnboardingTemplateDto })
    @ApiResponse({ status: 201, description: 'Template created successfully' })
    @ApiResponse({ status: 400, description: 'Validation error' })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 404, description: 'Asset type or data source type not found' })
    @ApiResponse({ status: 409, description: 'Template name already exists' })
    create(@Body() dto: CreateOnboardingTemplateDto) {
        return this.service.create(dto);
    }

    @Get()
    @RequirePermission('sensor-onboarding-templates:read')
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({
        summary: 'List onboarding templates',
        description:
            'Get list of onboarding templates, optionally filtered by asset type',
    })
    @ApiQuery({
        name: 'assetTypeId',
        required: false,
        description: 'Filter by asset type UUID',
        example: '123e4567-e89b-12d3-a456-426614174000',
    })
    @ApiResponse({
        status: 200,
        description: 'Templates retrieved successfully',
    })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    findAll(@Query('assetTypeId') assetTypeId?: string) {
        return this.service.findAll(assetTypeId);
    }

    @Get(':id')
    @RequirePermission('sensor-onboarding-templates:read')
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({
        summary: 'Get onboarding template by ID',
        description: 'Retrieve onboarding template details by UUID',
    })
    @ApiParam({
        name: 'id',
        description: 'Template UUID',
        example: '123e4567-e89b-12d3-a456-426614174000',
    })
    @ApiResponse({ status: 200, description: 'Template found' })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 404, description: 'Template not found' })
    findOne(@Param('id', ParseUUIDPipe) id: string) {
        return this.service.findOne(id);
    }

    @Patch(':id')
    @RequirePermission('sensor-onboarding-templates:update')
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({
        summary: 'Update onboarding template',
        description:
            'Update template details including name, configuration, and status',
    })
    @ApiParam({
        name: 'id',
        description: 'Template UUID',
        example: '123e4567-e89b-12d3-a456-426614174000',
    })
    @ApiBody({ type: UpdateOnboardingTemplateDto })
    @ApiResponse({ status: 200, description: 'Template updated successfully' })
    @ApiResponse({ status: 400, description: 'Validation error' })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 404, description: 'Template not found' })
    @ApiResponse({ status: 409, description: 'Template name already exists' })
    update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateOnboardingTemplateDto,
    ) {
        return this.service.update(id, dto);
    }

    @Delete(':id')
    @RequirePermission('sensor-onboarding-templates:delete')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiBearerAuth('JWT-auth')
    @ApiOperation({
        summary: 'Delete onboarding template',
        description: 'Soft delete an onboarding template',
    })
    @ApiParam({
        name: 'id',
        description: 'Template UUID',
        example: '123e4567-e89b-12d3-a456-426614174000',
    })
    @ApiResponse({ status: 204, description: 'Template deleted successfully' })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 404, description: 'Template not found' })
    remove(@Param('id', ParseUUIDPipe) id: string) {
        return this.service.remove(id);
    }
}
