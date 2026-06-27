import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { Public } from './modules/auth/decorators/public.decorator';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('General')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) { }

  @Public()
  @Get()
  @ApiOperation({ summary: 'Get API Doc information' })
  @ApiResponse({
    status: 200,
    description: 'Returns API welcome message and version',
  })
  getHello() {
    return {
      message: 'Welcome to UC Core API!',
      version: '1.0.0',
      documentation: '/api/docs',
    };
  }

  @Public()
  @Get('health')
  @ApiOperation({ summary: 'Health check endpoint' })
  @ApiResponse({
    status: 200,
    description: 'Returns API health status',
  })
  getHealth() {
    return {
      message: 'Service is healthy',
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
    };
  }

  // Throws on purpose so you can confirm errors reach Sentry. Only does anything
  // useful when the SDK is enabled (production, or SENTRY_ENABLE=true).
  @Public()
  @Get('debug-sentry')
  @ApiOperation({ summary: 'Trigger a test error (Sentry verification)' })
  getDebugSentry() {
    throw new Error('My first Sentry error!');
  }
}
