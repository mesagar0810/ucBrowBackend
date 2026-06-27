import { Migration } from '@mikro-orm/migrations';

export class Migration20260216000000_ActivityAttachmentsMetadata extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `alter table "activity_attachments" add column if not exists "metadata" jsonb null;`,
    );
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "activity_attachments" drop column if exists "metadata";`);
  }
}
