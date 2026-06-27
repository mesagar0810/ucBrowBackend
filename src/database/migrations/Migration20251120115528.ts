import { Migration } from '@mikro-orm/migrations';

export class Migration20251120115528 extends Migration {
  override async up(): Promise<void> {
    // Rename table from varieties to crop_varieties
    this.addSql(`alter table "varieties" rename to "crop_varieties";`);

    // Rename index
    this.addSql(
      `alter index "idx_varieties_crop_id" rename to "idx_crop_varieties_crop_id";`,
    );

    // Rename unique constraint
    this.addSql(
      `alter table "crop_varieties" rename constraint "varieties_crop_id_variety_name_unique" to "crop_varieties_crop_id_variety_name_unique";`,
    );

    // Rename foreign key constraint
    this.addSql(
      `alter table "crop_varieties" rename constraint "varieties_crop_id_foreign" to "crop_varieties_crop_id_foreign";`,
    );

    // Rename primary key constraint
    this.addSql(
      `alter table "crop_varieties" rename constraint "varieties_pkey" to "crop_varieties_pkey";`,
    );
  }

  override async down(): Promise<void> {
    // Rename primary key constraint back
    this.addSql(
      `alter table "crop_varieties" rename constraint "crop_varieties_pkey" to "varieties_pkey";`,
    );

    // Rename foreign key constraint back
    this.addSql(
      `alter table "crop_varieties" rename constraint "crop_varieties_crop_id_foreign" to "varieties_crop_id_foreign";`,
    );

    // Rename unique constraint back
    this.addSql(
      `alter table "crop_varieties" rename constraint "crop_varieties_crop_id_variety_name_unique" to "varieties_crop_id_variety_name_unique";`,
    );

    // Rename index back
    this.addSql(
      `alter index "idx_crop_varieties_crop_id" rename to "idx_varieties_crop_id";`,
    );

    // Rename table back
    this.addSql(`alter table "crop_varieties" rename to "varieties";`);
  }
}
