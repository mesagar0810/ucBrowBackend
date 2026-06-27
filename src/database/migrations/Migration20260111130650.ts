import { Migration } from '@mikro-orm/migrations';

export class Migration20260111130650 extends Migration {
  override async up(): Promise<void> {
    // Create equipment table
    this.addSql(`create table if not exists "equipment" (
      "id" uuid not null default gen_random_uuid(),
      "created_at" timestamptz not null,
      "updated_at" timestamptz not null,
      "deleted_at" timestamptz null,
      "equipment_code" varchar(50) not null,
      "equipment_name" varchar(255) not null,
      "equipment_category" text check ("equipment_category" in ('TILLAGE', 'IRRIGATION', 'SPRAYING', 'HARVESTING', 'SEEDING', 'PROCESSING', 'TRANSPORT', 'MEASUREMENT', 'OTHER')) not null,
      "description" text null,
      "specifications" jsonb null,
      "is_active" boolean not null default true,
      constraint "equipment_pkey" primary key ("id"),
      constraint "equipment_equipment_code_unique" unique ("equipment_code")
    );`);

    this.addSql(`create index if not exists "equipment_equipment_code_index" on "equipment" ("equipment_code");`);

    // Create competencies table
    this.addSql(`create table if not exists "competencies" (
      "id" uuid not null default gen_random_uuid(),
      "created_at" timestamptz not null,
      "updated_at" timestamptz not null,
      "deleted_at" timestamptz null,
      "competency_code" varchar(50) not null,
      "competency_name" varchar(255) not null,
      "competency_level" text check ("competency_level" in ('BASIC', 'INTERMEDIATE', 'ADVANCED', 'EXPERT')) not null,
      "description" text null,
      "is_active" boolean not null default true,
      constraint "competencies_pkey" primary key ("id"),
      constraint "competencies_competency_code_unique" unique ("competency_code")
    );`);

    this.addSql(`create index if not exists "competencies_competency_code_index" on "competencies" ("competency_code");`);

    // Create inputs table
    this.addSql(`create table if not exists "inputs" (
      "id" uuid not null default gen_random_uuid(),
      "created_at" timestamptz not null,
      "updated_at" timestamptz not null,
      "deleted_at" timestamptz null,
      "input_code" varchar(50) not null,
      "input_name" varchar(255) not null,
      "input_type" text check ("input_type" in ('ORGANIC_MANURE', 'FERTILIZER', 'SEED', 'PESTICIDE', 'HERBICIDE', 'FUNGICIDE', 'BIOAGENT', 'OTHER')) not null,
      "default_uom" text check ("default_uom" in ('KG', 'G', 'LBS', 'TONS', 'LITER', 'ML', 'NUMBERS', 'ACRE', 'HECTARE', 'OTHER')) not null,
      "reference_cost_per_unit" numeric(10, 2) null,
      "description" text null,
      "is_active" boolean not null default true,
      constraint "inputs_pkey" primary key ("id"),
      constraint "inputs_input_code_unique" unique ("input_code")
    );`);

    this.addSql(`create index if not exists "inputs_input_code_index" on "inputs" ("input_code");`);

    // Create pop table
    this.addSql(`create table if not exists "pop" (
      "id" uuid not null default gen_random_uuid(),
      "created_at" timestamptz not null,
      "updated_at" timestamptz not null,
      "deleted_at" timestamptz null,
      "pop_code" varchar(50) not null,
      "pop_name" varchar(255) not null,
      "crop_id" uuid not null,
      "variety_id" uuid null,
      "pop_type" text check ("pop_type" in ('ACTUAL', 'PLANNED', 'TEMPLATE')) not null,
      "version" varchar(20) not null default '1.0',
      "is_current_version" boolean not null default true,
      "total_duration_days" integer null,
      "description" text null,
      "author" varchar(255) null,
      "reviewer" varchar(255) null,
      "reviewed_at" timestamptz null,
      "status" text check ("status" in ('DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED')) not null default 'DRAFT',
      constraint "pop_pkey" primary key ("id"),
      constraint "pop_pop_code_unique" unique ("pop_code"),
      constraint "pop_crop_id_foreign" foreign key ("crop_id") references "crops" ("id") on update cascade on delete restrict,
      constraint "pop_variety_id_foreign" foreign key ("variety_id") references "crop_varieties" ("id") on update cascade on delete restrict
    );`);

    this.addSql(`create index if not exists "pop_pop_code_index" on "pop" ("pop_code");`);
    this.addSql(`create index if not exists "pop_crop_id_index" on "pop" ("crop_id");`);
    this.addSql(`create index if not exists "pop_variety_id_index" on "pop" ("variety_id");`);

    // Create pop_stages table
    this.addSql(`create table if not exists "pop_stages" (
      "id" uuid not null default gen_random_uuid(),
      "created_at" timestamptz not null,
      "updated_at" timestamptz not null,
      "deleted_at" timestamptz null,
      "pop_id" uuid not null,
      "stage_name" varchar(255) not null,
      "stage_order" integer not null,
      "start_day" integer null,
      "end_day" integer null,
      "description" text null,
      "key_objectives" text null,
      constraint "pop_stages_pkey" primary key ("id"),
      constraint "pop_stages_pop_id_foreign" foreign key ("pop_id") references "pop" ("id") on update cascade on delete restrict
    );`);

    this.addSql(`create index if not exists "pop_stages_pop_id_index" on "pop_stages" ("pop_id");`);

    // Create pop_tasks table
    this.addSql(`create table if not exists "pop_tasks" (
      "id" uuid not null default gen_random_uuid(),
      "created_at" timestamptz not null,
      "updated_at" timestamptz not null,
      "deleted_at" timestamptz null,
      "pop_id" uuid not null,
      "stage_id" uuid not null,
      "day" integer not null,
      "task_name" varchar(255) not null,
      "application_method" text check ("application_method" in ('SOIL_APPLICATION', 'SOIL_DRENCHING', 'FOLIAR_SPRAY', 'SEED_TREATMENT', 'DRIP_IRRIGATION', 'BROADCAST', 'OTHER')) null,
      "remarks" text null,
      "is_mandatory" boolean not null default true,
      constraint "pop_tasks_pkey" primary key ("id"),
      constraint "pop_tasks_pop_id_foreign" foreign key ("pop_id") references "pop" ("id") on update cascade on delete restrict,
      constraint "pop_tasks_stage_id_foreign" foreign key ("stage_id") references "pop_stages" ("id") on update cascade on delete restrict
    );`);

    this.addSql(`create index if not exists "pop_tasks_pop_id_index" on "pop_tasks" ("pop_id");`);
    this.addSql(`create index if not exists "pop_tasks_stage_id_index" on "pop_tasks" ("stage_id");`);

    // Create pop_task_inputs table
    this.addSql(`create table if not exists "pop_task_inputs" (
      "id" uuid not null default gen_random_uuid(),
      "created_at" timestamptz not null,
      "updated_at" timestamptz not null,
      "deleted_at" timestamptz null,
      "task_id" uuid not null,
      "input_id" uuid not null,
      "quantity" numeric(12, 3) not null,
      "uom" varchar(20) not null,
      "notes" text null,
      constraint "pop_task_inputs_pkey" primary key ("id"),
      constraint "pop_task_inputs_task_id_foreign" foreign key ("task_id") references "pop_tasks" ("id") on update cascade on delete restrict,
      constraint "pop_task_inputs_input_id_foreign" foreign key ("input_id") references "inputs" ("id") on update cascade on delete restrict
    );`);

    this.addSql(`create index if not exists "pop_task_inputs_task_id_index" on "pop_task_inputs" ("task_id");`);
    this.addSql(`create index if not exists "pop_task_inputs_input_id_index" on "pop_task_inputs" ("input_id");`);

    // Create pop_task_equipment table
    this.addSql(`create table if not exists "pop_task_equipment" (
      "id" uuid not null default gen_random_uuid(),
      "created_at" timestamptz not null,
      "updated_at" timestamptz not null,
      "deleted_at" timestamptz null,
      "task_id" uuid not null,
      "equipment_id" uuid not null,
      "quantity" integer not null default 1,
      "usage_notes" text null,
      constraint "pop_task_equipment_pkey" primary key ("id"),
      constraint "pop_task_equipment_task_id_foreign" foreign key ("task_id") references "pop_tasks" ("id") on update cascade on delete restrict,
      constraint "pop_task_equipment_equipment_id_foreign" foreign key ("equipment_id") references "equipment" ("id") on update cascade on delete restrict
    );`);

    this.addSql(`create index if not exists "pop_task_equipment_task_id_index" on "pop_task_equipment" ("task_id");`);
    this.addSql(`create index if not exists "pop_task_equipment_equipment_id_index" on "pop_task_equipment" ("equipment_id");`);

    // Create pop_task_swis table
    this.addSql(`create table if not exists "pop_task_swis" (
      "id" uuid not null default gen_random_uuid(),
      "created_at" timestamptz not null,
      "updated_at" timestamptz not null,
      "deleted_at" timestamptz null,
      "task_id" uuid not null,
      "swi_code" varchar(50) not null,
      "is_primary" boolean not null default true,
      constraint "pop_task_swis_pkey" primary key ("id"),
      constraint "pop_task_swis_task_id_foreign" foreign key ("task_id") references "pop_tasks" ("id") on update cascade on delete restrict
    );`);

    this.addSql(`create index if not exists "pop_task_swis_task_id_index" on "pop_task_swis" ("task_id");`);
    this.addSql(`create index if not exists "pop_task_swis_swi_code_index" on "pop_task_swis" ("swi_code");`);

    // Create swi table
    this.addSql(`create table if not exists "swi" (
      "id" uuid not null default gen_random_uuid(),
      "created_at" timestamptz not null,
      "updated_at" timestamptz not null,
      "deleted_at" timestamptz null,
      "swi_code" varchar(50) not null,
      "version" varchar(20) not null default '1.0',
      "is_current_version" boolean not null default true,
      "title" varchar(255) not null,
      "short_description" text null,
      "category" text check ("category" in ('TREATMENT', 'PLANTING', 'FERTILIZATION', 'IRRIGATION', 'PEST_CONTROL', 'HARVESTING', 'POST_HARVEST', 'MAINTENANCE', 'OTHER')) null,
      "status" text check ("status" in ('DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED')) not null default 'DRAFT',
      "author" varchar(255) null,
      "reviewer" varchar(255) null,
      "reviewed_at" timestamptz null,
      "personnel_required_per_acre" numeric(5, 2) null,
      "estimated_time_per_acre" time null,
      "prerequisite_swis" jsonb null,
      "alternative_swis" jsonb null,
      "equipment_required" jsonb null,
      "inputs_required" jsonb null,
      "consumables_required" jsonb null,
      "competencies_required" jsonb null,
      "steps" jsonb null,
      "operational_notes" text null,
      "safety_warnings" text null,
      "video_url" text null,
      "video_thumbnail" text null,
      constraint "swi_pkey" primary key ("id"),
      constraint "swi_swi_code_unique" unique ("swi_code")
    );`);

    this.addSql(`create index if not exists "swi_swi_code_index" on "swi" ("swi_code");`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "swi" cascade;`);
    this.addSql(`drop table if exists "pop_task_swis" cascade;`);
    this.addSql(`drop table if exists "pop_task_equipment" cascade;`);
    this.addSql(`drop table if exists "pop_task_inputs" cascade;`);
    this.addSql(`drop table if exists "pop_tasks" cascade;`);
    this.addSql(`drop table if exists "pop_stages" cascade;`);
    this.addSql(`drop table if exists "pop" cascade;`);
    this.addSql(`drop table if exists "inputs" cascade;`);
    this.addSql(`drop table if exists "competencies" cascade;`);
    this.addSql(`drop table if exists "equipment" cascade;`);
  }
}

