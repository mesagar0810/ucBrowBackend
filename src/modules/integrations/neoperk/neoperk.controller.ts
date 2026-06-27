import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import {
  ApiBody,
  ApiHeader,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '../../auth/decorators/public.decorator';
import { NeoperkService } from './neoperk.service';
import { NeoperkBasicAuthGuard } from './guards/neoperk-basic-auth.guard';

@ApiTags('Integrations - Neoperk')
@Controller('integrations/neoperk')
export class NeoperkController {
  constructor(private readonly neoperkService: NeoperkService) {}

  @Post('ingest')
  @Public()
  @UseGuards(NeoperkBasicAuthGuard)
  @ApiOperation({
    summary: 'Ingest Neoperk soil payload',
    description:
      'Stores the incoming Neoperk JSON payload as raw immutable soil data.',
  })
  @ApiHeader({
    name: 'Authorization',
    required: true,
    description: 'Basic base64(username:password)',
  })
  @ApiBody({
    schema: {
      type: 'object',
      additionalProperties: true,
      example: {
        deviceId: 'neo-123',
        timestamp: '2026-06-16T10:30:00Z',
        moisture: 22.4,
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Payload stored successfully',
    schema: {
      example: {
        success: true,
        statusCode: 201,
        message: 'Resource created successfully',
        data: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          source: 'NEOPERK',
          receivedAt: '2026-06-16T10:30:00.000Z',
        },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'A JSON object payload is required' })
  @ApiResponse({ status: 401, description: 'Invalid Basic Auth credentials' })
  async ingest(@Body() payload: unknown) {
    const soilData = await this.neoperkService.ingest(payload);

    return {
      id: soilData.id,
      source: soilData.source,
      receivedAt: soilData.createdAt,
    };
  }
}
