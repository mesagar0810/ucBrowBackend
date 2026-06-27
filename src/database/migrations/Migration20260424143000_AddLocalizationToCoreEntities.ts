import { Migration } from '@mikro-orm/migrations';

export class Migration20260424143000_AddLocalizationToCoreEntities extends Migration {
  override async up(): Promise<void> {
    this.addSql(`
      alter table "farms"
      add column if not exists "localization" jsonb null;
    `);

    this.addSql(`
      alter table "crops"
      add column if not exists "localization" jsonb null;
    `);

    this.addSql(`
      alter table "crop_varieties"
      add column if not exists "localization" jsonb null;
    `);

    this.addSql(`
      alter table "task_categories"
      add column if not exists "localization" jsonb null;
    `);
  }

  override async down(): Promise<void> {
    this.addSql(`
      alter table "task_categories"
      drop column if exists "localization";
    `);

    this.addSql(`
      alter table "crop_varieties"
      drop column if exists "localization";
    `);

    this.addSql(`
      alter table "crops"
      drop column if exists "localization";
    `);

    this.addSql(`
      alter table "farms"
      drop column if exists "localization";
    `);
  }
}
