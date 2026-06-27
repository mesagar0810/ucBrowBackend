import { Migration } from '@mikro-orm/migrations';

export class Migration20260424150000_AddLocalizationToUsers extends Migration {
  override async up(): Promise<void> {
    this.addSql(`
      alter table "users"
      add column if not exists "localization" jsonb null;
    `);
  }

  override async down(): Promise<void> {
    this.addSql(`
      alter table "users"
      drop column if exists "localization";
    `);
  }
}
