import { Migration } from '@mikro-orm/migrations';

export class Migration20251202201253_AddTaskAttachmentsAndActivityFields extends Migration {
  override async up(): Promise<void> {
    // Add attachments column to tasks table
    this.addSql(`alter table "tasks" add column "attachments" jsonb null;`);

    // Add new columns to activities table
    this.addSql(
      `alter table "activities" add column "geo_location" geometry(Point, 4326) null;`,
    );
    this.addSql(
      `alter table "activities" add column "labour_count" integer null;`,
    );
    this.addSql(
      `alter table "activities" add column "labour_hours" float null;`,
    );
    this.addSql(
      `alter table "activities" add column "input_usage" jsonb null;`,
    );
    this.addSql(
      `alter table "activities" add column "machinery_usage" jsonb null;`,
    );
    this.addSql(
      `alter table "activities" add column "started_at" timestamptz null;`,
    );
    this.addSql(
      `alter table "activities" add column "ended_at" timestamptz null;`,
    );
  }

  override async down(): Promise<void> {
    // Remove columns from activities table
    this.addSql(`alter table "activities" drop column if exists "ended_at";`);
    this.addSql(`alter table "activities" drop column if exists "started_at";`);
    this.addSql(
      `alter table "activities" drop column if exists "machinery_usage";`,
    );
    this.addSql(
      `alter table "activities" drop column if exists "input_usage";`,
    );
    this.addSql(
      `alter table "activities" drop column if exists "labour_hours";`,
    );
    this.addSql(
      `alter table "activities" drop column if exists "labour_count";`,
    );
    this.addSql(
      `alter table "activities" drop column if exists "geo_location";`,
    );

    // Remove attachments column from tasks table
    this.addSql(`alter table "tasks" drop column if exists "attachments";`);
  }
}
