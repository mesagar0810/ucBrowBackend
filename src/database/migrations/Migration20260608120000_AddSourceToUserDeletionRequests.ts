import { Migration } from '@mikro-orm/migrations';

export class Migration20260608120000_AddSourceToUserDeletionRequests extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `alter table "user_deletion_requests" add column if not exists "source" text null;`,
    );
  }

  override async down(): Promise<void> {
    this.addSql(
      `alter table "user_deletion_requests" drop column if exists "source";`,
    );
  }
}
