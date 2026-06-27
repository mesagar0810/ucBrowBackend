import { Migration } from '@mikro-orm/migrations';

export class Migration20251027054032 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `create table "permissions" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "resource" varchar(255) not null, "action" varchar(255) not null, "description" text null, constraint "permissions_pkey" primary key ("id"));`,
    );
    this.addSql(
      `create index "permissions_resource_index" on "permissions" ("resource");`,
    );
    this.addSql(
      `create index "permissions_action_index" on "permissions" ("action");`,
    );
    this.addSql(
      `alter table "permissions" add constraint "permissions_resource_action_unique" unique ("resource", "action");`,
    );

    this.addSql(
      `create table "roles" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "name" varchar(255) not null, "description" text null, constraint "roles_pkey" primary key ("id"));`,
    );
    this.addSql(`create index "roles_name_index" on "roles" ("name");`);
    this.addSql(
      `alter table "roles" add constraint "roles_name_unique" unique ("name");`,
    );

    this.addSql(
      `create table "roles_permissions" ("role_id" uuid not null, "permission_id" uuid not null, constraint "roles_permissions_pkey" primary key ("role_id", "permission_id"));`,
    );

    this.addSql(
      `create table "task_categories" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "category_name" varchar(255) not null, "description" text null, "required_entities" jsonb null, constraint "task_categories_pkey" primary key ("id"));`,
    );
    this.addSql(
      `alter table "task_categories" add constraint "task_categories_category_name_unique" unique ("category_name");`,
    );

    this.addSql(
      `create table "users" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "username" varchar(50) not null, "first_name" varchar(100) not null, "last_name" varchar(100) not null, "email" varchar(255) not null, "contact_no" varchar(20) null, "address" text null, "profile_image_url" varchar(500) null, "password" varchar(255) not null, "status" text check ("status" in ('Active', 'Inactive', 'Suspended')) not null default 'Active', "last_login_at" timestamptz null, "is_email_verified" boolean not null default false, "email_verified_at" timestamptz null, constraint "users_pkey" primary key ("id"));`,
    );
    this.addSql(`create index "users_username_index" on "users" ("username");`);
    this.addSql(
      `alter table "users" add constraint "users_username_unique" unique ("username");`,
    );
    this.addSql(`create index "users_email_index" on "users" ("email");`);
    this.addSql(
      `alter table "users" add constraint "users_email_unique" unique ("email");`,
    );

    this.addSql(
      `create table "refresh_tokens" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "user_id" uuid not null, "token" varchar(500) not null, "expires_at" timestamptz not null, "is_revoked" boolean not null default false, "revoked_at" timestamptz null, "user_agent" varchar(100) null, "ip_address" varchar(45) null, constraint "refresh_tokens_pkey" primary key ("id"));`,
    );
    this.addSql(
      `create index "refresh_tokens_user_id_index" on "refresh_tokens" ("user_id");`,
    );
    this.addSql(
      `create index "refresh_tokens_token_index" on "refresh_tokens" ("token");`,
    );

    this.addSql(
      `create table "farms" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "farm_name" varchar(255) not null, "location_address" text null, "image_url" text null, "owner_id" uuid null, "area" numeric(10,4) null, "area_unit" text check ("area_unit" in ('kg', 'g', 'lbs', 'tons', 'l', 'ml', 'gal', 'NOS', 'pcs', 'bags', 'boxes', 'bottles', 'cans', 'acre', 'hectare', 'sqm', 'sqft', 'm', 'cm', 'ft', 'hours', 'days', 'weeks', 'months')) not null default 'acre', "boundary" jsonb null, "metadata" jsonb null, constraint "farms_pkey" primary key ("id"));`,
    );
    this.addSql(
      `comment on column "farms"."boundary" is 'GeoJSON boundary (Polygon/MultiPolygon/Feature/FeatureCollection)';`,
    );

    this.addSql(
      `create table "plots" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "farm_id" uuid not null, "plot_code" varchar(50) not null, "image_url" text null, "area" numeric(10,4) null, "area_unit" text check ("area_unit" in ('kg', 'g', 'lbs', 'tons', 'l', 'ml', 'gal', 'NOS', 'pcs', 'bags', 'boxes', 'bottles', 'cans', 'acre', 'hectare', 'sqm', 'sqft', 'm', 'cm', 'ft', 'hours', 'days', 'weeks', 'months')) not null default 'acre', "boundary" jsonb null, "metadata" jsonb null, constraint "plots_pkey" primary key ("id"));`,
    );
    this.addSql(
      `comment on column "plots"."boundary" is 'GeoJSON boundary (Polygon/MultiPolygon/Feature/FeatureCollection)';`,
    );
    this.addSql(
      `alter table "plots" add constraint "plots_farm_id_plot_code_unique" unique ("farm_id", "plot_code");`,
    );

    this.addSql(
      `create table "crop_plans" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "plan_name" varchar(255) not null, "crop_id" int not null, "plot_id" uuid not null, "plan_type" text check ("plan_type" in ('Simulation', 'Trial', 'Actual')) not null default 'Actual', "status" text check ("status" in ('Planned', 'Active', 'Harvested', 'Completed', 'Cancelled')) not null default 'Planned', "current_stage_id" int null, "sowing_date" date not null, "estimated_harvest_date" date null, "actual_harvest_date" date null, "metadata" jsonb null, constraint "crop_plans_pkey" primary key ("id"));`,
    );

    this.addSql(
      `create table "tasks" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "task_title" varchar(255) not null, "task_description" text null, "category_id" uuid not null, "mode" text check ("mode" in ('Draft', 'Published')) not null default 'Draft', "status" text check ("status" in ('ToDo', 'InProgress', 'OnHold', 'InReview', 'Completed', 'Cancelled')) not null default 'ToDo', "priority" text check ("priority" in ('Low', 'Medium', 'High', 'Urgent')) not null default 'Medium', "created_by_id" uuid not null, "assigned_to_id" uuid null, "due_date" timestamptz null, "completed_at" timestamptz null, "metadata" jsonb null, "farm_id" uuid null, "plot_id" uuid null, "crop_plan_id" uuid null, constraint "tasks_pkey" primary key ("id"));`,
    );

    this.addSql(
      `create table "task_attachments" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "task_id" uuid not null, "file_url" varchar(500) not null, "file_name" varchar(255) null, "file_type" text check ("file_type" in ('Image', 'Video', 'Document', 'Audio', 'Other')) not null, "uploaded_by_id" uuid not null, constraint "task_attachments_pkey" primary key ("id"));`,
    );

    this.addSql(
      `create table "proofs" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "task_id" uuid not null, "submitted_by_id" uuid not null, "status" text check ("status" in ('Submitted', 'Approved', 'Rejected')) not null default 'Submitted', "notes" text null, "reviewed_by_id" uuid null, "reviewed_at" timestamptz null, "review_comments" text null, constraint "proofs_pkey" primary key ("id"));`,
    );

    this.addSql(
      `create table "proof_attachments" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "proof_id" uuid not null, "file_url" varchar(500) not null, "file_name" varchar(255) null, "file_type" text check ("file_type" in ('Image', 'Video', 'Document', 'Audio', 'Other')) not null, "uploaded_by_id" uuid not null, constraint "proof_attachments_pkey" primary key ("id"));`,
    );

    this.addSql(
      `create table "user_farm_access" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "user_id" uuid not null, "farm_id" uuid null, constraint "user_farm_access_pkey" primary key ("id"));`,
    );
    this.addSql(
      `alter table "user_farm_access" add constraint "user_farm_access_user_id_farm_id_unique" unique ("user_id", "farm_id");`,
    );

    this.addSql(
      `create table "users_roles" ("user_id" uuid not null, "role_id" uuid not null, constraint "users_roles_pkey" primary key ("user_id", "role_id"));`,
    );

    this.addSql(
      `alter table "roles_permissions" add constraint "roles_permissions_role_id_foreign" foreign key ("role_id") references "roles" ("id") on update cascade on delete cascade;`,
    );
    this.addSql(
      `alter table "roles_permissions" add constraint "roles_permissions_permission_id_foreign" foreign key ("permission_id") references "permissions" ("id") on update cascade on delete cascade;`,
    );

    this.addSql(
      `alter table "refresh_tokens" add constraint "refresh_tokens_user_id_foreign" foreign key ("user_id") references "users" ("id") on update cascade;`,
    );

    this.addSql(
      `alter table "farms" add constraint "farms_owner_id_foreign" foreign key ("owner_id") references "users" ("id") on update cascade on delete set null;`,
    );

    this.addSql(
      `alter table "plots" add constraint "plots_farm_id_foreign" foreign key ("farm_id") references "farms" ("id") on update cascade on delete cascade;`,
    );

    this.addSql(
      `alter table "crop_plans" add constraint "crop_plans_plot_id_foreign" foreign key ("plot_id") references "plots" ("id") on update cascade on delete cascade;`,
    );

    this.addSql(
      `alter table "tasks" add constraint "tasks_category_id_foreign" foreign key ("category_id") references "task_categories" ("id") on update cascade;`,
    );
    this.addSql(
      `alter table "tasks" add constraint "tasks_created_by_id_foreign" foreign key ("created_by_id") references "users" ("id") on update cascade;`,
    );
    this.addSql(
      `alter table "tasks" add constraint "tasks_assigned_to_id_foreign" foreign key ("assigned_to_id") references "users" ("id") on update cascade on delete set null;`,
    );
    this.addSql(
      `alter table "tasks" add constraint "tasks_farm_id_foreign" foreign key ("farm_id") references "farms" ("id") on update cascade on delete set null;`,
    );
    this.addSql(
      `alter table "tasks" add constraint "tasks_plot_id_foreign" foreign key ("plot_id") references "plots" ("id") on update cascade on delete set null;`,
    );
    this.addSql(
      `alter table "tasks" add constraint "tasks_crop_plan_id_foreign" foreign key ("crop_plan_id") references "crop_plans" ("id") on update cascade on delete set null;`,
    );

    this.addSql(
      `alter table "task_attachments" add constraint "task_attachments_task_id_foreign" foreign key ("task_id") references "tasks" ("id") on update cascade on delete cascade;`,
    );
    this.addSql(
      `alter table "task_attachments" add constraint "task_attachments_uploaded_by_id_foreign" foreign key ("uploaded_by_id") references "users" ("id") on update cascade;`,
    );

    this.addSql(
      `alter table "proofs" add constraint "proofs_task_id_foreign" foreign key ("task_id") references "tasks" ("id") on update cascade on delete cascade;`,
    );
    this.addSql(
      `alter table "proofs" add constraint "proofs_submitted_by_id_foreign" foreign key ("submitted_by_id") references "users" ("id") on update cascade;`,
    );
    this.addSql(
      `alter table "proofs" add constraint "proofs_reviewed_by_id_foreign" foreign key ("reviewed_by_id") references "users" ("id") on update cascade on delete set null;`,
    );

    this.addSql(
      `alter table "proof_attachments" add constraint "proof_attachments_proof_id_foreign" foreign key ("proof_id") references "proofs" ("id") on update cascade on delete cascade;`,
    );
    this.addSql(
      `alter table "proof_attachments" add constraint "proof_attachments_uploaded_by_id_foreign" foreign key ("uploaded_by_id") references "users" ("id") on update cascade;`,
    );

    this.addSql(
      `alter table "user_farm_access" add constraint "user_farm_access_user_id_foreign" foreign key ("user_id") references "users" ("id") on update cascade on delete cascade;`,
    );
    this.addSql(
      `alter table "user_farm_access" add constraint "user_farm_access_farm_id_foreign" foreign key ("farm_id") references "farms" ("id") on update cascade on delete cascade;`,
    );

    this.addSql(
      `alter table "users_roles" add constraint "users_roles_user_id_foreign" foreign key ("user_id") references "users" ("id") on update cascade on delete cascade;`,
    );
    this.addSql(
      `alter table "users_roles" add constraint "users_roles_role_id_foreign" foreign key ("role_id") references "roles" ("id") on update cascade on delete cascade;`,
    );
  }
}
