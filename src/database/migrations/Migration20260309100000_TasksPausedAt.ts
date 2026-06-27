import { Migration } from '@mikro-orm/migrations';

export class Migration20260309100000_TasksPausedAt extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      'ALTER TABLE "tasks" ADD COLUMN "paused_at" timestamptz NULL',
    );
  }

  override async down(): Promise<void> {
    this.addSql('ALTER TABLE "tasks" DROP COLUMN "paused_at"');
  }
}
