import { Migration } from '@mikro-orm/migrations';

export class Migration20260409113000_VarietyCodeColumn extends Migration {
  override async up(): Promise<void> {
    this.addSql(`alter table "crop_varieties" rename column "variety_code" to "code";`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "crop_varieties" rename column "code" to "variety_code";`);
  }
}

