import { PipeTransform, Injectable, BadRequestException } from '@nestjs/common';

/**
 * Pipe to validate and parse comma-separated enum values into an array
 * Supports both single values and comma-separated multiple values
 * Returns undefined if value is empty/null/undefined
 * Throws BadRequestException if any value is not in the allowed enum
 */
@Injectable()
export class ParseEnumArrayPipe<T extends string>
  implements PipeTransform<string | undefined, T[] | undefined>
{
  constructor(private readonly allowedValues: readonly T[]) {}

  transform(value: string | string[] | undefined): T[] | undefined {
    if (value === undefined || value === null || value === '') {
      return undefined;
    }
    const raw: string[] = Array.isArray(value)
      ? value.map((v) => (typeof v === 'string' ? v.trim() : String(v)))
      : value.split(',').map((v) => v.trim());
    const values = raw.filter((v) => v !== '');
    if (values.length === 0) {
      return undefined;
    }

    // Validate each value against allowed enum values
    for (const val of values) {
      if (!this.allowedValues.includes(val as T)) {
        throw new BadRequestException(
          `Invalid enum value: "${val}". Allowed values are: ${this.allowedValues.join(', ')}`,
        );
      }
    }

    // Return array (even if single value)
    return values as T[];
  }
}
