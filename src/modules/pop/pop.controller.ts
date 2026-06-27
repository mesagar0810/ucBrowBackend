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
import { PopService } from './pop.service';
import { CreatePopDto } from './dto/create-pop.dto';
import { UpdatePopDto } from './dto/update-pop.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User } from '../user/entities/user.entity';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermission } from '../../common/decorators/permissions.decorator';

@ApiTags('Package of Practices (POP)')
@Controller('pop')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth('JWT-auth')
export class PopController {
  constructor(private readonly popService: PopService) {}

  // -------------------------------------------------------------------------
  // CREATE — always creates in DRAFT status
  // -------------------------------------------------------------------------
  @Post()
  @RequirePermission('pop:create')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create new POP (as DRAFT)',
    description:
      'Creates a new Package of Practice. The `data` field is stored as a **DRAFT** ' +
      '(no version number yet). Call `POST /pop/:id/publish` to publish and assign v1.',
  })
  @ApiBody({ type: CreatePopDto })
  @ApiResponse({ status: 201, description: 'POP created as draft' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Crop or Variety not found' })
  @ApiResponse({ status: 409, description: 'POP code already exists' })
  create(@Body() createPopDto: CreatePopDto, @CurrentUser() user: User) {
    return this.popService.create(createPopDto, user);
  }

  // -------------------------------------------------------------------------
  // LIST
  // -------------------------------------------------------------------------
  @Get()
  @RequirePermission('pop:read')
  @ApiOperation({
    summary: 'List all POPs',
    description:
      'Paginated list of POPs. Each entry includes `currentVersion` (latest published) ' +
      'and `draftVersion` (work-in-progress, if any). Soft-deleted POPs excluded.',
  })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 10 })
  @ApiResponse({ status: 200, description: 'POPs retrieved successfully' })
  findAll(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
  ) {
    return this.popService.findAll(parseInt(page, 10), parseInt(limit, 10));
  }

  // -------------------------------------------------------------------------
  // GET SINGLE
  // -------------------------------------------------------------------------
  @Get(':id')
  @RequirePermission('pop:read')
  @ApiOperation({
    summary: 'Get POP by ID',
    description:
      'Returns POP with `currentVersion` (latest published) and `draftVersion` (if any).',
  })
  @ApiParam({ name: 'id', description: 'POP UUID' })
  @ApiResponse({ status: 200, description: 'POP found' })
  @ApiResponse({ status: 404, description: 'POP not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.popService.findOne(id);
  }

  // -------------------------------------------------------------------------
  // VERSION HISTORY
  // -------------------------------------------------------------------------
  @Get(':id/versions')
  @RequirePermission('pop:read')
  @ApiOperation({
    summary: 'Get POP version history',
    description: 'Returns all **published** versions, newest first. Drafts are excluded.',
  })
  @ApiParam({ name: 'id', description: 'POP UUID' })
  @ApiResponse({ status: 200, description: 'Version history retrieved' })
  @ApiResponse({ status: 404, description: 'POP not found' })
  findVersionHistory(@Param('id', ParseUUIDPipe) id: string) {
    return this.popService.findVersionHistory(id);
  }

  // -------------------------------------------------------------------------
  // SPECIFIC VERSION
  // -------------------------------------------------------------------------
  @Get(':id/versions/:version')
  @RequirePermission('pop:read')
  @ApiOperation({
    summary: 'Get a specific published version',
    description: 'Retrieve a specific published snapshot (e.g. 1, 2). Drafts are not accessible here.',
  })
  @ApiParam({ name: 'id', description: 'POP UUID' })
  @ApiParam({ name: 'version', description: 'Version number', example: '2' })
  @ApiResponse({ status: 200, description: 'POP version found' })
  @ApiResponse({ status: 404, description: 'POP or version not found' })
  findSpecificVersion(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('version') version: string,
  ) {
    return this.popService.findSpecificVersion(id, version);
  }

  // -------------------------------------------------------------------------
  // UPDATE — identity fields and/or draft content
  // -------------------------------------------------------------------------
  @Patch(':id')
  @RequirePermission('pop:update')
  @ApiOperation({
    summary: 'Update POP identity or draft content',
    description:
      'Update identity fields (name, description, cropId, etc.) without versioning. ' +
      'If `data` is provided it updates the existing **draft in place** (or creates a new draft). ' +
      'A new version is only created when you call `POST /pop/:id/publish`.',
  })
  @ApiParam({ name: 'id', description: 'POP UUID' })
  @ApiBody({ type: UpdatePopDto })
  @ApiResponse({ status: 200, description: 'POP updated successfully' })
  @ApiResponse({ status: 404, description: 'POP not found' })
  @ApiResponse({ status: 409, description: 'POP code already exists' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updatePopDto: UpdatePopDto,
    @CurrentUser() user: User,
  ) {
    return this.popService.update(id, updatePopDto, user);
  }

  // -------------------------------------------------------------------------
  // PUBLISH
  // -------------------------------------------------------------------------
  @Post(':id/publish')
  @RequirePermission('pop:publish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Publish current draft',
    description:
      'Promotes the current DRAFT to PUBLISHED, assigns the next version number ' +
      '(v1 on first publish, v2/v3/... on subsequent), and archives the previous ' +
      'published version. Returns 400 if no draft exists.',
  })
  @ApiParam({ name: 'id', description: 'POP UUID' })
  @ApiResponse({ status: 200, description: 'Draft published successfully' })
  @ApiResponse({ status: 400, description: 'No draft to publish' })
  @ApiResponse({ status: 404, description: 'POP not found' })
  publish(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ) {
    return this.popService.publish(id, user);
  }

  // -------------------------------------------------------------------------
  // DISCARD DRAFT
  // -------------------------------------------------------------------------
  @Delete(':id/draft')
  @RequirePermission('pop:update')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Discard current draft',
    description:
      'Permanently deletes the current DRAFT version. The published version is unaffected. ' +
      'Returns 400 if no draft exists.',
  })
  @ApiParam({ name: 'id', description: 'POP UUID' })
  @ApiResponse({ status: 200, description: 'Draft discarded. Returns POP with current published version.' })
  @ApiResponse({ status: 400, description: 'No draft exists' })
  @ApiResponse({ status: 404, description: 'POP not found' })
  discardDraft(@Param('id', ParseUUIDPipe) id: string) {
    return this.popService.discardDraft(id);
  }

  // -------------------------------------------------------------------------
  // SOFT DELETE
  // -------------------------------------------------------------------------
  @Delete(':id')
  @RequirePermission('pop:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete POP (soft)',
    description: 'Soft-deletes the POP. All version history (including any draft) is retained in DB.',
  })
  @ApiParam({ name: 'id', description: 'POP UUID' })
  @ApiResponse({ status: 204, description: 'POP deleted' })
  @ApiResponse({ status: 404, description: 'POP not found' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.popService.remove(id);
  }
}
