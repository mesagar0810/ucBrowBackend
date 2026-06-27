import { Migration } from '@mikro-orm/migrations';

export class Migration20251127073107_AddTaskActivityEntities extends Migration {
  override async up(): Promise<void> {
    // Create cultivations table
    this.addSql(
      `create table "cultivations" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "crop_plan_id" uuid not null, "crop_variety_id" uuid not null, "plot_id" uuid not null, "stage" text check ("stage" in ('Sowing', 'Germination', 'Vegetative', 'Flowering', 'Fruiting', 'Maturation', 'Harvesting', 'Post Harvest')) null, "start_date" date not null, "end_date" date null, "notes" text null, constraint "cultivations_pkey" primary key ("id"));`,
    );

    // Create activities table
    this.addSql(
      `create table "activities" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "task_id" uuid not null, "activity_type" varchar(255) not null, "farm_id" uuid null, "plot_id" uuid null, "crop_plan_id" uuid null, "cultivation_id" uuid null, "executor_id" uuid null, "description" text null, "attachments" jsonb null, constraint "activities_pkey" primary key ("id"));`,
    );

    // Add foreign key constraints for cultivations
    this.addSql(
      `alter table "cultivations" add constraint "cultivations_crop_plan_id_foreign" foreign key ("crop_plan_id") references "crop_plans" ("id") on update cascade on delete cascade;`,
    );
    this.addSql(
      `alter table "cultivations" add constraint "cultivations_crop_variety_id_foreign" foreign key ("crop_variety_id") references "crop_varieties" ("id") on update cascade;`,
    );
    this.addSql(
      `alter table "cultivations" add constraint "cultivations_plot_id_foreign" foreign key ("plot_id") references "plots" ("id") on update cascade;`,
    );

    // Add foreign key constraints for activities
    this.addSql(
      `alter table "activities" add constraint "activities_task_id_foreign" foreign key ("task_id") references "tasks" ("id") on update cascade;`,
    );
    this.addSql(
      `alter table "activities" add constraint "activities_farm_id_foreign" foreign key ("farm_id") references "farms" ("id") on update cascade on delete set null;`,
    );
    this.addSql(
      `alter table "activities" add constraint "activities_plot_id_foreign" foreign key ("plot_id") references "plots" ("id") on update cascade on delete set null;`,
    );
    this.addSql(
      `alter table "activities" add constraint "activities_crop_plan_id_foreign" foreign key ("crop_plan_id") references "crop_plans" ("id") on update cascade on delete set null;`,
    );
    this.addSql(
      `alter table "activities" add constraint "activities_cultivation_id_foreign" foreign key ("cultivation_id") references "cultivations" ("id") on update cascade on delete set null;`,
    );
    this.addSql(
      `alter table "activities" add constraint "activities_executor_id_foreign" foreign key ("executor_id") references "users" ("id") on update cascade on delete set null;`,
    );

    // Update crop_plans table: migrate data and update structure
    this.addSql(
      `alter table "crop_plans" drop constraint if exists "crop_plans_status_check";`,
    );
    this.addSql(
      `alter table "crop_plans" drop constraint if exists "crop_plans_crop_id_foreign";`,
    );
    this.addSql(
      `alter table "crop_plans" drop constraint if exists "crop_plans_plot_id_foreign";`,
    );

    // Add new columns to crop_plans (farm_id nullable first, then we'll populate it)
    this.addSql(`alter table "crop_plans" add column "farm_id" uuid null;`);
    this.addSql(`alter table "crop_plans" add column "notes" text null;`);
    this.addSql(
      `alter table "crop_plans" add column "started_at" timestamptz null;`,
    );
    this.addSql(
      `alter table "crop_plans" add column "ended_at" timestamptz null;`,
    );

    // Migrate farm_id from plot_id before dropping plot_id
    this.addSql(
      `update "crop_plans" set "farm_id" = (select "farm_id" from "plots" where "plots"."id" = "crop_plans"."plot_id") where "plot_id" is not null;`,
    );

    // Now make farm_id NOT NULL after data migration
    this.addSql(
      `alter table "crop_plans" alter column "farm_id" set not null;`,
    );

    // Drop old columns from crop_plans
    this.addSql(`alter table "crop_plans" drop column if exists "crop_id";`);
    this.addSql(`alter table "crop_plans" drop column if exists "plot_id";`);
    this.addSql(
      `alter table "crop_plans" drop column if exists "current_stage_id";`,
    );
    this.addSql(
      `alter table "crop_plans" drop column if exists "sowing_date";`,
    );
    this.addSql(
      `alter table "crop_plans" drop column if exists "estimated_harvest_date";`,
    );
    this.addSql(
      `alter table "crop_plans" drop column if exists "actual_harvest_date";`,
    );

    // Add foreign key for farm_id in crop_plans
    this.addSql(
      `alter table "crop_plans" add constraint "crop_plans_farm_id_foreign" foreign key ("farm_id") references "farms" ("id") on update cascade on delete cascade;`,
    );

    // Update status enum constraint for crop_plans (remove 'Active' and 'Harvested', add 'In Progress')
    this.addSql(
      `alter table "crop_plans" add constraint "crop_plans_status_check" check("status" in ('Planned', 'In Progress', 'Completed', 'Cancelled'));`,
    );

    // Add cultivation_id to tasks table
    this.addSql(`alter table "tasks" add column "cultivation_id" uuid null;`);
    this.addSql(
      `alter table "tasks" add constraint "tasks_cultivation_id_foreign" foreign key ("cultivation_id") references "cultivations" ("id") on update cascade on delete set null;`,
    );
  }

  override async down(): Promise<void> {
    // Remove cultivation_id from tasks
    this.addSql(
      `alter table "tasks" drop constraint if exists "tasks_cultivation_id_foreign";`,
    );
    this.addSql(`alter table "tasks" drop column if exists "cultivation_id";`);

    // Revert crop_plans status enum
    this.addSql(
      `alter table "crop_plans" drop constraint if exists "crop_plans_status_check";`,
    );
    this.addSql(
      `alter table "crop_plans" add constraint "crop_plans_status_check" check("status" in ('Planned', 'Active', 'Harvested', 'Completed', 'Cancelled'));`,
    );

    // Remove farm_id from crop_plans
    this.addSql(
      `alter table "crop_plans" drop constraint if exists "crop_plans_farm_id_foreign";`,
    );
    this.addSql(`alter table "crop_plans" drop column if exists "ended_at";`);
    this.addSql(`alter table "crop_plans" drop column if exists "started_at";`);
    this.addSql(`alter table "crop_plans" drop column if exists "notes";`);
    this.addSql(`alter table "crop_plans" drop column if exists "farm_id";`);

    // Restore old columns to crop_plans
    // Note: plot_id and crop_id are set as nullable since we can't restore the original values
    this.addSql(
      `alter table "crop_plans" add column "actual_harvest_date" date null;`,
    );
    this.addSql(
      `alter table "crop_plans" add column "estimated_harvest_date" date null;`,
    );
    this.addSql(
      `alter table "crop_plans" add column "sowing_date" date not null default CURRENT_DATE;`,
    );
    this.addSql(
      `alter table "crop_plans" add column "current_stage_id" int null;`,
    );
    this.addSql(`alter table "crop_plans" add column "plot_id" uuid null;`);
    this.addSql(`alter table "crop_plans" add column "crop_id" uuid null;`);

    // Restore old foreign keys for crop_plans
    this.addSql(
      `alter table "crop_plans" add constraint "crop_plans_plot_id_foreign" foreign key ("plot_id") references "plots" ("id") on update cascade on delete cascade;`,
    );
    this.addSql(
      `alter table "crop_plans" add constraint "crop_plans_crop_id_foreign" foreign key ("crop_id") references "crops" ("id") on update cascade;`,
    );

    // Drop activities table
    this.addSql(
      `alter table "activities" drop constraint if exists "activities_executor_id_foreign";`,
    );
    this.addSql(
      `alter table "activities" drop constraint if exists "activities_cultivation_id_foreign";`,
    );
    this.addSql(
      `alter table "activities" drop constraint if exists "activities_crop_plan_id_foreign";`,
    );
    this.addSql(
      `alter table "activities" drop constraint if exists "activities_plot_id_foreign";`,
    );
    this.addSql(
      `alter table "activities" drop constraint if exists "activities_farm_id_foreign";`,
    );
    this.addSql(
      `alter table "activities" drop constraint if exists "activities_task_id_foreign";`,
    );
    this.addSql(`drop table if exists "activities";`);

    // Drop cultivations table
    this.addSql(
      `alter table "cultivations" drop constraint if exists "cultivations_plot_id_foreign";`,
    );
    this.addSql(
      `alter table "cultivations" drop constraint if exists "cultivations_crop_variety_id_foreign";`,
    );
    this.addSql(
      `alter table "cultivations" drop constraint if exists "cultivations_crop_plan_id_foreign";`,
    );
    this.addSql(`drop table if exists "cultivations";`);
  }
}
