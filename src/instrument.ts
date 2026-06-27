// IMPORTANT: This file MUST be imported before anything else in main.ts so that
// Sentry can instrument the runtime as early as possible.
//
// Free-plan strategy (errors: 5k/mo, traces/spans quota is small):
//  - The SDK is only ENABLED when a DSN is present AND we're in production
//    (or SENTRY_ENABLE=true is set explicitly). This means local dev and tests
//    never consume quota.
//  - Tracing is sampled low (default 10%) and configurable via env.
//  - Logs and PII are OFF by default to conserve quota and protect user data.
//  - 4xx client errors are intentionally NOT sent (see AllExceptionsFilter);
//    only unhandled / 5xx errors are captured.
import * as Sentry from '@sentry/nestjs';

const dsn = process.env.SENTRY_DSN;
const environment =
  process.env.SENTRY_ENVIRONMENT || process.env.NODE_ENV || 'development';

// Only burn quota where it matters. Set SENTRY_ENABLE=true to force-enable
// (e.g. when debugging against the EU project from staging/local).
const enabled =
  Boolean(dsn) &&
  (environment === 'production' || process.env.SENTRY_ENABLE === 'true');

if (enabled) {
  Sentry.init({
    dsn,
    environment,
    release: process.env.SENTRY_RELEASE || undefined,

    // Tracing — keep sampling low on the free plan. Override with
    // SENTRY_TRACES_SAMPLE_RATE (e.g. 1.0 for short debugging windows).
    tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? 0.1),

    // Structured logs are a separate product/quota — off unless asked for.
    enableLogs: process.env.SENTRY_ENABLE_LOGS === 'true',

    // PII (IP addresses, request bodies, etc.) — off by default for privacy.
    sendDefaultPii: process.env.SENTRY_SEND_PII === 'true',

    // Drop routine noise that isn't actionable.
    ignoreErrors: [
      'NotFoundError',
      'UnauthorizedException',
      'ForbiddenException',
    ],
  });
}

export const sentryEnabled = enabled;
