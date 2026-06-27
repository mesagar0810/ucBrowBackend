import { PipeTransform, Injectable } from '@nestjs/common';

/**
 * Pipe to parse comma-separated strings into an array
 * Supports both single values and comma-separated multiple values
 * Returns undefined if value is empty/null/undefined
 */
@Injectable()
export class ParseStringArrayPipe
  implements PipeTransform<string | undefined, string[] | undefined>
{
  transform(value: string | undefined): string[] | undefined {
    // Return undefined for empty values
    if (value === undefined || value === null || value === '') {
      return undefined;
    }

    // Split by comma and trim whitespace
    const strings = value
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s !== '');

    // Return array (even if single value)
    return strings;
  }
}

