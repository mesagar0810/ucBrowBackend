import { Migration } from '@mikro-orm/migrations';

export class Migration20260413080000_SwiStatusConstraint extends Migration {
  async up(): Promise<void> {
    // The previous migration (Migration20260410062824) dropped swi_status_check
    // and lowercased the data but never re-added the constraint with new lowercase values.
    // Re-add constaint with lowercase enum values to match SwiStatus enum.
    this.addSql(
      `alter table "swi" drop constraint if exists "swi_status_check";`,
    );
    this.addSql(
      `update "swi" set "status" = lower("status") where "status" ~ '[A-Z]';`,
    );
    this.addSql(
      `alter table "swi" add constraint "swi_status_check" check ("status" in ('draft', 'review', 'published', 'archived'));`,
    );
  }

  async down(): Promise<void> {
    this.addSql(
      `alter table "swi" drop constraint if exists "swi_status_check";`,
    );
    this.addSql(
      `update "swi" set "status" = upper("status");`,
    );
    this.addSql(
      `alter table "swi" add constraint "swi_status_check" check ("status" in ('DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED'));`,
    );
  }
}
