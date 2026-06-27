import { Migration } from '@mikro-orm/migrations';

export class Migration20251127080414_MakeActivityTaskOptional extends Migration {
  override async up(): Promise<void> {
    // Drop the existing foreign key constraint
    this.addSql(
      `alter table "activities" drop constraint if exists "activities_task_id_foreign";`,
    );

    // Make task_id nullable
    this.addSql(
      `alter table "activities" alter column "task_id" drop not null;`,
    );

    // Re-add the foreign key constraint with ON DELETE SET NULL
    this.addSql(
      `alter table "activities" add constraint "activities_task_id_foreign" foreign key ("task_id") references "tasks" ("id") on update cascade on delete set null;`,
    );
  }

  override async down(): Promise<void> {
    // Drop the foreign key constraint
    this.addSql(
      `alter table "activities" drop constraint if exists "activities_task_id_foreign";`,
    );

    // Make task_id NOT NULL (this will fail if there are any null values)
    this.addSql(
      `alter table "activities" alter column "task_id" set not null;`,
    );

    // Re-add the foreign key constraint without ON DELETE SET NULL
    this.addSql(
      `alter table "activities" add constraint "activities_task_id_foreign" foreign key ("task_id") references "tasks" ("id") on update cascade;`,
    );
  }
}
