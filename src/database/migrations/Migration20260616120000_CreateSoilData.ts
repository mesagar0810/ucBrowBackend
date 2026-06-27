import { Migration } from '@mikro-orm/migrations';

export class Migration20260616120000_CreateSoilData extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `create table if not exists "soil_data" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "source" varchar(50) not null default 'NEOPERK', "payload" jsonb not null, constraint "soil_data_pkey" primary key ("id"));`,
    );
    this.addSql(
      `create index if not exists "soil_data_source_index" on "soil_data" ("source");`,
    );
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "soil_data" cascade;`);
  }
}
