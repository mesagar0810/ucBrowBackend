import { Migration } from '@mikro-orm/migrations';

export class Migration20260407010000_PopNullableCrop extends Migration {
  override async up(): Promise<void> {
    // crop_id was NOT NULL — make it nullable so a POP can be
    // created without specifying a crop or variety upfront.
    this.addSql(`
      ALTER TABLE "pop"
        ALTER COLUMN "crop_id" DROP NOT NULL
    `);
  }

  override async down(): Promise<void> {
    // Restore NOT NULL — rows with crop_id = NULL must be cleaned up
    // first or the constraint will fail.
    this.addSql(`
      UPDATE "pop" SET "crop_id" = NULL WHERE "crop_id" IS NULL
    `);
    this.addSql(`
      ALTER TABLE "pop"
        ALTER COLUMN "crop_id" SET NOT NULL
    `);
  }
}
