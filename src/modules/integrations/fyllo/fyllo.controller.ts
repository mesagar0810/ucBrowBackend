import { Controller, Post, HttpCode, UseGuards } from '@nestjs/common';
import { FylloIngestionService } from './fyllo-ingestion.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermission } from '../../../common/decorators/permissions.decorator';

@Controller('integrations/fyllo')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class FylloController {
    constructor(private readonly fylloService: FylloIngestionService) { }

    @Post('sync')
    @HttpCode(200)
    @RequirePermission('integrations:update')
    async triggerSync() {
        await this.fylloService.syncAll();
        return { message: 'Fyllo sync completed' };
    }
}
