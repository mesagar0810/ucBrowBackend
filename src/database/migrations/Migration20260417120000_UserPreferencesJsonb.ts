import { Migration } from '@mikro-orm/migrations';

export class Migration20260417120000_UserPreferencesJsonb extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `alter table "users" add column if not exists "preferences" jsonb null;`,
    );
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "users" drop column if exists "preferences";`);
  }
}
