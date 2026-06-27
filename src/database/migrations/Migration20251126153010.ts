import { Migration } from '@mikro-orm/migrations';

export class Migration20251126153010 extends Migration {
  override async up(): Promise<void> {
    // Drop foreign key constraints first (though they'll be dropped automatically with tables)
    // Drop tables in order: child tables first, then parent tables

    // Drop proof_attachments table (depends on proofs)
    this.addSql(`drop table if exists "proof_attachments" cascade;`);

    // Drop proofs table (depends on tasks)
    this.addSql(`drop table if exists "proofs" cascade;`);

    // Drop task_attachments table (depends on tasks)
    this.addSql(`drop table if exists "task_attachments" cascade;`);
  }

  override async down(): Promise<void> {
    // Recreate task_attachments table
    this.addSql(
      `create table "task_attachments" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "task_id" uuid not null, "file_url" varchar(500) not null, "file_name" varchar(255) null, "file_type" text check ("file_type" in ('Image', 'Video', 'Document', 'Audio', 'Other')) not null, "uploaded_by_id" uuid not null, constraint "task_attachments_pkey" primary key ("id"));`,
    );
    this.addSql(
      `alter table "task_attachments" add constraint "task_attachments_task_id_foreign" foreign key ("task_id") references "tasks" ("id") on update cascade on delete cascade;`,
    );
    this.addSql(
      `alter table "task_attachments" add constraint "task_attachments_uploaded_by_id_foreign" foreign key ("uploaded_by_id") references "users" ("id") on update cascade;`,
    );

    // Recreate proofs table
    this.addSql(
      `create table "proofs" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "task_id" uuid not null, "submitted_by_id" uuid not null, "status" text check ("status" in ('Submitted', 'Approved', 'Rejected')) not null default 'Submitted', "notes" text null, "reviewed_by_id" uuid null, "reviewed_at" timestamptz null, "review_comments" text null, constraint "proofs_pkey" primary key ("id"));`,
    );
    this.addSql(
      `alter table "proofs" add constraint "proofs_task_id_foreign" foreign key ("task_id") references "tasks" ("id") on update cascade on delete cascade;`,
    );
    this.addSql(
      `alter table "proofs" add constraint "proofs_submitted_by_id_foreign" foreign key ("submitted_by_id") references "users" ("id") on update cascade;`,
    );
    this.addSql(
      `alter table "proofs" add constraint "proofs_reviewed_by_id_foreign" foreign key ("reviewed_by_id") references "users" ("id") on update cascade on delete set null;`,
    );

    // Recreate proof_attachments table
    this.addSql(
      `create table "proof_attachments" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "proof_id" uuid not null, "file_url" varchar(500) not null, "file_name" varchar(255) null, "file_type" text check ("file_type" in ('Image', 'Video', 'Document', 'Audio', 'Other')) not null, "uploaded_by_id" uuid not null, constraint "proof_attachments_pkey" primary key ("id"));`,
    );
    this.addSql(
      `alter table "proof_attachments" add constraint "proof_attachments_proof_id_foreign" foreign key ("proof_id") references "proofs" ("id") on update cascade on delete cascade;`,
    );
    this.addSql(
      `alter table "proof_attachments" add constraint "proof_attachments_uploaded_by_id_foreign" foreign key ("uploaded_by_id") references "users" ("id") on update cascade;`,
    );
  }
}
