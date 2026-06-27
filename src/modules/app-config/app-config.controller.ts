import { Controller, Get } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import { AppConfigService } from './app-config.service';
import { Public } from '../auth/decorators/public.decorator';

@ApiTags('App Config')
@Controller('app-config')
export class AppConfigController {
  constructor(private readonly appConfigService: AppConfigService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Get public app configuration', description: 'Retrieve public application configuration (no authentication required)' })
  @ApiResponse({ status: 200, description: 'Configuration retrieved successfully' })
  getConfig() {
    return this.appConfigService.getPublicConfig();
  }
}
