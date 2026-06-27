import { Migration } from '@mikro-orm/migrations';

/**
 * Convert pop_versions.version from varchar(20) to integer.
 *
 * Existing rows have values like '1.0', '2.0', '3.0'.
 * We strip the fractional part (everything after '.') and cast to integer.
 * NULL rows (draft rows) are left as NULL.
 */
export class Migration20260407020000_PopVersionInteger extends Migration {
  override async up(): Promise<void> {
    // Step 1: add a temporary integer column
    this.addSql(`
      ALTER TABLE "pop_versions"
        ADD COLUMN "version_int" integer
    `);

    // Step 2: populate it from the existing text column (handles '1.0' → 1, NULL → NULL)
    this.addSql(`
      UPDATE "pop_versions"
        SET "version_int" = SPLIT_PART("version", '.', 1)::integer
        WHERE "version" IS NOT NULL
    `);

    // Step 3: drop the old text column
    this.addSql(`
      ALTER TABLE "pop_versions"
        DROP COLUMN "version"
    `);

    // Step 4: rename the new column to "version"
    this.addSql(`
      ALTER TABLE "pop_versions"
        RENAME COLUMN "version_int" TO "version"
    `);
  }

  override async down(): Promise<void> {
    // Reverse: integer → varchar(20) with '.0' suffix
    this.addSql(`
      ALTER TABLE "pop_versions"
        ADD COLUMN "version_text" varchar(20)
    `);

    this.addSql(`
      UPDATE "pop_versions"
        SET "version_text" = "version"::text || '.0'
        WHERE "version" IS NOT NULL
    `);

    this.addSql(`
      ALTER TABLE "pop_versions"
        DROP COLUMN "version"
    `);

    this.addSql(`
      ALTER TABLE "pop_versions"
        RENAME COLUMN "version_text" TO "version"
    `);
  }
}
