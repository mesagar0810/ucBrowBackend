import { Migration } from '@mikro-orm/migrations';

export class Migration20260616130000_CreateGroups extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `create table if not exists "groups" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "name" varchar(255) not null, "type" varchar(50) null, constraint "groups_pkey" primary key ("id"));`,
    );
    this.addSql(
      `create index if not exists "groups_type_index" on "groups" ("type");`,
    );

    this.addSql(
      `create table if not exists "group_farms" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "group_id" uuid not null, "farm_id" uuid not null, constraint "group_farms_pkey" primary key ("id"));`,
    );
    this.addSql(
      `alter table "group_farms" add constraint "group_farms_group_id_farm_id_unique" unique ("group_id", "farm_id");`,
    );

    this.addSql(
      `create table if not exists "group_supervisors" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "group_id" uuid not null, "user_id" uuid not null, constraint "group_supervisors_pkey" primary key ("id"));`,
    );
    this.addSql(
      `alter table "group_supervisors" add constraint "group_supervisors_group_id_user_id_unique" unique ("group_id", "user_id");`,
    );

    this.addSql(
      `alter table "group_farms" add constraint "group_farms_group_id_foreign" foreign key ("group_id") references "groups" ("id") on update cascade on delete cascade;`,
    );
    this.addSql(
      `alter table "group_farms" add constraint "group_farms_farm_id_foreign" foreign key ("farm_id") references "farms" ("id") on update cascade on delete cascade;`,
    );
    this.addSql(
      `alter table "group_supervisors" add constraint "group_supervisors_group_id_foreign" foreign key ("group_id") references "groups" ("id") on update cascade on delete cascade;`,
    );
    this.addSql(
      `alter table "group_supervisors" add constraint "group_supervisors_user_id_foreign" foreign key ("user_id") references "users" ("id") on update cascade on delete cascade;`,
    );
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "group_supervisors" cascade;`);
    this.addSql(`drop table if exists "group_farms" cascade;`);
    this.addSql(`drop table if exists "groups" cascade;`);
  }
}
