import { Params } from 'nestjs-pino';
import { join } from 'path';
import { createStream } from 'rotating-file-stream';
import * as pino from 'pino';
import { existsSync, mkdirSync } from 'fs';

const isProduction = process.env.NODE_ENV === 'production';


let fileStream: any;
let errorFileStream: any;

if (!isProduction) {

  const logsDir = join(process.cwd(), 'logs');
  if (!existsSync(logsDir)) {
    mkdirSync(logsDir, { recursive: true });
  }


  fileStream = createStream('application.log', {
    path: logsDir,
    size: '10M',
    interval: '1d',
    maxFiles: 30,
    compress: 'gzip',
  });


  errorFileStream = createStream('error.log', {
    path: logsDir,
    size: '10M',
    interval: '1d',
    maxFiles: 30,
    compress: 'gzip',
  });
}

export const loggerConfig: Params = {
  pinoHttp: {
    name: 'uc-core',
    level: process.env.LOG_LEVEL || (isProduction ? 'info' : 'debug'),

    // Custom log format
    formatters: {
      level: (label: string) => {
        return { level: label.toUpperCase() };
      },
      bindings: (bindings: any) => {
        return {
          pid: bindings.pid,
          host: bindings.hostname,
          node_version: process.version,
        };
      },
    },

    // Timestamp format
    timestamp: () => `,"time":"${new Date().toISOString()}"`,

    // Redact sensitive information
    redact: {
      paths: [
        'req.headers.authorization',
        'req.headers.cookie',
        'req.body.password',
        'req.body.confirmPassword',
        'req.body.token',
        'req.body.refreshToken',
        'res.headers["set-cookie"]',
      ],
      remove: true,
    },

    // Custom serializers
    serializers: {
      req: (req: any) => ({
        id: req.id,
        method: req.method,
        url: req.url,
        path: req.raw?.url || req.url,
        query: req.query,
        params: req.params,
        headers: {
          host: req.headers?.host,
          'user-agent': req.headers?.['user-agent'],
          'content-type': req.headers?.['content-type'],
        },
        remoteAddress: req.remoteAddress,
        remotePort: req.remotePort,
      }),
      res: (res: any) => ({
        statusCode: res.statusCode,
        headers: {
          'content-type': res.headers?.['content-type'],
          'content-length': res.headers?.['content-length'],
        },
      }),
      err: pino.stdSerializers.err,
    },

    // Auto-logging request and response
    autoLogging: {
      ignore: (req: any) => {
        // Ignore health check endpoints
        return req.url === '/health' || req.url === '/metrics';
      },
    },

    // Custom log message
    customLogLevel: (req: any, res: any, err: any) => {
      if (res.statusCode >= 500 || err) {
        return 'error';
      }
      if (res.statusCode >= 400) {
        return 'warn';
      }
      if (res.statusCode >= 300) {
        return 'info';
      }
      return 'info';
    },

    customSuccessMessage: (req: any, res: any) => {
      return `${req.method} ${req.url} ${res.statusCode}`;
    },

    customErrorMessage: (req: any, res: any, err: any) => {
      return `${req.method} ${req.url} ${res.statusCode} - ${err.message}`;
    },

    stream: isProduction
      ? process.stdout
      : pino.multistream([
          { stream: process.stdout, level: 'info' },
          { stream: fileStream, level: 'info' },
          { stream: errorFileStream, level: 'error' },
        ]),

    // Performance monitoring
    customAttributeKeys: {
      req: 'request',
      res: 'response',
      err: 'error',
      responseTime: 'duration',
    },
  },
};
