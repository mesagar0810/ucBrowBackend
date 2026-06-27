import { Injectable, LoggerService as NestLoggerService } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class LoggerService implements NestLoggerService {
  constructor(private readonly logger: PinoLogger) {}

  /**
   * Write a 'log' level log.
   */
  log(message: any, ...optionalParams: any[]) {
    this.logger.info(message, ...optionalParams);
  }

  /**
   * Write an 'error' level log.
   */
  error(message: any, ...optionalParams: any[]) {
    this.logger.error(message, ...optionalParams);
  }

  /**
   * Write a 'warn' level log.
   */
  warn(message: any, ...optionalParams: any[]) {
    this.logger.warn(message, ...optionalParams);
  }

  /**
   * Write a 'debug' level log.
   */
  debug(message: any, ...optionalParams: any[]) {
    this.logger.debug(message, ...optionalParams);
  }

  /**
   * Write a 'verbose' level log.
   */
  verbose(message: any, ...optionalParams: any[]) {
    this.logger.trace(message, ...optionalParams);
  }

  /**
   * Set logger context
   */
  setContext(context: string) {
    this.logger.setContext(context);
  }

  /**
   * Custom methods for structured logging
   */

  /**
   * Log database query
   */
  logQuery(query: string, params?: any, duration?: number) {
    this.logger.info({
      type: 'database',
      query,
      params,
      duration,
    });
  }

  /**
   * Log HTTP request
   */
  logRequest(
    method: string,
    url: string,
    statusCode: number,
    duration: number,
  ) {
    this.logger.info({
      type: 'http',
      method,
      url,
      statusCode,
      duration,
    });
  }

  /**
   * Log business event
   */
  logEvent(event: string, data?: any) {
    this.logger.info({
      type: 'event',
      event,
      ...data,
    });
  }

  /**
   * Log security event
   */
  logSecurity(event: string, data?: any) {
    this.logger.warn({
      type: 'security',
      event,
      ...data,
    });
  }

  /**
   * Log performance metric
   */
  logPerformance(operation: string, duration: number, metadata?: any) {
    this.logger.info({
      type: 'performance',
      operation,
      duration,
      ...metadata,
    });
  }

  /**
   * Log external API call
   */
  logExternalApi(
    service: string,
    endpoint: string,
    statusCode: number,
    duration: number,
  ) {
    this.logger.info({
      type: 'external_api',
      service,
      endpoint,
      statusCode,
      duration,
    });
  }
}
