import { Migration } from '@mikro-orm/migrations';

/**
 * Align activities.status with Task status enum (same values as tasks.status).
 * - Normalize any existing activity status values to lowercase
 * - Add check constraint matching TaskStatus: todo, in_progress, on_hold, in_review, completed, cancelled
 */
export class Migration20260217000000_ActivityStatusTaskStatusEnum extends Migration {
  override async up(): Promise<void> {
    // Normalize: lowercase and trim existing status
    this.addSql(`UPDATE activities SET status = lower(trim(status)) WHERE status IS NOT NULL`);
    // Map spaced variants to enum
    this.addSql(`UPDATE activities SET status = 'in_progress' WHERE status IS NOT NULL AND status IN ('in progress', 'inprogress')`);
    this.addSql(`UPDATE activities SET status = 'on_hold' WHERE status IS NOT NULL AND status IN ('on hold', 'onhold')`);
    this.addSql(`UPDATE activities SET status = 'in_review' WHERE status IS NOT NULL AND status IN ('in review', 'inreview')`);
    // Clear any value that still doesn't match TaskStatus enum
    this.addSql(
      `UPDATE activities SET status = NULL WHERE status IS NOT NULL AND status NOT IN ('todo', 'in_progress', 'on_hold', 'in_review', 'completed', 'cancelled')`,
    );

    this.addSql(`ALTER TABLE activities DROP CONSTRAINT IF EXISTS activities_status_check`);
    this.addSql(
      `ALTER TABLE activities ADD CONSTRAINT activities_status_check CHECK (status IS NULL OR status IN ('todo', 'in_progress', 'on_hold', 'in_review', 'completed', 'cancelled'))`,
    );
  }

  override async down(): Promise<void> {
    this.addSql(`ALTER TABLE activities DROP CONSTRAINT IF EXISTS activities_status_check`);
  }
}
