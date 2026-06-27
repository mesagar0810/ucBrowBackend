import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { Request } from 'express';
import { AuditService } from '../services/audit.service';
import { HttpMethod } from '../entities/audit-log.entity';
import {
  sanitizeData,
  sanitizeHeaders,
  extractResourceInfo,
} from '../utils/sanitize.util';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditInterceptor.name);

  constructor(private readonly auditService: AuditService) { }

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse();

    // Generate unique request ID for tracking
    const requestId = uuidv4();
    request['requestId'] = requestId;

    // Skip audit logging for health checks, GETs, and ingestion endpoints
    if (this.shouldSkipAudit(request.path, request.method)) {
      return next.handle();
    }

    const startTime = Date.now();
    const method = request.method.toLowerCase() as HttpMethod;
    const ipAddress = this.getClientIp(request);
    const userAgent = request.headers['user-agent'];

    // Extract user ID from request (set by JWT guard)
    const user = (request as any).user;
    const userId = user?.id;

    // Build full endpoint with query params
    const queryString = new URLSearchParams(
      request.query as Record<string, string>,
    ).toString();
    const fullEndpoint = queryString
      ? `${request.path}?${queryString}`
      : request.path;

    // Extract resource info (entity name and ID)
    const routeParams = { ...request.params };
    const resourceInfo = extractResourceInfo(request.path, routeParams);

    // Sanitize request body for payload
    const sanitizedBody = sanitizeData(request.body);
    const payload =
      Object.keys(sanitizedBody || {}).length > 0 ? sanitizedBody : undefined;

    // Determine oldData, newData, and changes based on HTTP method
    // Rules (from image):
    // CREATE (POST): oldData = null, newData = full object, changes = null
    // UPDATE (PUT/PATCH): oldData = null, newData = null, changes = only changed fields
    // DELETE: oldData = full object, newData = null, changes = null
    // READ (GET): oldData = null, newData = null, changes = null
    // AUTH/LOGIN: oldData = null, newData = null, changes = null (use metadata/payload)

    let oldData: Record<string, any> | undefined = undefined;
    let newData: Record<string, any> | undefined = undefined;
    let changes: Record<string, any> | undefined = undefined;

    if (method === HttpMethod.POST) {
      // CREATE: newData = full object from payload, changes = null
      newData = payload ? { ...payload } : undefined;
      oldData = undefined;
      changes = undefined;
    } else if (method === HttpMethod.PUT || method === HttpMethod.PATCH) {
      // UPDATE: oldData = null, newData = null, changes = only changed fields (from payload)
      // Note: oldData should be fetched in service layer before update if needed
      oldData = undefined;
      newData = undefined;
      changes = payload ? { ...payload } : undefined; // Only changed fields
    } else if (method === HttpMethod.DELETE) {
      // DELETE: oldData = full object (fetched in service before delete), newData = null, changes = null
      // Note: oldData should be fetched in service layer before delete
      oldData = undefined; // Will be set by service layer if needed
      newData = undefined;
      changes = undefined;
    } else if (method === HttpMethod.GET) {
      // READ: all null
      oldData = undefined;
      newData = undefined;
      changes = undefined;
    }
    // For AUTH/LOGIN endpoints, all are null, payload contains the data

    return next.handle().pipe(
      tap((responseData) => {
        const duration = Date.now() - startTime;
        const statusCode = response.statusCode;

        // For successful CREATE, try to extract the created entity from response
        if (
          method === HttpMethod.POST &&
          statusCode >= 200 &&
          statusCode < 300 &&
          responseData?.data
        ) {
          // If response has data, use it as newData (full created object)
          const responseDataObj =
            typeof responseData === 'object' ? responseData : {};
          if (
            responseDataObj.data &&
            typeof responseDataObj.data === 'object'
          ) {
            newData = sanitizeData(responseDataObj.data);
          }
        }

        // Log the audit entry asynchronously
        this.auditService.log({
          userId,
          method,
          endpoint: fullEndpoint,
          resource: resourceInfo.resource,
          resourceId: resourceInfo.resourceId,
          oldData,
          newData,
          changes,
          statusCode,
          ipAddress,
          userAgent,
          requestId,
          payload,
        });

        // Optionally log slow requests
        if (duration > 1000) {
          this.logger.warn(
            `Slow request: ${method} ${fullEndpoint} took ${duration}ms`,
          );
        }
      }),
      catchError((error) => {
        const statusCode = error.status || 500;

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
          statusCode,
          errorMessage: error.message,
          errorStack: error.stack,
          ipAddress,
          userAgent,
          requestId,
          payload,
        });

        throw error;
      }),
    );
  }

  /**
   * Check if audit logging should be skipped for this endpoint
   */
  private shouldSkipAudit(path: string, method: string): boolean {
    // Never audit read-only operations — no state change, no audit value
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
      return true;
    }

    // Skip infrastructure / docs paths
    const skipPrefixes = [
      '/health',
      '/metrics',
      '/favicon.ico',
      '/api/docs',
      '/api/docs-json',
      '/observations/mqtt',
      '/integrations/',
    ];

    return skipPrefixes.some((prefix) => path.startsWith(prefix));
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
