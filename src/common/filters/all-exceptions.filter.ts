import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import * as Sentry from '@sentry/nestjs';
import { ApiErrorResponse } from '../interfaces/api-response.interface';
import { ErrorCode } from '../constants/error-codes.constant';

/**
 * Global exception filter to catch all unhandled exceptions
 * This catches exceptions that are not HttpExceptions
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let errorCode = ErrorCode.INTERNAL_SERVER_ERROR;
    let errors: any;

    // Check if it's an HttpException
    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (typeof exceptionResponse === 'object') {
        const responseObj = exceptionResponse as any;
        message = responseObj.message || message;
        errorCode = responseObj.errorCode || this.getDefaultErrorCode(status);
        errors = responseObj.errors;
      }
    }
    // Handle database errors
    else if (exception instanceof Error) {
      message = exception.message || message;

      // Check for specific database errors
      if (
        exception.name === 'UniqueConstraintViolationException' ||
        (exception as any).code === '23505'
      ) {
        status = HttpStatus.CONFLICT;
        errorCode = ErrorCode.DUPLICATE_ENTRY;
        message = 'A record with this information already exists';
      } else if (
        exception.name === 'ForeignKeyConstraintViolationException' ||
        (exception as any).code === '23503'
      ) {
        status = HttpStatus.BAD_REQUEST;
        errorCode = ErrorCode.CONSTRAINT_VIOLATION;
        message = 'Cannot perform this operation due to existing references';
      } else if (exception.name === 'NotFoundError') {
        status = HttpStatus.NOT_FOUND;
        errorCode = ErrorCode.NOT_FOUND;
        message = 'Resource not found';
      } else if (exception.name === 'ValidationError') {
        status = HttpStatus.BAD_REQUEST;
        errorCode = ErrorCode.VALIDATION_ERROR;
      } else {
        // Generic database error
        errorCode = ErrorCode.DATABASE_ERROR;
      }
    }

    // Build standardized error response
    const errorResponse: ApiErrorResponse = {
      success: false,
      statusCode: status,
      message,
      errorCode,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
    };

    // Add errors if present
    if (errors) {
      errorResponse.errors = errors;
    }

    // Add stack trace in development mode
    if (process.env.NODE_ENV === 'development' && exception instanceof Error) {
      errorResponse.stack = exception.stack;
    }

    // Log the error with full details
    this.logger.error(
      `${request.method} ${request.url} - ${status} - ${message}`,
      exception instanceof Error ? exception.stack : JSON.stringify(exception),
    );

    // Report to Sentry only for server-side (5xx) / unhandled errors. 4xx client
    // errors (validation, auth, not-found) are expected noise and are skipped to
    // conserve the free-plan error quota. No-op when the SDK is disabled.
    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      Sentry.captureException(exception, {
        tags: { path: request.url, method: request.method, errorCode },
      });
    }

    response.status(status).json(errorResponse);
  }

  /**
   * Get default error code based on HTTP status
   */
  private getDefaultErrorCode(status: number): string {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return ErrorCode.BAD_REQUEST;
      case HttpStatus.UNAUTHORIZED:
        return ErrorCode.UNAUTHORIZED;
      case HttpStatus.FORBIDDEN:
        return ErrorCode.FORBIDDEN;
      case HttpStatus.NOT_FOUND:
        return ErrorCode.NOT_FOUND;
      case HttpStatus.CONFLICT:
        return ErrorCode.CONFLICT;
      case HttpStatus.UNPROCESSABLE_ENTITY:
        return ErrorCode.UNPROCESSABLE_ENTITY;
      case HttpStatus.TOO_MANY_REQUESTS:
        return ErrorCode.TOO_MANY_REQUESTS;
      case HttpStatus.SERVICE_UNAVAILABLE:
        return ErrorCode.SERVICE_UNAVAILABLE;
      default:
        return ErrorCode.INTERNAL_SERVER_ERROR;
    }
  }
}
