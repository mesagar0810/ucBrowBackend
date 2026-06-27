import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { AuditService } from '../services/audit.service';
import { HttpMethod } from '../entities/audit-log.entity';
import { extractResourceInfo } from '../utils/sanitize.util';
import { sanitizeData } from '../utils/sanitize.util';

@Catch()
export class AuditExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(AuditExceptionFilter.name);

  constructor(private readonly auditService: AuditService) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const message =
      exception instanceof HttpException
        ? exception.getResponse()
        : exception instanceof Error
          ? exception.message
          : 'Internal server error';

    const errorMessage =
      typeof message === 'string'
        ? message
        : (message as any)?.message || 'Unknown error';
    const errorStack = exception instanceof Error ? exception.stack : undefined;

    // Extract user ID
    const user = (request as any).user;
    const userId = user?.id;

    // Build full endpoint with query params
    const queryString = new URLSearchParams(
      request.query as Record<string, string>,
    ).toString();
    const fullEndpoint = queryString
      ? `${request.path}?${queryString}`
      : request.path;

    // Extract resource info
    const routeParams = { ...request.params };
    const resourceInfo = extractResourceInfo(request.path, routeParams);

    // Sanitize request data
    const sanitizedBody = sanitizeData(request.body);
    const payload =
      Object.keys(sanitizedBody || {}).length > 0 ? sanitizedBody : undefined;

    const method = request.method.toLowerCase() as HttpMethod;
    const requestId = (request as any).requestId;

    // Determine oldData, newData, and changes based on method (same rules as interceptor)
    const oldData: Record<string, any> | undefined = undefined;
    let newData: Record<string, any> | undefined = undefined;
    let changes: Record<string, any> | undefined = undefined;

    if (method === HttpMethod.POST) {
      newData = payload ? { ...payload } : undefined;
    } else if (method === HttpMethod.PUT || method === HttpMethod.PATCH) {
      changes = payload ? { ...payload } : undefined;
    }

    // Log error audit entry
    this.auditService.log({
      userId,
      method,
      endpoint: fullEndpoint,
      resource: resourceInfo.resource,
      resourceId: resourceInfo.resourceId,
      oldData,
      newData,
      changes,
      statusCode: status,
      errorMessage,
      errorStack,
      ipAddress: this.getClientIp(request),
      userAgent: request.headers['user-agent'],
      requestId,
      payload,
    });

    // Log to console as well
    this.logger.error(
      `Exception caught: ${method} ${request.path} - ${errorMessage}`,
      errorStack,
    );

    // Send response
    const errorResponse = {
      success: false,
      statusCode: status,
      message: errorMessage,
      timestamp: new Date().toISOString(),
      path: request.url,
    };

    response.status(status).json(errorResponse);
  }

  /**
   * Get client IP address from request
   */
  private getClientIp(request: Request): string {
    return (
      (request.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      (request.headers['x-real-ip'] as string) ||
      request.ip ||
      request.socket.remoteAddress ||
      'unknown'
    );
  }
}
