import { Migration } from '@mikro-orm/migrations';

export class Migration20260407000000_PopDraftMechanism extends Migration {
  override async up(): Promise<void> {
    // ----------------------------------------------------------------
    // 1. Make version nullable — drafts have no version number yet;
    //    a version string is only assigned at publish time.
    // ----------------------------------------------------------------
    this.addSql(`
      ALTER TABLE "pop_versions"
        ALTER COLUMN "version" DROP NOT NULL
    `);

    // ----------------------------------------------------------------
    // 2. Unique partial index — at most ONE draft per POP at a time.
    //    The DB enforces this; the service adds application-level guard
    //    for a clearer error message.
    // ----------------------------------------------------------------
    this.addSql(`
      CREATE UNIQUE INDEX "pop_versions_one_draft_per_pop"
        ON "pop_versions" ("pop_id")
        WHERE "status" = 'DRAFT'
    `);
  }

  override async down(): Promise<void> {
    // ----------------------------------------------------------------
    // 1. Drop the draft uniqueness index
    // ----------------------------------------------------------------
    this.addSql(`
      DROP INDEX IF EXISTS "pop_versions_one_draft_per_pop"
    `);

    // ----------------------------------------------------------------
    // 2. Restore NOT NULL on version.
    //    Any existing draft rows (version IS NULL) must be cleaned up
    //    first or they will block this column constraint.
    // ----------------------------------------------------------------
    this.addSql(`
      DELETE FROM "pop_versions" WHERE "version" IS NULL
    `);
    this.addSql(`
      ALTER TABLE "pop_versions"
        ALTER COLUMN "version" SET NOT NULL
    `);
  }
}
