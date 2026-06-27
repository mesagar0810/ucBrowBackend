import { PipeTransform, Injectable, BadRequestException } from '@nestjs/common';
import { isUUID } from 'class-validator';

/**
 * Pipe to validate and parse comma-separated UUID strings into an array
 * Supports both single values and comma-separated multiple values
 * Returns undefined if value is empty/null/undefined
 * Throws BadRequestException if any UUID is invalid
 */
@Injectable()
export class ParseUUIDArrayPipe
  implements PipeTransform<string | undefined, string[] | undefined>
{
  transform(value: string | undefined): string[] | undefined {
    // Return undefined for empty values
    if (value === undefined || value === null || value === '') {
      return undefined;
    }

    // Split by comma and trim whitespace
    const uuids = value
      .split(',')
      .map((uuid) => uuid.trim())
      .filter((uuid) => uuid !== '');

    // Validate each UUID
    for (const uuid of uuids) {
      if (!isUUID(uuid)) {
        throw new BadRequestException(
          `Invalid UUID format in comma-separated list: "${uuid}"`,
        );
      }
    }

    // Return array (even if single value)
    return uuids;
  }
}
