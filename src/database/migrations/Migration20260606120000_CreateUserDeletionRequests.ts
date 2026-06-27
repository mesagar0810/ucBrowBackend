import { Migration } from '@mikro-orm/migrations';

export class Migration20260606120000_CreateUserDeletionRequests extends Migration {
  override async up(): Promise<void> {
    this.addSql(`
      create table if not exists "user_deletion_requests" (
        "id" uuid not null default gen_random_uuid(),
        "created_at" timestamptz not null,
        "updated_at" timestamptz not null,
        "deleted_at" timestamptz null,
        "user_id" uuid not null,
        "reason" text null,
        "status" varchar(255) not null default 'PENDING',
        constraint "user_deletion_requests_pkey" primary key ("id")
      );
    `);
    this.addSql(`
      alter table "user_deletion_requests"
      add constraint "user_deletion_requests_user_id_foreign"
      foreign key ("user_id") references "users" ("id") on update cascade;
    `);
    this.addSql(
      `create index if not exists "idx_user_deletion_requests_user_id" on "user_deletion_requests" ("user_id");`,
    );
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "user_deletion_requests";`);
  }
}
