import { Migration } from '@mikro-orm/migrations';

export class Migration20260113153603_add_sensor_onboarding_tables extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table "data_source_types" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "name" varchar(50) not null, "description" text null, "protocol" varchar(20) null, "config_schema" jsonb null, "is_active" boolean not null default true, constraint "data_source_types_pkey" primary key ("id"));`);
    this.addSql(`alter table "data_source_types" add constraint "data_source_types_name_unique" unique ("name");`);

    this.addSql(`create table "onboarding_templates" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "name" varchar(100) not null, "description" text null, "asset_type_id" uuid not null, "data_source_type_id" uuid not null, "default_connection_config" jsonb null, "default_data_mapping" jsonb null, "default_polling_interval" integer null, "data_stream_templates" jsonb null, "is_active" boolean not null default true, constraint "onboarding_templates_pkey" primary key ("id"));`);
    this.addSql(`alter table "onboarding_templates" add constraint "onboarding_templates_name_unique" unique ("name");`);
    this.addSql(`create index "onboarding_templates_asset_type_id_index" on "onboarding_templates" ("asset_type_id");`);
    this.addSql(`create index "onboarding_templates_data_source_type_id_index" on "onboarding_templates" ("data_source_type_id");`);

    this.addSql(`alter table "onboarding_templates" add constraint "onboarding_templates_asset_type_id_foreign" foreign key ("asset_type_id") references "asset_types" ("id") on update cascade;`);
    this.addSql(`alter table "onboarding_templates" add constraint "onboarding_templates_data_source_type_id_foreign" foreign key ("data_source_type_id") references "data_source_types" ("id") on update cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "onboarding_templates" drop constraint "onboarding_templates_data_source_type_id_foreign";`);
    this.addSql(`alter table "onboarding_templates" drop constraint "onboarding_templates_asset_type_id_foreign";`);

    this.addSql(`drop table if exists "onboarding_templates" cascade;`);

    this.addSql(`drop table if exists "data_source_types" cascade;`);
  }

}
