import { Migration } from '@mikro-orm/migrations';

export class Migration20251031085306 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `create table "asset_types" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "name" varchar(50) not null, "is_dynamic" boolean not null default false, "is_active" boolean not null default true, "description" text null, constraint "asset_types_pkey" primary key ("id"));`,
    );
    this.addSql(
      `alter table "asset_types" add constraint "asset_types_name_unique" unique ("name");`,
    );

    this.addSql(
      `create table "assets" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "asset_type_id" uuid not null, "name" varchar(100) not null, "external_id" varchar(64) null, "location" geometry(Geometry, 4326) null, "is_active" boolean not null default true, constraint "assets_pkey" primary key ("id"));`,
    );
    this.addSql(
      `comment on column "assets"."location" is 'GeoJSON Point stored as PostGIS geometry';`,
    );
    this.addSql(
      `create index "assets_asset_type_id_index" on "assets" ("asset_type_id");`,
    );
    this.addSql(
      `create index "assets_external_id_index" on "assets" ("external_id");`,
    );

    this.addSql(
      `create table "asset_assignments" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "asset_id" uuid not null, "entity_type" varchar(50) not null, "entity_id" varchar(64) not null, "entity_name" varchar(255) null, "assigned_from" timestamptz not null, "assigned_to" timestamptz null, constraint "asset_assignments_pkey" primary key ("id"));`,
    );
    this.addSql(
      `create index "asset_assignments_asset_id_index" on "asset_assignments" ("asset_id");`,
    );
    this.addSql(
      `create index "asset_assignments_entity_type_index" on "asset_assignments" ("entity_type");`,
    );
    this.addSql(
      `create index "asset_assignments_entity_id_index" on "asset_assignments" ("entity_id");`,
    );

    this.addSql(
      `create table "data_streams" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "asset_id" uuid not null, "name" varchar(80) not null, "unit" varchar(20) null, "data_type" varchar(20) not null, "is_forecast" boolean not null default false, "is_active" boolean not null default true, constraint "data_streams_pkey" primary key ("id"));`,
    );
    this.addSql(
      `create index "data_streams_asset_id_index" on "data_streams" ("asset_id");`,
    );

    this.addSql(
      `create table "forecast_runs" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "asset_id" uuid not null, "model_name" varchar(100) null, "issued_at" timestamptz not null, "horizon_hours" int not null, constraint "forecast_runs_pkey" primary key ("id"));`,
    );
    this.addSql(
      `create index "forecast_runs_asset_id_index" on "forecast_runs" ("asset_id");`,
    );
    this.addSql(
      `create index "forecast_runs_issued_at_index" on "forecast_runs" ("issued_at");`,
    );

    this.addSql(
      `create table "forecast_values" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "forecast_run_id" uuid not null, "data_stream_id" uuid not null, "valid_from" timestamptz not null, "value_numeric" numeric(10,0) null, "value_text" text null, "confidence_low" numeric(10,0) null, "confidence_high" numeric(10,0) null, "entity_type" varchar(50) null, "entity_id" varchar(64) null, "entity_name" varchar(255) null, constraint "forecast_values_pkey" primary key ("id"));`,
    );
    this.addSql(
      `create index "forecast_values_forecast_run_id_index" on "forecast_values" ("forecast_run_id");`,
    );
    this.addSql(
      `create index "forecast_values_data_stream_id_index" on "forecast_values" ("data_stream_id");`,
    );
    this.addSql(
      `create index "forecast_values_entity_type_index" on "forecast_values" ("entity_type");`,
    );
    this.addSql(
      `create index "forecast_values_entity_id_index" on "forecast_values" ("entity_id");`,
    );

    this.addSql(
      `create table "observations" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "data_stream_id" uuid not null, "observed_at" timestamptz not null, "value_numeric" real null, "value_text" text null, "location" geometry(Geometry, 4326) null, "entity_type" varchar(50) null, "entity_id" varchar(64) null, "entity_name" varchar(255) null, "quality_flag" smallint not null default 0, constraint "observations_pkey" primary key ("id"));`,
    );
    this.addSql(
      `comment on column "observations"."location" is 'GeoJSON Point stored as PostGIS geometry';`,
    );
    this.addSql(
      `create index "observations_data_stream_id_index" on "observations" ("data_stream_id");`,
    );
    this.addSql(
      `create index "observations_observed_at_index" on "observations" ("observed_at");`,
    );
    this.addSql(
      `create index "observations_entity_type_index" on "observations" ("entity_type");`,
    );
    this.addSql(
      `create index "observations_entity_id_index" on "observations" ("entity_id");`,
    );

    this.addSql(
      `alter table "assets" add constraint "assets_asset_type_id_foreign" foreign key ("asset_type_id") references "asset_types" ("id") on update cascade;`,
    );

    this.addSql(
      `alter table "asset_assignments" add constraint "asset_assignments_asset_id_foreign" foreign key ("asset_id") references "assets" ("id") on update cascade;`,
    );

    this.addSql(
      `alter table "data_streams" add constraint "data_streams_asset_id_foreign" foreign key ("asset_id") references "assets" ("id") on update cascade;`,
    );

    this.addSql(
      `alter table "forecast_runs" add constraint "forecast_runs_asset_id_foreign" foreign key ("asset_id") references "assets" ("id") on update cascade;`,
    );

    this.addSql(
      `alter table "forecast_values" add constraint "forecast_values_forecast_run_id_foreign" foreign key ("forecast_run_id") references "forecast_runs" ("id") on update cascade;`,
    );
    this.addSql(
      `alter table "forecast_values" add constraint "forecast_values_data_stream_id_foreign" foreign key ("data_stream_id") references "data_streams" ("id") on update cascade;`,
    );

    this.addSql(
      `alter table "observations" add constraint "observations_data_stream_id_foreign" foreign key ("data_stream_id") references "data_streams" ("id") on update cascade;`,
    );

    this.addSql(`drop index "farms_boundary_idx";`);

    this.addSql(
      `alter table "farms" alter column "boundary" type geometry(Geometry, 4326) using ("boundary"::geometry(Geometry, 4326));`,
    );

    this.addSql(`drop index "plots_boundary_idx";`);

    this.addSql(
      `alter table "plots" alter column "boundary" type geometry(Geometry, 4326) using ("boundary"::geometry(Geometry, 4326));`,
    );
  }

  override async down(): Promise<void> {
    this.addSql(
      `alter table "farms" alter column "boundary" type geometry using ("boundary"::geometry);`,
    );
    this.addSql(`create index "farms_boundary_idx" on "farms" ("boundary");`);

    this.addSql(
      `alter table "plots" alter column "boundary" type geometry using ("boundary"::geometry);`,
    );
    this.addSql(`create index "plots_boundary_idx" on "plots" ("boundary");`);
  }
}
