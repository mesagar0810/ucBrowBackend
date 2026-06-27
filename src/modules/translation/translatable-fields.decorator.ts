import { SetMetadata } from '@nestjs/common';

export const TRANSLATABLE_FIELDS_KEY = 'translatable_fields';

/**
 * Marks which response fields should be machine-translated based on the
 * request's Accept-Language header. Applied to GET handlers whose responses
 * contain user-facing free text (e.g. task title/description/instructions).
 */
export const TranslatableFields = (...fields: string[]) =>
  SetMetadata(TRANSLATABLE_FIELDS_KEY, fields);
