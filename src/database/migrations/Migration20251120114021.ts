import { Migration } from '@mikro-orm/migrations';

export class Migration20251120114021 extends Migration {
  override async up(): Promise<void> {
    // Add cycles column to varieties table
    this.addSql(`alter table "varieties" add column "cycles" jsonb null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "varieties" drop column "cycles";`);
  }
}
