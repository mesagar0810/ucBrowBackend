/**
 * Calculate the difference between two objects
 * Returns only the fields that have changed
 */
export function calculateDiff(
  oldData: Record<string, any>,
  newData: Record<string, any>,
): Record<string, any> {
  const changes: Record<string, any> = {};

  // Check for changed or new fields
  for (const key in newData) {
    if (shouldSkipField(key)) {
      continue;
    }

    const oldValue = oldData?.[key];
    const newValue = newData[key];

    if (!isEqual(oldValue, newValue)) {
      changes[key] = {
        from: oldValue,
        to: newValue,
      };
    }
  }

  // Check for deleted fields
  if (oldData) {
    for (const key in oldData) {
      if (shouldSkipField(key)) {
        continue;
      }

      if (!(key in newData)) {
        changes[key] = {
          from: oldData[key],
          to: undefined,
        };
      }
    }
  }

  return changes;
}

/**
 * Deep equality check for values
 */
function isEqual(a: any, b: any): boolean {
  if (a === b) return true;
  if (a == null || b == null) return false;
  if (typeof a !== typeof b) return false;

  // Handle Date objects
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime();
  }

  // Handle arrays
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((val, index) => isEqual(val, b[index]));
  }

  // Handle objects
  if (typeof a === 'object' && typeof b === 'object') {
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);

    if (keysA.length !== keysB.length) return false;

    return keysA.every((key) => isEqual(a[key], b[key]));
  }

  return false;
}

/**
 * Fields to skip when calculating diffs
 */
function shouldSkipField(fieldName: string): boolean {
  const skipFields = [
    'id',
    'createdAt',
    'updatedAt',
    'deletedAt',
    'created_at',
    'updated_at',
    'deleted_at',
  ];

  return skipFields.includes(fieldName);
}

/**
 * Sanitize data before storing in changelog
 * Remove sensitive fields, MikroORM metadata, and circular references
 * Only keep actual business data
 */
export function sanitizeForChangelog(data: any): Record<string, any> {
  if (!data || typeof data !== 'object') {
    return {};
  }

  // If it's a MikroORM entity with toJSON, use that first
  if (typeof data.toJSON === 'function') {
    try {
      data = data.toJSON();
    } catch (e) {
      // If toJSON fails, continue with raw data
    }
  }

  const sanitized: Record<string, any> = {};
  const seen = new WeakSet();

  // Fields to completely exclude (MikroORM internal metadata)
  const excludeFields = [
    '__helper',
    '__meta',
    '__platform',
    '__initialized',
    '__em',
    '__internal',
    '_property',
    '_populated',
    'owner',
    'items',
    'initialized',
    'dirty',
    'partial',
    'snapshot',
    'props',
    'primaryKeys',
    'filters',
    'hooks',
    'indexes',
    'uniques',
    'checks',
    'relations',
    'properties',
    'targetMeta',
    'referencingProperties',
    'bidirectionalRelations',
    'definedProperties',
    'propertyOrder',
    'uniqueProps',
    'getterProps',
    'comparableProps',
    'hydrateProps',
    'trackingProps',
    'concurrencyCheckKeys',
    'constructorParams',
    'toJsonParams',
    'pivotEntity',
    'fieldNames',
    'columnTypes',
    'runtimeType',
    'referencedPKs',
    'referencedColumnNames',
    'joinColumns',
    'inverseJoinColumns',
  ];

  function sanitizeValue(value: any, depth: number = 0): any {
    // Prevent deep nesting
    if (depth > 3) return '[Max Depth Reached]';

    if (value === null || value === undefined) {
      return value;
    }

    // Handle primitive types
    if (typeof value !== 'object') {
      return value;
    }

    // Handle circular references
    if (typeof value === 'object' && value !== null) {
      if (seen.has(value)) {
        return '[Circular Reference]';
      }
      seen.add(value);
    }

    // Handle Date objects
    if (value instanceof Date) {
      return value.toISOString();
    }

    // Handle arrays
    if (Array.isArray(value)) {
      return value.map((item) => sanitizeValue(item, depth + 1));
    }

    // Handle objects - only serialize plain data
    const sanitizedObj: Record<string, any> = {};

    for (const key in value) {
      // Skip if it's an excluded field
      if (excludeFields.includes(key)) {
        continue;
      }

      // Skip if it starts with underscore (internal property)
      if (key.startsWith('_')) {
        continue;
      }

      // Skip functions
      if (typeof value[key] === 'function') {
        continue;
      }

      // Redact sensitive fields
      if (shouldSkipSensitiveField(key)) {
        sanitizedObj[key] = '[REDACTED]';
        continue;
      }

      // Only process own properties
      if (value.hasOwnProperty(key)) {
        const val = value[key];

        // Skip complex MikroORM objects (Collection, Reference, etc.)
        if (
          val &&
          typeof val === 'object' &&
          val.constructor &&
          val.constructor.name &&
          ['Collection', 'Reference', 'IdentifiedReference'].includes(
            val.constructor.name,
          )
        ) {
          continue;
        }

        sanitizedObj[key] = sanitizeValue(val, depth + 1);
      }
    }

    return sanitizedObj;
  }

  return sanitizeValue(data);
}

/**
 * Check if field contains sensitive data
 */
function shouldSkipSensitiveField(fieldName: string): boolean {
  const sensitiveFields = [
    'password',
    'passwordHash',
    'password_hash',
    'token',
    'accessToken',
    'refreshToken',
    'access_token',
    'refresh_token',
    'secret',
    'apiKey',
    'api_key',
  ];

  return sensitiveFields.some((sensitive) =>
    fieldName.toLowerCase().includes(sensitive.toLowerCase()),
  );
}
