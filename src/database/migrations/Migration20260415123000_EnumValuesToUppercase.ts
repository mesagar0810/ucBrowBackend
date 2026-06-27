import { Migration } from '@mikro-orm/migrations';

export class Migration20260415123000_EnumValuesToUppercase extends Migration {
  override async up(): Promise<void> {
    // Drop existing constraints first so value normalization doesn't fail mid-update.
    this.addSql(`alter table "tasks" drop constraint if exists "tasks_mode_check";`);
    this.addSql(`alter table "tasks" drop constraint if exists "tasks_status_check";`);
    this.addSql(`alter table "tasks" drop constraint if exists "tasks_priority_check";`);
    this.addSql(`alter table "activities" drop constraint if exists "activities_status_check";`);
    this.addSql(`alter table "users" drop constraint if exists "users_status_check";`);
    this.addSql(`alter table "crop_plans" drop constraint if exists "crop_plans_plan_type_check";`);
    this.addSql(`alter table "crop_plans" drop constraint if exists "crop_plans_type_check";`);
    this.addSql(`alter table "crop_plans" drop constraint if exists "crop_plans_status_check";`);
    this.addSql(`alter table "cultivations" drop constraint if exists "cultivations_stage_check";`);
    this.addSql(`alter table "pop_versions" drop constraint if exists "pop_versions_status_check";`);
    this.addSql(`alter table "swi" drop constraint if exists "swi_status_check";`);
    this.addSql(`alter table "swi" drop constraint if exists "swi_swi_status_check";`);
    this.addSql(`alter table "swi" drop constraint if exists "swi_category_check";`);
    this.addSql(`alter table "swi" drop constraint if exists "swi_swi_category_check";`);
    this.addSql(`alter table "activity_attachments" drop constraint if exists "activity_attachments_file_type_check";`);
    this.addSql(`alter table "changelogs" drop constraint if exists "changelogs_action_check";`);
    this.addSql(`alter table "changelogs" drop constraint if exists "changelogs_triggered_by_check";`);
    this.addSql(`alter table "competencies" drop constraint if exists "competencies_level_check";`);
    this.addSql(`alter table "equipment" drop constraint if exists "equipment_category_check";`);
    this.addSql(`alter table "inputs" drop constraint if exists "inputs_type_check";`);
    this.addSql(`alter table "inputs" drop constraint if exists "inputs_default_uom_check";`);
    this.addSql(`alter table "farms" drop constraint if exists "farms_area_unit_check";`);
    this.addSql(`alter table "plots" drop constraint if exists "plots_area_unit_check";`);
    this.addSql(`alter table "integrations" drop constraint if exists "integrations_protocol_check";`);
    this.addSql(`alter table "integrations" drop constraint if exists "integrations_auth_type_check";`);
    this.addSql(`alter table "integration_runs" drop constraint if exists "integration_runs_status_check";`);

    this.addSql(`update "tasks" set "mode" = upper("mode") where "mode" is not null;`);
    this.addSql(`update "tasks" set "status" = upper("status") where "status" is not null;`);
    this.addSql(`update "tasks" set "priority" = upper("priority") where "priority" is not null;`);
    this.addSql(`alter table "tasks" drop constraint if exists "tasks_mode_check";`);
    this.addSql(`alter table "tasks" drop constraint if exists "tasks_status_check";`);
    this.addSql(`alter table "tasks" drop constraint if exists "tasks_priority_check";`);
    this.addSql(`alter table "tasks" add constraint "tasks_mode_check" check ("mode" in ('DRAFT', 'PUBLISHED'));`);
    this.addSql(`alter table "tasks" add constraint "tasks_status_check" check ("status" in ('TODO', 'IN_PROGRESS', 'ON_HOLD', 'IN_REVIEW', 'COMPLETED', 'CANCELLED'));`);
    this.addSql(`alter table "tasks" add constraint "tasks_priority_check" check ("priority" in ('LOW', 'MEDIUM', 'HIGH', 'URGENT'));`);
    this.addSql(`alter table "tasks" alter column "mode" set default 'DRAFT';`);
    this.addSql(`alter table "tasks" alter column "status" set default 'TODO';`);
    this.addSql(`alter table "tasks" alter column "priority" set default 'MEDIUM';`);

    this.addSql(`update "activities" set "status" = upper("status") where "status" is not null;`);
    this.addSql(`alter table "activities" drop constraint if exists "activities_status_check";`);
    this.addSql(`alter table "activities" add constraint "activities_status_check" check ("status" in ('TODO', 'IN_PROGRESS', 'ON_HOLD', 'IN_REVIEW', 'COMPLETED', 'CANCELLED'));`);

    this.addSql(`update "users" set "status" = upper("status") where "status" is not null;`);
    this.addSql(`alter table "users" drop constraint if exists "users_status_check";`);
    this.addSql(`alter table "users" add constraint "users_status_check" check ("status" in ('ACTIVE', 'INACTIVE', 'SUSPENDED'));`);
    this.addSql(`alter table "users" alter column "status" set default 'ACTIVE';`);

    this.addSql(`update "crop_plans" set "type" = upper("type") where "type" is not null;`);
    this.addSql(`update "crop_plans" set "status" = upper("status") where "status" is not null;`);
    this.addSql(`alter table "crop_plans" drop constraint if exists "crop_plans_plan_type_check";`);
    this.addSql(`alter table "crop_plans" drop constraint if exists "crop_plans_type_check";`);
    this.addSql(`alter table "crop_plans" drop constraint if exists "crop_plans_status_check";`);
    this.addSql(`alter table "crop_plans" add constraint "crop_plans_type_check" check ("type" in ('SIMULATION', 'TRIAL', 'ACTUAL'));`);
    this.addSql(`alter table "crop_plans" add constraint "crop_plans_status_check" check ("status" in ('PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'));`);
    this.addSql(`alter table "crop_plans" alter column "type" set default 'ACTUAL';`);
    this.addSql(`alter table "crop_plans" alter column "status" set default 'PLANNED';`);

    this.addSql(`update "cultivations" set "stage" = upper("stage") where "stage" is not null;`);
    this.addSql(`alter table "cultivations" drop constraint if exists "cultivations_stage_check";`);
    this.addSql(`alter table "cultivations" add constraint "cultivations_stage_check" check ("stage" in ('SOWING', 'GERMINATION', 'VEGETATIVE', 'FLOWERING', 'FRUITING', 'MATURATION', 'HARVESTING', 'POST_HARVEST'));`);

    this.addSql(`update "pop_versions" set "status" = upper("status") where "status" is not null;`);
    this.addSql(`alter table "pop_versions" drop constraint if exists "pop_versions_status_check";`);
    this.addSql(`alter table "pop_versions" add constraint "pop_versions_status_check" check ("status" in ('DRAFT', 'PENDING_REVIEW', 'CHANGES_REQUESTED', 'PUBLISHED'));`);

    this.addSql(`update "swi" set "status" = upper("status") where "status" is not null;`);
    this.addSql(`update "swi" set "category" = upper("category") where "category" is not null;`);
    this.addSql(`alter table "swi" drop constraint if exists "swi_status_check";`);
    this.addSql(`alter table "swi" drop constraint if exists "swi_swi_status_check";`);
    this.addSql(`alter table "swi" drop constraint if exists "swi_category_check";`);
    this.addSql(`alter table "swi" drop constraint if exists "swi_swi_category_check";`);
    this.addSql(`alter table "swi" add constraint "swi_status_check" check ("status" in ('DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED'));`);
    this.addSql(`alter table "swi" add constraint "swi_category_check" check ("category" is null or "category" in ('TREATMENT', 'PLANTING', 'FERTILIZATION', 'IRRIGATION', 'PEST_CONTROL', 'HARVESTING', 'POST_HARVEST', 'MAINTENANCE', 'OTHER'));`);
    this.addSql(`alter table "swi" alter column "status" set default 'DRAFT';`);

    this.addSql(`update "activity_attachments" set "file_type" = upper("file_type") where "file_type" is not null;`);
    this.addSql(`alter table "activity_attachments" drop constraint if exists "activity_attachments_file_type_check";`);
    this.addSql(`alter table "activity_attachments" add constraint "activity_attachments_file_type_check" check ("file_type" in ('IMAGE', 'VIDEO', 'DOCUMENT', 'AUDIO', 'OTHER'));`);

    this.addSql(`update "changelogs" set "action" = upper("action") where "action" is not null;`);
    this.addSql(`update "changelogs" set "triggered_by" = upper("triggered_by") where "triggered_by" is not null;`);
    this.addSql(`alter table "changelogs" drop constraint if exists "changelogs_action_check";`);
    this.addSql(`alter table "changelogs" drop constraint if exists "changelogs_triggered_by_check";`);
    this.addSql(`alter table "changelogs" add constraint "changelogs_action_check" check ("action" in ('CREATE', 'UPDATE', 'DELETE'));`);
    this.addSql(`alter table "changelogs" add constraint "changelogs_triggered_by_check" check ("triggered_by" in ('USER', 'SYSTEM', 'CRON'));`);

    this.addSql(`update "audit_logs" set "method" = upper("method") where "method" is not null;`);

    this.addSql(`update "competencies" set "level" = upper("level") where "level" is not null;`);
    this.addSql(`alter table "competencies" drop constraint if exists "competencies_level_check";`);
    this.addSql(`alter table "competencies" add constraint "competencies_level_check" check ("level" in ('BASIC', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'));`);

    this.addSql(`update "equipment" set "category" = upper("category") where "category" is not null;`);
    this.addSql(`alter table "equipment" drop constraint if exists "equipment_category_check";`);
    this.addSql(`alter table "equipment" add constraint "equipment_category_check" check ("category" in ('TILLAGE', 'IRRIGATION', 'SPRAYING', 'HARVESTING', 'SEEDING', 'PROCESSING', 'TRANSPORT', 'MEASUREMENT', 'OTHER'));`);

    this.addSql(`update "inputs" set "type" = upper("type") where "type" is not null;`);
    this.addSql(`update "inputs" set "default_uom" = upper("default_uom") where "default_uom" is not null;`);
    this.addSql(`alter table "inputs" drop constraint if exists "inputs_type_check";`);
    this.addSql(`alter table "inputs" drop constraint if exists "inputs_default_uom_check";`);
    this.addSql(`alter table "inputs" add constraint "inputs_type_check" check ("type" in ('ORGANIC_MANURE', 'FERTILIZER', 'SEED', 'PESTICIDE', 'HERBICIDE', 'FUNGICIDE', 'BIOAGENT', 'OTHER'));`);
    this.addSql(`alter table "inputs" add constraint "inputs_default_uom_check" check ("default_uom" in ('KG', 'G', 'LBS', 'TONS', 'L', 'ML', 'GAL', 'NOS', 'PCS', 'BAGS', 'BOXES', 'BOTTLES', 'CANS', 'ACRE', 'HECTARE', 'SQM', 'SQFT', 'M', 'CM', 'FT', 'HOURS', 'DAYS', 'WEEKS', 'MONTHS'));`);

    this.addSql(`update "farms" set "area_unit" = upper("area_unit") where "area_unit" is not null;`);
    this.addSql(`update "plots" set "area_unit" = upper("area_unit") where "area_unit" is not null;`);
    this.addSql(`alter table "farms" drop constraint if exists "farms_area_unit_check";`);
    this.addSql(`alter table "plots" drop constraint if exists "plots_area_unit_check";`);
    this.addSql(`alter table "farms" add constraint "farms_area_unit_check" check ("area_unit" in ('KG', 'G', 'LBS', 'TONS', 'L', 'ML', 'GAL', 'NOS', 'PCS', 'BAGS', 'BOXES', 'BOTTLES', 'CANS', 'ACRE', 'HECTARE', 'SQM', 'SQFT', 'M', 'CM', 'FT', 'HOURS', 'DAYS', 'WEEKS', 'MONTHS'));`);
    this.addSql(`alter table "plots" add constraint "plots_area_unit_check" check ("area_unit" in ('KG', 'G', 'LBS', 'TONS', 'L', 'ML', 'GAL', 'NOS', 'PCS', 'BAGS', 'BOXES', 'BOTTLES', 'CANS', 'ACRE', 'HECTARE', 'SQM', 'SQFT', 'M', 'CM', 'FT', 'HOURS', 'DAYS', 'WEEKS', 'MONTHS'));`);

    this.addSql(`update "integrations" set "protocol" = upper("protocol") where "protocol" is not null;`);
    this.addSql(`update "integrations" set "auth_type" = upper("auth_type") where "auth_type" is not null;`);
    this.addSql(`alter table "integrations" drop constraint if exists "integrations_protocol_check";`);
    this.addSql(`alter table "integrations" drop constraint if exists "integrations_auth_type_check";`);
    this.addSql(`alter table "integrations" add constraint "integrations_protocol_check" check ("protocol" in ('HTTP', 'MQTT'));`);
    this.addSql(`alter table "integrations" add constraint "integrations_auth_type_check" check ("auth_type" in ('BEARER', 'API_KEY', 'BASIC', 'NONE'));`);
    this.addSql(`alter table "integrations" alter column "protocol" set default 'HTTP';`);
    this.addSql(`alter table "integrations" alter column "auth_type" set default 'BEARER';`);

    this.addSql(`update "integration_runs" set "status" = upper("status") where "status" is not null;`);
    this.addSql(`alter table "integration_runs" drop constraint if exists "integration_runs_status_check";`);
    this.addSql(`alter table "integration_runs" add constraint "integration_runs_status_check" check ("status" in ('RUNNING', 'SUCCESS', 'FAILED'));`);
    this.addSql(`alter table "integration_runs" alter column "status" set default 'RUNNING';`);

    // crop_varieties.harvest_type uses a native PostgreSQL enum type — use RENAME VALUE (requires PG 10+)
    this.addSql(`alter type "harvest_type_enum" rename value 'single_harvest' to 'SINGLE_HARVEST';`);
    this.addSql(`alter type "harvest_type_enum" rename value 'multi_harvest' to 'MULTI_HARVEST';`);
  }

  override async down(): Promise<void> {
    // Drop uppercase constraints first so lowering values won't violate checks.
    this.addSql(`alter table "tasks" drop constraint if exists "tasks_mode_check";`);
    this.addSql(`alter table "tasks" drop constraint if exists "tasks_status_check";`);
    this.addSql(`alter table "tasks" drop constraint if exists "tasks_priority_check";`);
    this.addSql(`alter table "activities" drop constraint if exists "activities_status_check";`);
    this.addSql(`alter table "users" drop constraint if exists "users_status_check";`);
    this.addSql(`alter table "crop_plans" drop constraint if exists "crop_plans_plan_type_check";`);
    this.addSql(`alter table "crop_plans" drop constraint if exists "crop_plans_type_check";`);
    this.addSql(`alter table "crop_plans" drop constraint if exists "crop_plans_status_check";`);
    this.addSql(`alter table "cultivations" drop constraint if exists "cultivations_stage_check";`);
    this.addSql(`alter table "pop_versions" drop constraint if exists "pop_versions_status_check";`);
    this.addSql(`alter table "swi" drop constraint if exists "swi_status_check";`);
    this.addSql(`alter table "swi" drop constraint if exists "swi_swi_status_check";`);
    this.addSql(`alter table "swi" drop constraint if exists "swi_category_check";`);
    this.addSql(`alter table "swi" drop constraint if exists "swi_swi_category_check";`);
    this.addSql(`alter table "activity_attachments" drop constraint if exists "activity_attachments_file_type_check";`);
    this.addSql(`alter table "changelogs" drop constraint if exists "changelogs_action_check";`);
    this.addSql(`alter table "changelogs" drop constraint if exists "changelogs_triggered_by_check";`);
    this.addSql(`alter table "competencies" drop constraint if exists "competencies_level_check";`);
    this.addSql(`alter table "equipment" drop constraint if exists "equipment_category_check";`);
    this.addSql(`alter table "inputs" drop constraint if exists "inputs_type_check";`);
    this.addSql(`alter table "inputs" drop constraint if exists "inputs_default_uom_check";`);
    this.addSql(`alter table "farms" drop constraint if exists "farms_area_unit_check";`);
    this.addSql(`alter table "plots" drop constraint if exists "plots_area_unit_check";`);
    this.addSql(`alter table "integrations" drop constraint if exists "integrations_protocol_check";`);
    this.addSql(`alter table "integrations" drop constraint if exists "integrations_auth_type_check";`);
    this.addSql(`alter table "integration_runs" drop constraint if exists "integration_runs_status_check";`);

    this.addSql(`update "tasks" set "mode" = lower("mode") where "mode" is not null;`);
    this.addSql(`update "tasks" set "status" = lower("status") where "status" is not null;`);
    this.addSql(`update "tasks" set "priority" = lower("priority") where "priority" is not null;`);
    this.addSql(`alter table "tasks" drop constraint if exists "tasks_mode_check";`);
    this.addSql(`alter table "tasks" drop constraint if exists "tasks_status_check";`);
    this.addSql(`alter table "tasks" drop constraint if exists "tasks_priority_check";`);
    this.addSql(`alter table "tasks" add constraint "tasks_mode_check" check ("mode" in ('draft', 'published'));`);
    this.addSql(`alter table "tasks" add constraint "tasks_status_check" check ("status" in ('todo', 'in_progress', 'on_hold', 'in_review', 'completed', 'cancelled'));`);
    this.addSql(`alter table "tasks" add constraint "tasks_priority_check" check ("priority" in ('low', 'medium', 'high', 'urgent'));`);
    this.addSql(`alter table "tasks" alter column "mode" set default 'draft';`);
    this.addSql(`alter table "tasks" alter column "status" set default 'todo';`);
    this.addSql(`alter table "tasks" alter column "priority" set default 'medium';`);

    this.addSql(`update "activities" set "status" = lower("status") where "status" is not null;`);
    this.addSql(`alter table "activities" drop constraint if exists "activities_status_check";`);
    this.addSql(`alter table "activities" add constraint "activities_status_check" check ("status" in ('todo', 'in_progress', 'on_hold', 'in_review', 'completed', 'cancelled'));`);

    this.addSql(`update "users" set "status" = lower("status") where "status" is not null;`);
    this.addSql(`alter table "users" drop constraint if exists "users_status_check";`);
    this.addSql(`alter table "users" add constraint "users_status_check" check ("status" in ('active', 'inactive', 'suspended'));`);
    this.addSql(`alter table "users" alter column "status" set default 'active';`);

    this.addSql(`update "crop_plans" set "type" = lower("type") where "type" is not null;`);
    this.addSql(`update "crop_plans" set "status" = lower("status") where "status" is not null;`);
    this.addSql(`alter table "crop_plans" drop constraint if exists "crop_plans_type_check";`);
    this.addSql(`alter table "crop_plans" drop constraint if exists "crop_plans_status_check";`);
    this.addSql(`alter table "crop_plans" add constraint "crop_plans_type_check" check ("type" in ('simulation', 'trial', 'actual'));`);
    this.addSql(`alter table "crop_plans" add constraint "crop_plans_status_check" check ("status" in ('planned', 'in_progress', 'completed', 'cancelled'));`);
    this.addSql(`alter table "crop_plans" alter column "type" set default 'actual';`);
    this.addSql(`alter table "crop_plans" alter column "status" set default 'planned';`);

    this.addSql(`update "cultivations" set "stage" = lower("stage") where "stage" is not null;`);
    this.addSql(`alter table "cultivations" drop constraint if exists "cultivations_stage_check";`);
    this.addSql(`alter table "cultivations" add constraint "cultivations_stage_check" check ("stage" in ('sowing', 'germination', 'vegetative', 'flowering', 'fruiting', 'maturation', 'harvesting', 'post_harvest'));`);

    this.addSql(`update "pop_versions" set "status" = lower("status") where "status" is not null;`);
    this.addSql(`alter table "pop_versions" drop constraint if exists "pop_versions_status_check";`);
    this.addSql(`alter table "pop_versions" add constraint "pop_versions_status_check" check ("status" in ('draft', 'pending_review', 'changes_requested', 'published'));`);

    this.addSql(`update "swi" set "status" = lower("status") where "status" is not null;`);
    this.addSql(`update "swi" set "category" = lower("category") where "category" is not null;`);
    this.addSql(`alter table "swi" drop constraint if exists "swi_status_check";`);
    this.addSql(`alter table "swi" drop constraint if exists "swi_category_check";`);
    this.addSql(`alter table "swi" add constraint "swi_status_check" check ("status" in ('draft', 'review', 'published', 'archived'));`);
    this.addSql(`alter table "swi" add constraint "swi_category_check" check ("category" is null or "category" in ('treatment', 'planting', 'fertilization', 'irrigation', 'pest_control', 'harvesting', 'post_harvest', 'maintenance', 'other'));`);
    this.addSql(`alter table "swi" alter column "status" set default 'draft';`);

    this.addSql(`update "activity_attachments" set "file_type" = lower("file_type") where "file_type" is not null;`);
    this.addSql(`alter table "activity_attachments" drop constraint if exists "activity_attachments_file_type_check";`);
    this.addSql(`alter table "activity_attachments" add constraint "activity_attachments_file_type_check" check ("file_type" in ('image', 'video', 'document', 'audio', 'other'));`);

    this.addSql(`update "changelogs" set "action" = lower("action") where "action" is not null;`);
    this.addSql(`update "changelogs" set "triggered_by" = lower("triggered_by") where "triggered_by" is not null;`);
    this.addSql(`alter table "changelogs" drop constraint if exists "changelogs_action_check";`);
    this.addSql(`alter table "changelogs" drop constraint if exists "changelogs_triggered_by_check";`);
    this.addSql(`alter table "changelogs" add constraint "changelogs_action_check" check ("action" in ('create', 'update', 'delete'));`);
    this.addSql(`alter table "changelogs" add constraint "changelogs_triggered_by_check" check ("triggered_by" in ('user', 'system', 'cron'));`);

    this.addSql(`update "audit_logs" set "method" = lower("method") where "method" is not null;`);

    this.addSql(`update "competencies" set "level" = lower("level") where "level" is not null;`);
    this.addSql(`alter table "competencies" drop constraint if exists "competencies_level_check";`);
    this.addSql(`alter table "competencies" add constraint "competencies_level_check" check ("level" in ('basic', 'intermediate', 'advanced', 'expert'));`);

    this.addSql(`update "equipment" set "category" = lower("category") where "category" is not null;`);
    this.addSql(`alter table "equipment" drop constraint if exists "equipment_category_check";`);
    this.addSql(`alter table "equipment" add constraint "equipment_category_check" check ("category" in ('tillage', 'irrigation', 'spraying', 'harvesting', 'seeding', 'processing', 'transport', 'measurement', 'other'));`);

    this.addSql(`update "inputs" set "type" = lower("type") where "type" is not null;`);
    this.addSql(`update "inputs" set "default_uom" = lower("default_uom") where "default_uom" is not null;`);
    this.addSql(`alter table "inputs" drop constraint if exists "inputs_type_check";`);
    this.addSql(`alter table "inputs" drop constraint if exists "inputs_default_uom_check";`);
    this.addSql(`alter table "inputs" add constraint "inputs_type_check" check ("type" in ('organic_manure', 'fertilizer', 'seed', 'pesticide', 'herbicide', 'fungicide', 'bioagent', 'other'));`);
    this.addSql(`alter table "inputs" add constraint "inputs_default_uom_check" check ("default_uom" in ('kg', 'g', 'lbs', 'tons', 'l', 'ml', 'gal', 'nos', 'pcs', 'bags', 'boxes', 'bottles', 'cans', 'acre', 'hectare', 'sqm', 'sqft', 'm', 'cm', 'ft', 'hours', 'days', 'weeks', 'months'));`);

    this.addSql(`update "farms" set "area_unit" = lower("area_unit") where "area_unit" is not null;`);
    this.addSql(`update "plots" set "area_unit" = lower("area_unit") where "area_unit" is not null;`);
    this.addSql(`alter table "farms" drop constraint if exists "farms_area_unit_check";`);
    this.addSql(`alter table "plots" drop constraint if exists "plots_area_unit_check";`);
    this.addSql(`alter table "farms" add constraint "farms_area_unit_check" check ("area_unit" in ('kg', 'g', 'lbs', 'tons', 'l', 'ml', 'gal', 'nos', 'pcs', 'bags', 'boxes', 'bottles', 'cans', 'acre', 'hectare', 'sqm', 'sqft', 'm', 'cm', 'ft', 'hours', 'days', 'weeks', 'months'));`);
    this.addSql(`alter table "plots" add constraint "plots_area_unit_check" check ("area_unit" in ('kg', 'g', 'lbs', 'tons', 'l', 'ml', 'gal', 'nos', 'pcs', 'bags', 'boxes', 'bottles', 'cans', 'acre', 'hectare', 'sqm', 'sqft', 'm', 'cm', 'ft', 'hours', 'days', 'weeks', 'months'));`);

    this.addSql(`update "integrations" set "protocol" = lower("protocol") where "protocol" is not null;`);
    this.addSql(`update "integrations" set "auth_type" = lower("auth_type") where "auth_type" is not null;`);
    this.addSql(`alter table "integrations" drop constraint if exists "integrations_protocol_check";`);
    this.addSql(`alter table "integrations" drop constraint if exists "integrations_auth_type_check";`);
    this.addSql(`alter table "integrations" add constraint "integrations_protocol_check" check ("protocol" in ('http', 'mqtt'));`);
    this.addSql(`alter table "integrations" add constraint "integrations_auth_type_check" check ("auth_type" in ('bearer', 'api_key', 'basic', 'none'));`);
    this.addSql(`alter table "integrations" alter column "protocol" set default 'http';`);
    this.addSql(`alter table "integrations" alter column "auth_type" set default 'bearer';`);

    this.addSql(`update "integration_runs" set "status" = lower("status") where "status" is not null;`);
    this.addSql(`alter table "integration_runs" drop constraint if exists "integration_runs_status_check";`);
    this.addSql(`alter table "integration_runs" add constraint "integration_runs_status_check" check ("status" in ('running', 'success', 'failed'));`);
    this.addSql(`alter table "integration_runs" alter column "status" set default 'running';`);

    this.addSql(`alter type "harvest_type_enum" rename value 'SINGLE_HARVEST' to 'single_harvest';`);
    this.addSql(`alter type "harvest_type_enum" rename value 'MULTI_HARVEST' to 'multi_harvest';`);
  }
}
