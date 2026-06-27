import 'dotenv/config';
// IMPORTANT: import Sentry instrumentation before any other application code.
import './instrument';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import compression from 'compression';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { TranslationInterceptor } from './modules/translation/translation.interceptor';
import { Logger } from 'nestjs-pino';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });

  // Use Pino logger
  const logger = app.get(Logger);
  app.useLogger(logger);

  // Enable compression for responses
  app.use(
    compression({
      filter: (req, res) => {
        if (req.headers['x-no-compression']) {
          // Don't compress responses if this header is present
          return false;
        }
        // Use compression filter function
        return compression.filter(req, res);
      },
      threshold: 1024, // Only compress responses larger than 1KB
      level: 6, // Compression level (0-9, 6 is default balance between speed and compression)
    }),
  );

  // Swagger/OpenAPI Configuration
  const config = new DocumentBuilder()
    .setTitle('UC Core API')
    .setDescription(
      'The UC Core API - Comprehensive agricultural management system',
    )
    .setVersion('1.0.0')
    .addTag('General', 'General endpoints')
    .addTag('Auth', 'Authentication endpoints')
    .addTag('Users', 'User management')
    .addTag('Farms', 'Farm management')
    .addTag('Plots', 'Plot management')
    .addTag('Crops', 'Crop management')
    .addTag('Crop Plans', 'Crop planning')
    .addTag('Tasks', 'Task management')
    .addTag('Task Categories', 'Task category management')
    .addTag('Proofs', 'Proof/evidence management')
    .addTag('Roles', 'Role management')
    .addTag('Permissions', 'Permission management')
    .addTag('Upload', 'File upload')
    .addTag('App Config', 'Application configuration')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter JWT token',
        in: 'header',
      },
      'JWT-auth',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
    },
  });

  // Enable global validation with detailed error messages
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Strip extra fields
      forbidNonWhitelisted: true, // Reject extra fields not in DTO
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
      // Enhanced validation error messages
      exceptionFactory: (errors) => {
        const validationErrors = errors.map((error) => ({
          field: error.property,
          message: Object.values(error.constraints || {}).join(', '),
          value: error.value,
        }));

        // Return a structured error response
        return new (require('@nestjs/common').BadRequestException)({
          errorCode: 'ERR_1002', // VALIDATION_ERROR
          message: 'Validation failed',
          errors: validationErrors,
        });
      },
    }),
  );

  // Enable global interceptors.
  // TranslationInterceptor is registered first so that, on the response path,
  // it runs AFTER TransformInterceptor and operates on serialized plain JSON.
  app.useGlobalInterceptors(
    app.get(TranslationInterceptor),
    new TransformInterceptor(),
  );

  // Enable global exception filters
  // Note: Order matters - more specific filters should come before general ones
  app.useGlobalFilters(
    new AllExceptionsFilter(), // Catches all exceptions
    new HttpExceptionFilter(), // Catches HTTP exceptions specifically
  );

  // Enable CORS
  app.enableCors();

  // Graceful shutdown
  app.enableShutdownHooks();

  const port = process.env.PORT ?? 3000;
  await app.listen(port);

  logger.log(`🚀 Application is running on: http://localhost:${port}`);
  logger.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
  logger.log(`📊 Log Level: ${process.env.LOG_LEVEL || 'debug'}`);
  logger.log(`✅ Standardized API response format enabled`);
  logger.log(`🗜️  Response compression enabled (threshold: 1KB)`);
  logger.log(`📚 Swagger documentation: http://localhost:${port}/api/docs`);
}

bootstrap().catch((error) => {
  console.error('Failed to start application:', error);
  process.exit(1);
});
