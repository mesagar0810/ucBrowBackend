/**
 * Converts a string to snake_case
 * Handles spaces, special characters, and converts to lowercase with underscores
 */
export function toSnakeCase(str: string): string {
  return str
    .trim()
    .replace(/\s+/g, '_') // Replace spaces with underscores
    .replace(/[^\w\s-]/g, '') // Remove special characters except word chars, spaces, and hyphens
    .replace(/-/g, '_') // Replace hyphens with underscores
    .replace(/_+/g, '_') // Replace multiple underscores with single underscore
    .toLowerCase()
    .replace(/^_+|_+$/g, ''); // Remove leading/trailing underscores
}

/**
 * Converts snake_case back to original stream name format
 * Since we can't perfectly reconstruct the original, we'll try to find the stream
 * by matching snake_case versions. This function helps with the conversion logic.
 *
 * For exact matching, we'll need to query the database to find streams whose
 * snake_case version matches the input.
 */
export function snakeCaseToStreamName(snakeCase: string): string {
  // Convert snake_case to a format that can match stream names
  // Replace underscores with spaces and capitalize words
  return snakeCase
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

/**
 * Converts shorthand interval format to PostgreSQL interval format
 * Examples: "1h" -> "1 hour", "5m" -> "5 minutes", "1d" -> "1 day"
 */
export function convertIntervalShorthand(shorthand: string): string {
  const intervalMap: Record<string, string> = {
    '1m': '1 minute',
    '5m': '5 minutes',
    '15m': '15 minutes',
    '30m': '30 minutes',
    '1h': '1 hour',
    '3h': '3 hours',
    '6h': '6 hours',
    '12h': '12 hours',
    '1d': '1 day',
    '1w': '1 week',
    '1M': '1 month',
  };

  // If it's already in the full format, return as is
  if (
    shorthand.includes(' ') &&
    /^\d+\s+(second|minute|hour|day|week|month|year)s?$/i.test(shorthand.trim())
  ) {
    return shorthand.trim();
  }

  // Convert shorthand to full format
  const normalized = shorthand.toLowerCase();
  if (intervalMap[normalized]) {
    return intervalMap[normalized];
  }

  // If not found in map, try to parse custom formats like "2h" -> "2 hours"
  const match = normalized.match(/^(\d+)([mhdwM])$/);
  if (match) {
    const [, number, unit] = match;
    const unitMap: Record<string, string> = {
      m: 'minute',
      h: 'hour',
      d: 'day',
      w: 'week',
      M: 'month',
    };
    const fullUnit = unitMap[unit];
    if (fullUnit) {
      return `${number} ${fullUnit}${parseInt(number) > 1 ? 's' : ''}`;
    }
  }

  // If can't parse, return as is (will be validated later)
  return shorthand;
}
