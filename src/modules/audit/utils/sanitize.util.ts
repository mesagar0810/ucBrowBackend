/**
 * Utility functions to sanitize sensitive data from audit logs
 */

const SENSITIVE_FIELDS = [
  'password',
  'token',
  'accessToken',
  'refreshToken',
  'authorization',
  'auth',
  'secret',
  'apiKey',
  'api_key',
  'privateKey',
  'private_key',
  'credentials',
];

/**
 * Recursively remove sensitive fields from an object.
 * Uses a WeakSet to detect and break circular references.
 */
export function sanitizeData(data: any, _seen = new WeakSet()): any {
  if (!data || typeof data !== 'object') {
    return data;
  }

  if (_seen.has(data)) {
    return '[Circular]';
  }
  _seen.add(data);

  if (Array.isArray(data)) {
    return data.map((item) => sanitizeData(item, _seen));
  }

  const sanitized: any = {};

  for (const [key, value] of Object.entries(data)) {
    const lowerKey = key.toLowerCase();

    if (
      SENSITIVE_FIELDS.some((field) => lowerKey.includes(field.toLowerCase()))
    ) {
      sanitized[key] = '[REDACTED]';
    } else if (value && typeof value === 'object') {
      sanitized[key] = sanitizeData(value, _seen);
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized;
}

/**
 * Sanitize authorization header - remove Basic auth credentials
 */
export function sanitizeHeaders(
  headers: Record<string, any>,
): Record<string, any> {
  const sanitized = { ...headers };

  if (sanitized.authorization) {
    const authHeader = sanitized.authorization;

    // If it's Basic auth, redact the credentials
    if (typeof authHeader === 'string' && authHeader.startsWith('Basic ')) {
      sanitized.authorization = 'Basic [REDACTED]';
    } else if (
      typeof authHeader === 'string' &&
      authHeader.startsWith('Bearer ')
    ) {
      // For Bearer tokens, keep the prefix but redact the token
      const parts = authHeader.split(' ');
      if (parts.length > 1) {
        sanitized.authorization = 'Bearer [REDACTED]';
      }
    }
  }

  return sanitizeData(sanitized);
}

/**
 * Extract resource name (entity name) and ID from endpoint
 * Resource = entity name (farm, user, observation, etc.)
 * ResourceId = the ID of the specific record being interacted with
 *
 * Examples:
 * - /farms/123 -> { resource: 'farm', resourceId: '123' }
 * - /farms -> { resource: 'farm', resourceId: null } (multiple records)
 * - /observations/mqtt/ingest -> { resource: 'observation', resourceId: null }
 * - /users/abc-123 -> { resource: 'user', resourceId: 'abc-123' }
 */
export function extractResourceInfo(
  endpoint: string,
  routeParams?: Record<string, any>,
): {
  resource?: string;
  resourceId?: string;
} {
  const result: { resource?: string; resourceId?: string } = {};

  // Remove query params from endpoint for pattern matching
  const pathOnly = endpoint.split('?')[0];

  // Common entity/resource patterns - match plural or singular
  const resourcePatterns = [
    { pattern: /^\/(farms|farm)(?:\/([^\/\?]+))?/i, name: 'farm' },
    { pattern: /^\/(plots|plot)(?:\/([^\/\?]+))?/i, name: 'plot' },
    { pattern: /^\/(users|user)(?:\/([^\/\?]+))?/i, name: 'user' },
    {
      pattern: /^\/(observations|observation)(?:\/([^\/\?]+))?/i,
      name: 'observation',
    },
    {
      pattern: /^\/(data-streams|data-stream)(?:\/([^\/\?]+))?/i,
      name: 'data-stream',
    },
    { pattern: /^\/(forecasts|forecast)(?:\/([^\/\?]+))?/i, name: 'forecast' },
    { pattern: /^\/(crops|crop)(?:\/([^\/\?]+))?/i, name: 'crop' },
    { pattern: /^\/(tasks|task)(?:\/([^\/\?]+))?/i, name: 'task' },
    {
      pattern: /^\/(crop-plans|crop-plan)(?:\/([^\/\?]+))?/i,
      name: 'crop-plan',
    },
    { pattern: /^\/(roles|role)(?:\/([^\/\?]+))?/i, name: 'role' },
    {
      pattern: /^\/(permissions|permission)(?:\/([^\/\?]+))?/i,
      name: 'permission',
    },
  ];

  // Skip patterns that are not actual resource IDs (special endpoints)
  const skipPatterns = [
    'mqtt',
    'ingest',
    'streams-by-entity',
    'values',
    'aggregated',
    'aggregation-metadata',
    'by-stream',
    'by-stream-and-entity',
    'by-asset',
    'by-name',
    'unique-names',
    'list',
  ];

  for (const { pattern, name } of resourcePatterns) {
    const match = pathOnly.match(pattern);
    if (match) {
      result.resource = name;
      // If there's a capture group 2 (the ID), use it only if it's not a special endpoint
      if (match[2] && !skipPatterns.includes(match[2].toLowerCase())) {
        // Also check if it looks like a UUID or valid ID (not a keyword)
        const isLikelyId =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            match[2],
          ) ||
          (/^[a-z0-9-]+$/i.test(match[2]) && match[2].length > 10);
        if (isLikelyId) {
          result.resourceId = match[2];
        }
      }
      break;
    }
  }

  // If route params are provided, use them (more reliable)
  if (routeParams && Object.keys(routeParams).length > 0) {
    const commonIdFields = [
      'id',
      'farmId',
      'plotId',
      'userId',
      'streamId',
      'cropId',
      'taskId',
      'cropPlanId',
      'roleId',
    ];
    for (const field of commonIdFields) {
      if (routeParams[field]) {
        result.resourceId = routeParams[field];
        if (!result.resource) {
          // Try to infer resource from field name
          result.resource = field.replace(/Id$/, '').toLowerCase();
        }
        break;
      }
    }
  }

  // If we found a resource but no ID, and the endpoint has a UUID-like pattern, try to extract it
  if (result.resource && !result.resourceId) {
    const uuidPattern =
      /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
    const uuidMatch = pathOnly.match(uuidPattern);
    if (uuidMatch) {
      result.resourceId = uuidMatch[0];
    }
  }

  return result;
}
