import { Migration } from '@mikro-orm/migrations';

export class Migration20260406100000_PopRefactor extends Migration {
  override async up(): Promise<void> {
    // ----------------------------------------------------------------
    // 1. pop table — remove pop_type, add description
    // ----------------------------------------------------------------
    this.addSql(`ALTER TABLE "pop" DROP COLUMN IF EXISTS "pop_type"`);
    this.addSql(`ALTER TABLE "pop" ADD COLUMN IF NOT EXISTS "description" text NULL`);

    // ----------------------------------------------------------------
    // 2. pop_versions — replace author/reviewer varchar with user FKs
    // ----------------------------------------------------------------
    this.addSql(`ALTER TABLE "pop_versions" DROP COLUMN IF EXISTS "author"`);
    this.addSql(`ALTER TABLE "pop_versions" DROP COLUMN IF EXISTS "reviewer"`);

    this.addSql(`ALTER TABLE "pop_versions" ADD COLUMN IF NOT EXISTS "author_id" uuid NULL`);
    this.addSql(`ALTER TABLE "pop_versions" ADD COLUMN IF NOT EXISTS "reviewer_id" uuid NULL`);

    this.addSql(`
      ALTER TABLE "pop_versions"
        ADD CONSTRAINT "pop_versions_author_id_foreign"
          FOREIGN KEY ("author_id") REFERENCES "users" ("id")
          ON UPDATE CASCADE ON DELETE SET NULL
    `);
    this.addSql(`
      ALTER TABLE "pop_versions"
        ADD CONSTRAINT "pop_versions_reviewer_id_foreign"
          FOREIGN KEY ("reviewer_id") REFERENCES "users" ("id")
          ON UPDATE CASCADE ON DELETE SET NULL
    `);

    // ----------------------------------------------------------------
    // 3. Update status enum values and default on pop_versions
    // ----------------------------------------------------------------
    this.addSql(`ALTER TABLE "pop_versions" DROP CONSTRAINT IF EXISTS "pop_versions_status_check"`);

    // Migrate any old status values to the nearest new equivalent
    this.addSql(`UPDATE "pop_versions" SET "status" = 'PUBLISHED' WHERE "status" = 'ARCHIVED'`);
    this.addSql(`UPDATE "pop_versions" SET "status" = 'PENDING_REVIEW' WHERE "status" = 'REVIEW'`);

    this.addSql(`
      ALTER TABLE "pop_versions"
        ADD CONSTRAINT "pop_versions_status_check"
        CHECK ("status" IN ('DRAFT', 'PENDING_REVIEW', 'CHANGES_REQUESTED', 'PUBLISHED'))
    `);

    this.addSql(`ALTER TABLE "pop_versions" ALTER COLUMN "status" SET DEFAULT 'PUBLISHED'`);
  }

  override async down(): Promise<void> {
    // ----------------------------------------------------------------
    // 1. Revert status changes on pop_versions
    // ----------------------------------------------------------------
    this.addSql(`ALTER TABLE "pop_versions" ALTER COLUMN "status" SET DEFAULT 'DRAFT'`);
    this.addSql(`ALTER TABLE "pop_versions" DROP CONSTRAINT IF EXISTS "pop_versions_status_check"`);
    this.addSql(`UPDATE "pop_versions" SET "status" = 'REVIEW' WHERE "status" = 'PENDING_REVIEW'`);
    this.addSql(`UPDATE "pop_versions" SET "status" = 'ARCHIVED' WHERE "status" = 'CHANGES_REQUESTED'`);
    this.addSql(`
      ALTER TABLE "pop_versions"
        ADD CONSTRAINT "pop_versions_status_check"
        CHECK ("status" IN ('DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED'))
    `);

    // ----------------------------------------------------------------
    // 2. Revert author_id / reviewer_id FKs
    // ----------------------------------------------------------------
    this.addSql(`
      ALTER TABLE "pop_versions"
        DROP CONSTRAINT IF EXISTS "pop_versions_author_id_foreign",
        DROP CONSTRAINT IF EXISTS "pop_versions_reviewer_id_foreign"
    `);
    this.addSql(`ALTER TABLE "pop_versions" DROP COLUMN IF EXISTS "author_id"`);
    this.addSql(`ALTER TABLE "pop_versions" DROP COLUMN IF EXISTS "reviewer_id"`);
    this.addSql(`ALTER TABLE "pop_versions" ADD COLUMN "author" varchar(255) NULL`);
    this.addSql(`ALTER TABLE "pop_versions" ADD COLUMN "reviewer" varchar(255) NULL`);

    // ----------------------------------------------------------------
    // 3. Revert pop table
    // ----------------------------------------------------------------
    this.addSql(`ALTER TABLE "pop" DROP COLUMN IF EXISTS "description"`);
    this.addSql(`
      ALTER TABLE "pop"
        ADD COLUMN "pop_type" text NOT NULL DEFAULT 'ACTUAL'
        CHECK ("pop_type" IN ('ACTUAL', 'PLANNED', 'TEMPLATE'))
    `);
  }
}
