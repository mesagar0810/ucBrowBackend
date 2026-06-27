import { Migration } from '@mikro-orm/migrations';

/**
 * Add requirement-related fields to tasks:
 * - equipement_requirement (jsonb)
 * - input_requirement (jsonb)
 * - personel_requirment (integer)
 * - time_requirment (integer)
 */
export class Migration20260223120000_TaskRequirements extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      'ALTER TABLE "tasks" ' +
        'ADD COLUMN IF NOT EXISTS "equipement_requirement" jsonb NULL, ' +
        'ADD COLUMN IF NOT EXISTS "input_requirement" jsonb NULL, ' +
        'ADD COLUMN IF NOT EXISTS "personel_requirment" int NULL, ' +
        'ADD COLUMN IF NOT EXISTS "time_requirment" int NULL;',
    );
  }

  override async down(): Promise<void> {
    this.addSql(
      'ALTER TABLE "tasks" ' +
        'DROP COLUMN IF EXISTS "equipement_requirement", ' +
        'DROP COLUMN IF EXISTS "input_requirement", ' +
        'DROP COLUMN IF EXISTS "personel_requirment", ' +
        'DROP COLUMN IF EXISTS "time_requirment";',
    );
  }
}

