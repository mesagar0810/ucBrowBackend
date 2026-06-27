import { Migration } from '@mikro-orm/migrations';

export class Migration20260428000000_AddAliastoPlots extends Migration {
  override async up(): Promise<void> {
    this.addSql(`
      alter table "plots"
      add column if not exists "alias" varchar(255) null;
    `);
  }

  override async down(): Promise<void> {
    this.addSql(`
      alter table "plots"
      drop column if exists "alias";
    `);
  }
}
