import { PipeTransform, Injectable, BadRequestException } from '@nestjs/common';

/**
 * Pipe to validate ISO 8601 date strings
 * Returns undefined if value is empty/null/undefined
 * Throws BadRequestException if date format is invalid
 */
@Injectable()
export class ParseDatePipe
  implements PipeTransform<string | undefined, string | undefined>
{
  transform(value: string | undefined): string | undefined {
    // Return undefined for empty values
    if (value === undefined || value === null || value === '') {
      return undefined;
    }

    // Try to parse the date
    const date = new Date(value);

    // Check if date is valid
    if (isNaN(date.getTime())) {
      throw new BadRequestException(
        `Invalid date format: "${value}". Expected ISO 8601 format (e.g., 2025-12-01T00:00:00Z)`,
      );
    }

    // Return the original string (will be parsed again in service)
    return value;
  }
}
