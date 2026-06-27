import { Migration } from '@mikro-orm/migrations';

/**
 * Performance indexes for tasks, activities, and activity_attachments.
 * Uses IF NOT EXISTS / conditional creates to avoid duplicating prod indexes:
 * - tasks_scheduled_date_index
 * - activity_attachments_activity_id_index
 */
export class Migration20260529120000_TaskActivityPerformanceIndexes extends Migration {
  override async up(): Promise<void> {
    // --- tasks ---
    this.addSql(
      `create index if not exists "idx_tasks_farm_deleted" on "tasks" ("farm_id", "deleted_at");`,
    );
    this.addSql(
      `create index if not exists "idx_tasks_assignee_deleted" on "tasks" ("assignee_id", "deleted_at");`,
    );
    this.addSql(
      `create index if not exists "idx_tasks_status" on "tasks" ("status");`,
    );
    this.addSql(
      `create index if not exists "idx_tasks_created_at" on "tasks" ("created_at");`,
    );
    this.addSql(
      `create index if not exists "idx_tasks_category_id" on "tasks" ("category_id");`,
    );
    this.addSql(
      `create index if not exists "idx_tasks_plot_id" on "tasks" ("plot_id") where "deleted_at" is null;`,
    );
    this.addSql(
      `create index if not exists "idx_tasks_cultivation_id" on "tasks" ("cultivation_id") where "deleted_at" is null;`,
    );
    this.addSql(
      `create index if not exists "idx_tasks_completed_at" on "tasks" ("completed_at") where "completed_at" is not null;`,
    );

    // Partial indexes for the hottest list queries (not expressible via @Index decorator)
    this.addSql(
      `create index if not exists "idx_tasks_active_farm_status" on "tasks" ("farm_id", "status") where "deleted_at" is null;`,
    );
    this.addSql(
      `create index if not exists "idx_tasks_active_assignee_status" on "tasks" ("assignee_id", "status") where "deleted_at" is null;`,
    );

    // --- activities ---
    this.addSql(
      `create index if not exists "idx_activities_task_created" on "activities" ("task_id", "created_at" desc);`,
    );
    this.addSql(
      `create index if not exists "idx_activities_farm_created" on "activities" ("farm_id", "created_at" desc);`,
    );
    this.addSql(
      `create index if not exists "idx_activities_executor_created" on "activities" ("executor_id", "created_at" desc);`,
    );
    this.addSql(
      `create index if not exists "idx_activities_status_created" on "activities" ("status", "created_at" desc);`,
    );

    // --- activity_attachments (skip if legacy index name already exists) ---
    this.addSql(`
      do $$
      begin
        if not exists (
          select 1 from pg_indexes
          where schemaname = 'public'
            and tablename = 'activity_attachments'
            and indexname in (
              'activity_attachments_activity_id_index',
              'idx_activity_attachments_activity_id'
            )
        ) then
          create index "idx_activity_attachments_activity_id"
            on "activity_attachments" ("activity_id");
        end if;
      end $$;
    `);
  }

  override async down(): Promise<void> {
    this.addSql(`drop index if exists "idx_tasks_farm_deleted";`);
    this.addSql(`drop index if exists "idx_tasks_assignee_deleted";`);
    this.addSql(`drop index if exists "idx_tasks_status";`);
    this.addSql(`drop index if exists "idx_tasks_created_at";`);
    this.addSql(`drop index if exists "idx_tasks_category_id";`);
    this.addSql(`drop index if exists "idx_tasks_plot_id";`);
    this.addSql(`drop index if exists "idx_tasks_cultivation_id";`);
    this.addSql(`drop index if exists "idx_tasks_completed_at";`);
    this.addSql(`drop index if exists "idx_tasks_active_farm_status";`);
    this.addSql(`drop index if exists "idx_tasks_active_assignee_status";`);
    this.addSql(`drop index if exists "idx_activities_task_created";`);
    this.addSql(`drop index if exists "idx_activities_farm_created";`);
    this.addSql(`drop index if exists "idx_activities_executor_created";`);
    this.addSql(`drop index if exists "idx_activities_status_created";`);
    this.addSql(
      `drop index if exists "idx_activity_attachments_activity_id";`,
    );
  }
}
