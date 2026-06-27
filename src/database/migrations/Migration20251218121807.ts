import { Migration } from '@mikro-orm/migrations';

export class Migration20251218121807 extends Migration {
  override async up(): Promise<void> {
    // Rename assigned_to_id column to assignee_id
    this.addSql(`
      alter table "tasks" 
      rename column "assigned_to_id" to "assignee_id";
    `);

    // Rename foreign key constraint
    this.addSql(`
      alter table "tasks" 
      rename constraint "tasks_assigned_to_id_foreign" to "tasks_assignee_id_foreign";
    `);

    // Add scheduled_date column
    this.addSql(`
      alter table "tasks" 
      add column if not exists "scheduled_date" timestamptz null;
    `);

    // Create index on scheduled_date for better query performance
    this.addSql(`
      create index if not exists "tasks_scheduled_date_index" on "tasks" ("scheduled_date");
    `);
  }

  override async down(): Promise<void> {
    // Remove scheduled_date column and index
    this.addSql(`
      drop index if exists "tasks_scheduled_date_index";
    `);

    this.addSql(`
      alter table "tasks" 
      drop column if exists "scheduled_date";
    `);

    // Rename foreign key constraint back
    this.addSql(`
      alter table "tasks" 
      rename constraint "tasks_assignee_id_foreign" to "tasks_assigned_to_id_foreign";
    `);

    // Rename assignee_id column back to assigned_to_id
    this.addSql(`
      alter table "tasks" 
      rename column "assignee_id" to "assigned_to_id";
    `);
  }
}

