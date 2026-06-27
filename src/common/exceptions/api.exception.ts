import { HttpException, HttpStatus } from '@nestjs/common';
import {
  ErrorCode,
  getHttpStatusFromErrorCode,
} from '../constants/error-codes.constant';

/**
 * Base API Exception
 * Use this for all custom exceptions in the application
 */
export class ApiException extends HttpException {
  constructor(
    public readonly errorCode: ErrorCode,
    public readonly message: string,
    public readonly errors?: any,
    statusCode?: number,
  ) {
    super(
      {
        errorCode,
        message,
        errors,
      },
      statusCode || getHttpStatusFromErrorCode(errorCode),
    );
  }
}

/**
 * Bad Request Exception (400)
 */
export class BadRequestException extends ApiException {
  constructor(
    message: string = 'Bad Request',
    errorCode: ErrorCode = ErrorCode.BAD_REQUEST,
    errors?: any,
  ) {
    super(errorCode, message, errors, HttpStatus.BAD_REQUEST);
  }
}

/**
 * Validation Exception (400)
 */
export class ValidationException extends ApiException {
  constructor(message: string = 'Validation failed', errors?: any) {
    super(ErrorCode.VALIDATION_ERROR, message, errors, HttpStatus.BAD_REQUEST);
  }
}

/**
 * Unauthorized Exception (401)
 */
export class UnauthorizedException extends ApiException {
  constructor(
    message: string = 'Unauthorized',
    errorCode: ErrorCode = ErrorCode.UNAUTHORIZED,
  ) {
    super(errorCode, message, undefined, HttpStatus.UNAUTHORIZED);
  }
}

/**
 * Forbidden Exception (403)
 */
export class ForbiddenException extends ApiException {
  constructor(
    message: string = 'Forbidden',
    errorCode: ErrorCode = ErrorCode.FORBIDDEN,
  ) {
    super(errorCode, message, undefined, HttpStatus.FORBIDDEN);
  }
}

/**
 * Not Found Exception (404)
 */
export class NotFoundException extends ApiException {
  constructor(
    message: string = 'Resource not found',
    errorCode: ErrorCode = ErrorCode.NOT_FOUND,
  ) {
    super(errorCode, message, undefined, HttpStatus.NOT_FOUND);
  }
}

/**
 * Conflict Exception (409)
 */
export class ConflictException extends ApiException {
  constructor(
    message: string = 'Conflict',
    errorCode: ErrorCode = ErrorCode.CONFLICT,
    errors?: any,
  ) {
    super(errorCode, message, errors, HttpStatus.CONFLICT);
  }
}

/**
 * Internal Server Error Exception (500)
 */
export class InternalServerErrorException extends ApiException {
  constructor(
    message: string = 'Internal server error',
    errorCode: ErrorCode = ErrorCode.INTERNAL_SERVER_ERROR,
  ) {
    super(errorCode, message, undefined, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}

/**
 * Service Unavailable Exception (503)
 */
export class ServiceUnavailableException extends ApiException {
  constructor(
    message: string = 'Service unavailable',
    errorCode: ErrorCode = ErrorCode.SERVICE_UNAVAILABLE,
  ) {
    super(errorCode, message, undefined, HttpStatus.SERVICE_UNAVAILABLE);
  }
}
