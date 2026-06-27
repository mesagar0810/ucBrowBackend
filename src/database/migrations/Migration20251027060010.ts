import { Migration } from '@mikro-orm/migrations';

export class Migration20251027060010_AddCropEntityAndUpdateCropPlan extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `create table "crops" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "crop_name" varchar(255) not null, constraint "crops_pkey" primary key ("id"));`,
    );
    this.addSql(
      `alter table "crops" add constraint "crops_crop_name_unique" unique ("crop_name");`,
    );

    this.addSql(
      `alter table "crop_plans" alter column "crop_id" drop default;`,
    );
    this.addSql(
      `alter table "crop_plans" alter column "crop_id" type uuid using ("crop_id"::text::uuid);`,
    );
    this.addSql(
      `alter table "crop_plans" add constraint "crop_plans_crop_id_foreign" foreign key ("crop_id") references "crops" ("id") on update cascade;`,
    );
  }

  override async down(): Promise<void> {
    this.addSql(
      `alter table "crop_plans" alter column "crop_id" type text using ("crop_id"::text);`,
    );

    this.addSql(
      `alter table "crop_plans" alter column "crop_id" type int using ("crop_id"::int);`,
    );
  }
}
