import { Migration } from '@mikro-orm/migrations';

export class Migration20250128000000 extends Migration {
    async up(): Promise<void> {
        // Add new timestamp fields for task status transitions
        this.addSql(
            'ALTER TABLE "tasks" ADD COLUMN "started_at" timestamp NULL;',
        );
        this.addSql(
            'ALTER TABLE "tasks" ADD COLUMN "cancelled_at" timestamp NULL;',
        );
        this.addSql(
            'ALTER TABLE "tasks" ADD COLUMN "cancellation_reason" text NULL;',
        );

        // Add comments for clarity
        this.addSql(
            'COMMENT ON COLUMN "tasks"."started_at" IS \'Timestamp when task was started (status changed to IN_PROGRESS)\';',
        );
        this.addSql(
            'COMMENT ON COLUMN "tasks"."cancelled_at" IS \'Timestamp when task was cancelled\';',
        );
        this.addSql(
            'COMMENT ON COLUMN "tasks"."cancellation_reason" IS \'Reason for task cancellation\';',
        );
    }

    async down(): Promise<void> {
        // Remove the added columns
        this.addSql('ALTER TABLE "tasks" DROP COLUMN "started_at";');
        this.addSql('ALTER TABLE "tasks" DROP COLUMN "cancelled_at";');
        this.addSql('ALTER TABLE "tasks" DROP COLUMN "cancellation_reason";');
    }
}
