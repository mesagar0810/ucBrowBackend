import { Migration } from '@mikro-orm/migrations';

export class Migration20260105220513_RemoveActivityAttachmentsJsonbColumn extends Migration {
  override async up(): Promise<void> {
    // Drop the old jsonb attachments column from activities table
    // This column is being replaced by the activity_attachments table relationship
    this.addSql(
      `alter table "activities" drop column if exists "attachments";`,
    );
  }

  override async down(): Promise<void> {
    // Re-add the jsonb attachments column if needed for rollback
    this.addSql(
      `alter table "activities" add column if not exists "attachments" jsonb null;`,
    );
  }
}

