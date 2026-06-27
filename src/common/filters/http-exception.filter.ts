import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { ApiErrorResponse } from '../interfaces/api-response.interface';
import { ErrorCode } from '../constants/error-codes.constant';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    // Extract error details
    let message: string;
    let errorCode: string;
    let errors: any;

    if (typeof exceptionResponse === 'string') {
      message = exceptionResponse;
      errorCode = this.getDefaultErrorCode(status);
    } else if (typeof exceptionResponse === 'object') {
      const responseObj = exceptionResponse as any;

      // Check if it's our custom ApiException format
      if (responseObj.errorCode) {
        errorCode = responseObj.errorCode;
        message = responseObj.message || this.getDefaultMessage(status);
        errors = responseObj.errors;
      } else {
        // Handle standard NestJS validation errors
        message = Array.isArray(responseObj.message)
          ? 'Validation failed'
          : responseObj.message || this.getDefaultMessage(status);
        errorCode = Array.isArray(responseObj.message)
          ? ErrorCode.VALIDATION_ERROR
          : this.getDefaultErrorCode(status);

        // Format validation errors
        if (Array.isArray(responseObj.message)) {
          errors = responseObj.message.map((msg: string) => {
            // Parse validation error format: "property message"
            const parts = msg.split(' ');
            return {
              field: parts[0],
              message: parts.slice(1).join(' ') || msg,
            };
          });
        } else if (responseObj.errors) {
          errors = responseObj.errors;
        }
      }
    } else {
      message = this.getDefaultMessage(status);
      errorCode = this.getDefaultErrorCode(status);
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
    if (process.env.NODE_ENV === 'development') {
      errorResponse.stack = exception.stack;
    }

    // Log the error
    this.logger.error(
      `${request.method} ${request.url} - ${status} - ${message}`,
      exception.stack,
    );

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
      case HttpStatus.INTERNAL_SERVER_ERROR:
        return ErrorCode.INTERNAL_SERVER_ERROR;
      case HttpStatus.SERVICE_UNAVAILABLE:
        return ErrorCode.SERVICE_UNAVAILABLE;
      default:
        return ErrorCode.INTERNAL_SERVER_ERROR;
    }
  }

  /**
   * Get default error message based on HTTP status
   */
  private getDefaultMessage(status: number): string {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return 'Bad request';
      case HttpStatus.UNAUTHORIZED:
        return 'Unauthorized';
      case HttpStatus.FORBIDDEN:
        return 'Forbidden';
      case HttpStatus.NOT_FOUND:
        return 'Resource not found';
      case HttpStatus.CONFLICT:
        return 'Conflict';
      case HttpStatus.UNPROCESSABLE_ENTITY:
        return 'Unprocessable entity';
      case HttpStatus.TOO_MANY_REQUESTS:
        return 'Too many requests';
      case HttpStatus.INTERNAL_SERVER_ERROR:
        return 'Internal server error';
      case HttpStatus.SERVICE_UNAVAILABLE:
        return 'Service unavailable';
      default:
        return 'An error occurred';
    }
  }
}
