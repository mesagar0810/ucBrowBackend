import { Migration } from '@mikro-orm/migrations';

export class Migration20251202161959 extends Migration {
  override async up(): Promise<void> {
    // Create changelogs table
    this.addSql(`create table if not exists "changelogs" (
      "id" uuid not null default gen_random_uuid(),
      "created_at" timestamptz not null,
      "updated_at" timestamptz not null,
      "deleted_at" timestamptz null,
      "entity_type" varchar(100) not null,
      "entity_id" uuid not null,
      "action" text check ("action" in ('CREATE', 'UPDATE', 'DELETE')) not null,
      "old_data" jsonb null,
      "new_data" jsonb null,
      "changes" jsonb null,
      "triggered_by" text check ("triggered_by" in ('user', 'system', 'cron')) not null,
      "user_id" uuid null,
      "metadata" jsonb null,
      constraint "changelogs_pkey" primary key ("id")
    );`);

    // Create indexes
    this.addSql(
      `create index if not exists "changelogs_entity_type_index" on "changelogs" ("entity_type");`,
    );
    this.addSql(
      `create index if not exists "changelogs_entity_id_index" on "changelogs" ("entity_id");`,
    );
    this.addSql(
      `create index if not exists "changelogs_user_id_index" on "changelogs" ("user_id");`,
    );
    this.addSql(
      `create index if not exists "changelogs_created_at_index" on "changelogs" ("created_at");`,
    );
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "changelogs" cascade;`);
  }
}
