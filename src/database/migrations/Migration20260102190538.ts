import { Migration } from '@mikro-orm/migrations';

export class Migration20260102190538_CreateActivityAttachmentsTable extends Migration {
  override async up(): Promise<void> {
    // Create activity_attachments table
    this.addSql(
      `create table "activity_attachments" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "activity_id" uuid not null, "file_url" varchar(500) not null, "file_key" varchar(255) null, "file_type" text check ("file_type" in ('Image', 'Video', 'Document', 'Audio', 'Other')) not null, "uploaded_by_id" uuid null, constraint "activity_attachments_pkey" primary key ("id"));`,
    );

    // Add foreign key constraints
    this.addSql(
      `alter table "activity_attachments" add constraint "activity_attachments_activity_id_foreign" foreign key ("activity_id") references "activities" ("id") on update cascade on delete cascade;`,
    );

    this.addSql(
      `alter table "activity_attachments" add constraint "activity_attachments_uploaded_by_id_foreign" foreign key ("uploaded_by_id") references "users" ("id") on update cascade on delete set null;`,
    );

    // Create index on activity_id for better query performance
    this.addSql(
      `create index "activity_attachments_activity_id_index" on "activity_attachments" ("activity_id");`,
    );
  }

  override async down(): Promise<void> {
    // Drop index
    this.addSql(
      `drop index if exists "activity_attachments_activity_id_index";`,
    );

    // Drop foreign key constraints
    this.addSql(
      `alter table "activity_attachments" drop constraint if exists "activity_attachments_uploaded_by_id_foreign";`,
    );

    this.addSql(
      `alter table "activity_attachments" drop constraint if exists "activity_attachments_activity_id_foreign";`,
    );

    // Drop table
    this.addSql(`drop table if exists "activity_attachments";`);
  }
}

