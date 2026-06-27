import { Migration } from '@mikro-orm/migrations';

export class Migration20251120000000 extends Migration {
  override async up(): Promise<void> {
    // Create harvest_type_enum
    this.addSql(
      `create type "harvest_type_enum" as enum ('single_harvest', 'multi_harvest');`,
    );

    // Create varieties table
    this.addSql(
      `create table "varieties" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null default CURRENT_TIMESTAMP, "updated_at" timestamptz not null default CURRENT_TIMESTAMP, "deleted_at" timestamptz null, "crop_id" uuid not null, "variety_name" varchar(255) not null, "variety_code" varchar(50) null, "harvest_type" harvest_type_enum not null, "description" text null, constraint "varieties_pkey" primary key ("id"));`,
    );

    // Create unique constraint on (crop_id, variety_name)
    this.addSql(
      `alter table "varieties" add constraint "varieties_crop_id_variety_name_unique" unique ("crop_id", "variety_name");`,
    );

    // Create index on crop_id
    this.addSql(
      `create index "idx_varieties_crop_id" on "varieties" ("crop_id");`,
    );

    // Add foreign key constraint
    this.addSql(
      `alter table "varieties" add constraint "varieties_crop_id_foreign" foreign key ("crop_id") references "crops" ("id") on update cascade;`,
    );

    // Add farm_code to farms table
    this.addSql(`alter table "farms" add column "farm_code" varchar(50) null;`);
    this.addSql(
      `alter table "farms" add constraint "farms_farm_code_unique" unique ("farm_code");`,
    );

    // Add odoo_code to crops table
    this.addSql(`alter table "crops" add column "odoo_code" varchar(50) null;`);
    this.addSql(
      `alter table "crops" add constraint "crops_odoo_code_unique" unique ("odoo_code");`,
    );
  }

  override async down(): Promise<void> {
    this.addSql(
      `alter table "crops" drop constraint "crops_odoo_code_unique";`,
    );
    this.addSql(`alter table "crops" drop column "odoo_code";`);

    this.addSql(
      `alter table "farms" drop constraint "farms_farm_code_unique";`,
    );
    this.addSql(`alter table "farms" drop column "farm_code";`);

    this.addSql(
      `alter table "varieties" drop constraint "varieties_crop_id_foreign";`,
    );
    this.addSql(`drop index "idx_varieties_crop_id";`);
    this.addSql(
      `alter table "varieties" drop constraint "varieties_crop_id_variety_name_unique";`,
    );
    this.addSql(`drop table "varieties";`);
    this.addSql(`drop type "harvest_type_enum";`);
  }
}
