import { Migration } from '@mikro-orm/migrations';

export class Migration20251207000000 extends Migration {
  override async up(): Promise<void> {
    // Add legacy fields to tasks table
    this.addSql(`
      alter table "tasks" 
      add column if not exists "crop_id" uuid null,
      add column if not exists "assigned_at" timestamptz null,
      add column if not exists "remarks" varchar(500) null;
    `);

    // Add foreign key for crop_id
    this.addSql(`
      alter table "tasks" 
      add constraint "tasks_crop_id_foreign" 
      foreign key ("crop_id") references "crops" ("id") 
      on update cascade on delete set null;
    `);

    // Create index on crop_id
    this.addSql(`
      create index if not exists "tasks_crop_id_index" on "tasks" ("crop_id");
    `);

    // Add legacy field to activities table
    this.addSql(`
      alter table "activities" 
      add column if not exists "status" varchar(50) null;
    `);

    // Add comments
    this.addSql(`
      comment on column "tasks"."crop_id" is 'Legacy field from FarmTask for crop reference';
    `);
    this.addSql(`
      comment on column "tasks"."assigned_at" is 'Legacy field from FarmTask for original assignment date';
    `);
    this.addSql(`
      comment on column "tasks"."remarks" is 'Legacy field from FarmTask for additional notes';
    `);
    this.addSql(`
      comment on column "activities"."status" is 'Activity status from legacy FarmTaskProof (maps to task_status)';
    `);
  }

  override async down(): Promise<void> {
    // Remove legacy fields from tasks
    this.addSql(`
      alter table "tasks" 
      drop constraint if exists "tasks_crop_id_foreign";
    `);

    this.addSql(`
      alter table "tasks" 
      drop column if exists "crop_id",
      drop column if exists "assigned_at",
      drop column if exists "remarks";
    `);

    // Remove legacy field from activities
    this.addSql(`
      alter table "activities" 
      drop column if exists "status";
    `);
  }
}
