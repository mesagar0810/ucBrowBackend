import { Migration } from '@mikro-orm/migrations';

export class Migration20251121114118 extends Migration {
  override async up(): Promise<void> {
    // Rename odoo_code to odoo_id in crops table
    this.addSql(`alter table "crops" rename column "odoo_code" to "odoo_id";`);
    this.addSql(
      `alter table "crops" rename constraint "crops_odoo_code_unique" to "crops_odoo_id_unique";`,
    );

    // Add odoo_id to farms table
    this.addSql(`alter table "farms" add column "odoo_id" varchar(50) null;`);
    this.addSql(
      `alter table "farms" add constraint "farms_odoo_id_unique" unique ("odoo_id");`,
    );

    // Add plot_name and cultivated_area to plots table
    this.addSql(
      `alter table "plots" add column "plot_name" varchar(255) null;`,
    );
    this.addSql(
      `alter table "plots" add column "cultivated_area" decimal(10,4) null;`,
    );

    // Drop odoo_id from plots table if it exists (was added in previous migration but should be removed)
    this.addSql(
      `alter table "plots" drop constraint if exists "plots_odoo_id_unique";`,
    );
    this.addSql(`alter table "plots" drop column if exists "odoo_id";`);
  }

  override async down(): Promise<void> {
    // Remove columns from plots table
    this.addSql(`alter table "plots" drop column "cultivated_area";`);
    this.addSql(`alter table "plots" drop column "plot_name";`);

    // Remove odoo_id from farms table
    this.addSql(`alter table "farms" drop constraint "farms_odoo_id_unique";`);
    this.addSql(`alter table "farms" drop column "odoo_id";`);

    // Rename odoo_id back to odoo_code in crops table
    this.addSql(
      `alter table "crops" rename constraint "crops_odoo_id_unique" to "crops_odoo_code_unique";`,
    );
    this.addSql(`alter table "crops" rename column "odoo_id" to "odoo_code";`);
  }
}
