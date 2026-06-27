import { Migration } from '@mikro-orm/migrations';

export class Migration20260410062824 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table "changelogs" drop constraint if exists "changelogs_action_check";`);
    this.addSql(`alter table "changelogs" drop constraint if exists "changelogs_triggered_by_check";`);

    this.addSql(`alter table "competencies" drop constraint if exists "competencies_level_check";`);
    this.addSql(`alter table "competencies" drop constraint if exists "competencies_competency_level_check";`);

    this.addSql(`alter table "equipment" drop constraint if exists "equipment_category_check";`);
    this.addSql(`alter table "equipment" drop constraint if exists "equipment_equipment_category_check";`);

    this.addSql(`alter table "inputs" drop constraint if exists "inputs_default_uom_check";`);
    this.addSql(`alter table "inputs" drop constraint if exists "inputs_input_default_uom_check";`);
    this.addSql(`alter table "inputs" drop constraint if exists "inputs_type_check";`);
    this.addSql(`alter table "inputs" drop constraint if exists "inputs_input_type_check";`);

    this.addSql(`alter table "swi" drop constraint if exists "swi_category_check";`);
    this.addSql(`alter table "swi" drop constraint if exists "swi_swi_category_check";`);
    this.addSql(`alter table "swi" drop constraint if exists "swi_status_check";`);
    this.addSql(`alter table "swi" drop constraint if exists "swi_swi_status_check";`);

    this.addSql(`alter table "pop" drop constraint "pop_crop_id_foreign";`);

    this.addSql(`alter table "pop_versions" drop constraint if exists "pop_versions_status_check";`);

    this.addSql(`alter table "pop_versions" drop constraint "pop_versions_pop_id_foreign";`);

    this.addSql(`alter table "activity_attachments" drop constraint if exists "activity_attachments_file_type_check";`);
    this.addSql(`alter table "activities" drop constraint if exists "activities_status_check";`);

    // Data Transformation: Lowercase Enum values to explicitly pass the new constraints
    this.addSql(`update "changelogs" set "action" = lower("action"), "triggered_by" = lower("triggered_by");`);
    this.addSql(`update "competencies" set "level" = lower("level");`);
    this.addSql(`update "equipment" set "category" = lower("category");`);
    this.addSql(`update "swi" set "category" = lower("category"), "status" = lower("status");`);
    this.addSql(`update "pop_versions" set "status" = lower("status");`);
    this.addSql(`update "activity_attachments" set "file_type" = lower("file_type");`);
    this.addSql(`update "audit_logs" set "method" = lower("method");`);
    this.addSql(`update "activities" set "status" = lower("status");`);
    this.addSql(`update "activities" set "status" = 'todo' where "status" is null;`);
    
    // Explicit manual mappings for the UOM -> UnitOfMeasure transition
    this.addSql(`update "inputs" set "type" = lower("type");`);
    this.addSql(`
      update "inputs" set "default_uom" = 
        case 
          when "default_uom" = 'LITER' then 'l'
          when "default_uom" = 'NUMBERS' then 'nos'
          when "default_uom" = 'OTHER' then 'nos'
          else lower("default_uom") 
        end
      where "default_uom" is not null;
    `);

    this.addSql(`alter table "changelogs" add constraint "changelogs_action_check" check("action" in ('create', 'update', 'delete'));`);
    this.addSql(`alter table "changelogs" add constraint "changelogs_triggered_by_check" check("triggered_by" in ('user', 'system', 'cron'));`);

    this.addSql(`alter table "competencies" add constraint "competencies_level_check" check("level" in ('basic', 'intermediate', 'advanced', 'expert'));`);
    this.addSql(`alter index "competencies_competency_code_index" rename to "competencies_code_index";`);
    this.addSql(`alter table "competencies" drop constraint "competencies_competency_code_unique";`);
    this.addSql(`alter table "competencies" add constraint "competencies_code_unique" unique ("code");`);

    this.addSql(`alter table "crops" drop constraint "crops_crop_name_unique";`);
    this.addSql(`alter table "crops" add constraint "crops_name_unique" unique ("name");`);

    this.addSql(`alter table "equipment" add constraint "equipment_category_check" check("category" in ('tillage', 'irrigation', 'spraying', 'harvesting', 'seeding', 'processing', 'transport', 'measurement', 'other'));`);
    this.addSql(`alter index "equipment_equipment_code_index" rename to "equipment_code_index";`);
    this.addSql(`alter table "equipment" drop constraint "equipment_equipment_code_unique";`);
    this.addSql(`alter table "equipment" add constraint "equipment_code_unique" unique ("code");`);

    this.addSql(`alter table "inputs" add constraint "inputs_default_uom_check" check("default_uom" in ('kg', 'g', 'lbs', 'tons', 'l', 'ml', 'gal', 'nos', 'pcs', 'bags', 'boxes', 'bottles', 'cans', 'acre', 'hectare', 'sqm', 'sqft', 'm', 'cm', 'ft', 'hours', 'days', 'weeks', 'months'));`);
    this.addSql(`alter table "inputs" add constraint "inputs_type_check" check("type" in ('organic_manure', 'fertilizer', 'seed', 'pesticide', 'herbicide', 'fungicide', 'bioagent', 'other'));`);
    this.addSql(`alter index "inputs_input_code_index" rename to "inputs_code_index";`);
    this.addSql(`alter table "inputs" drop constraint "inputs_input_code_unique";`);
    this.addSql(`alter table "inputs" add constraint "inputs_code_unique" unique ("code");`);


    this.addSql(`alter table "swi" add constraint "swi_category_check" check("category" in ('treatment', 'planting', 'fertilization', 'irrigation', 'pest_control', 'harvesting', 'post_harvest', 'maintenance', 'other'));`);
    this.addSql(`alter index "swi_swi_code_index" rename to "swi_code_index";`);
    this.addSql(`alter table "swi" drop constraint "swi_swi_code_unique";`);
    this.addSql(`alter table "swi" add constraint "swi_code_unique" unique ("code");`);

    this.addSql(`alter table "task_categories" drop constraint "task_categories_category_name_unique";`);
    this.addSql(`alter table "task_categories" add constraint "task_categories_name_unique" unique ("name");`);

    this.addSql(`alter table "farms" drop constraint "farms_farm_code_unique";`);
    this.addSql(`alter table "farms" add constraint "farms_code_unique" unique ("code");`);

    this.addSql(`alter table "plots" drop constraint "plots_farm_id_plot_code_unique";`);
    this.addSql(`alter table "plots" add constraint "plots_farm_id_code_unique" unique ("farm_id", "code");`);

    this.addSql(`alter table "crop_varieties" drop constraint "crop_varieties_crop_id_variety_name_unique";`);
    this.addSql(`alter table "crop_varieties" add constraint "crop_varieties_crop_id_name_unique" unique ("crop_id", "name");`);

    this.addSql(`alter table "pop" add constraint "pop_crop_id_foreign" foreign key ("crop_id") references "crops" ("id") on update cascade on delete set null;`);
    this.addSql(`alter index "pop_pop_code_index" rename to "pop_code_index";`);
    this.addSql(`alter table "pop" drop constraint "pop_pop_code_unique";`);
    this.addSql(`alter table "pop" add constraint "pop_code_unique" unique ("code");`);

    this.addSql(`alter table "pop_versions" alter column "version" type int using ("version"::int);`);
    this.addSql(`alter table "pop_versions" add constraint "pop_versions_status_check" check("status" in ('draft', 'pending_review', 'changes_requested', 'published'));`);
    this.addSql(`alter table "pop_versions" add constraint "pop_versions_pop_id_foreign" foreign key ("pop_id") references "pop" ("id") on update cascade;`);


    this.addSql(`alter table "activities" alter column "status" type text using ("status"::text);`);
    this.addSql(`alter table "activities" alter column "status" set not null;`);
    this.addSql(`alter table "activities" add constraint "activities_status_check" check("status" in ('todo', 'in_progress', 'on_hold', 'in_review', 'completed', 'cancelled'));`);


    this.addSql(`alter table "activity_attachments" add constraint "activity_attachments_file_type_check" check("file_type" in ('image', 'video', 'document', 'audio', 'other'));`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "changelogs" drop constraint if exists "changelogs_action_check";`);
    this.addSql(`alter table "changelogs" drop constraint if exists "changelogs_triggered_by_check";`);

    this.addSql(`alter table "competencies" drop constraint if exists "competencies_level_check";`);

    this.addSql(`alter table "equipment" drop constraint if exists "equipment_category_check";`);

    this.addSql(`alter table "inputs" drop constraint if exists "inputs_type_check";`);
    this.addSql(`alter table "inputs" drop constraint if exists "inputs_default_uom_check";`);

    this.addSql(`alter table "onboarding_templates" drop constraint "onboarding_templates_data_source_type_id_foreign";`);

    this.addSql(`alter table "swi" drop constraint if exists "swi_category_check";`);

    this.addSql(`alter table "pop" drop constraint "pop_crop_id_foreign";`);

    this.addSql(`alter table "activities" drop constraint if exists "activities_status_check";`);

    this.addSql(`alter table "activity_attachments" drop constraint if exists "activity_attachments_file_type_check";`);

    this.addSql(`alter table "pop_versions" drop constraint if exists "pop_versions_status_check";`);

    this.addSql(`alter table "pop_versions" drop constraint "pop_versions_pop_id_foreign";`);

    this.addSql(`alter table "changelogs" add constraint "changelogs_action_check" check("action" in ('CREATE', 'UPDATE', 'DELETE'));`);
    this.addSql(`alter table "changelogs" add constraint "changelogs_triggered_by_check" check("triggered_by" in ('USER', 'SYSTEM', 'CRON'));`);

    this.addSql(`alter table "competencies" add constraint "competencies_level_check" check("level" in ('BASIC', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'));`);
    this.addSql(`alter index "competencies_code_index" rename to "competencies_competency_code_index";`);
    this.addSql(`alter table "competencies" drop constraint "competencies_code_unique";`);
    this.addSql(`alter table "competencies" add constraint "competencies_competency_code_unique" unique ("code");`);

    this.addSql(`alter table "crops" drop constraint "crops_name_unique";`);
    this.addSql(`alter table "crops" add constraint "crops_crop_name_unique" unique ("name");`);

    this.addSql(`alter table "equipment" add constraint "equipment_category_check" check("category" in ('TILLAGE', 'IRRIGATION', 'SPRAYING', 'HARVESTING', 'SEEDING', 'PROCESSING', 'TRANSPORT', 'MEASUREMENT', 'OTHER'));`);
    this.addSql(`alter index "equipment_code_index" rename to "equipment_equipment_code_index";`);
    this.addSql(`alter table "equipment" drop constraint "equipment_code_unique";`);
    this.addSql(`alter table "equipment" add constraint "equipment_equipment_code_unique" unique ("code");`);

    this.addSql(`alter table "inputs" add constraint "inputs_type_check" check("type" in ('ORGANIC_MANURE', 'FERTILIZER', 'SEED', 'PESTICIDE', 'HERBICIDE', 'FUNGICIDE', 'BIOAGENT', 'OTHER'));`);
    this.addSql(`alter table "inputs" add constraint "inputs_default_uom_check" check("default_uom" in ('KG', 'G', 'LBS', 'TONS', 'LITER', 'ML', 'NUMBERS', 'ACRE', 'HECTARE', 'OTHER'));`);
    this.addSql(`alter index "inputs_code_index" rename to "inputs_input_code_index";`);
    this.addSql(`alter table "inputs" drop constraint "inputs_code_unique";`);
    this.addSql(`alter table "inputs" add constraint "inputs_input_code_unique" unique ("code");`);

    this.addSql(`drop index "onboarding_templates_data_source_type_id_index";`);

    this.addSql(`alter table "onboarding_templates" rename column "default_connection_config" to "template_config";`);

    this.addSql(`alter table "swi" add constraint "swi_category_check" check("category" in ('TREATMENT', 'PLANTING', 'FERTILIZATION', 'IRRIGATION', 'PEST_CONTROL', 'HARVESTING', 'POST_HARVEST', 'MAINTENANCE', 'OTHER'));`);
    this.addSql(`alter index "swi_code_index" rename to "swi_swi_code_index";`);
    this.addSql(`alter table "swi" drop constraint "swi_code_unique";`);
    this.addSql(`alter table "swi" add constraint "swi_swi_code_unique" unique ("code");`);

    this.addSql(`alter table "task_categories" drop constraint "task_categories_name_unique";`);
    this.addSql(`alter table "task_categories" add constraint "task_categories_category_name_unique" unique ("name");`);

    this.addSql(`alter table "farms" drop constraint "farms_code_unique";`);
    this.addSql(`alter table "farms" add constraint "farms_farm_code_unique" unique ("code");`);

    this.addSql(`alter table "plots" drop constraint "plots_farm_id_code_unique";`);
    this.addSql(`alter table "plots" add constraint "plots_farm_id_plot_code_unique" unique ("farm_id", "code");`);

    this.addSql(`alter table "crop_varieties" drop constraint "crop_varieties_crop_id_name_unique";`);
    this.addSql(`alter table "crop_varieties" add constraint "crop_varieties_crop_id_variety_name_unique" unique ("crop_id", "name");`);

    this.addSql(`alter table "pop" add constraint "pop_crop_id_foreign" foreign key ("crop_id") references "crops" ("id") on update cascade;`);
    this.addSql(`alter index "pop_code_index" rename to "pop_pop_code_index";`);
    this.addSql(`alter table "pop" drop constraint "pop_code_unique";`);
    this.addSql(`alter table "pop" add constraint "pop_pop_code_unique" unique ("code");`);

    this.addSql(`alter table "activities" alter column "status" type varchar(50) using ("status"::varchar(50));`);
    this.addSql(`alter table "activities" alter column "status" drop not null;`);

    this.addSql(`alter table "activity_attachments" add constraint "activity_attachments_file_type_check" check("file_type" in ('Image', 'Video', 'Document', 'Audio', 'Other'));`);

    this.addSql(`alter table "pop_versions" alter column "version" type integer using ("version"::integer);`);
    this.addSql(`alter table "pop_versions" add constraint "pop_versions_status_check" check("status" in ('DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED'));`);
    this.addSql(`alter table "pop_versions" add constraint "pop_versions_pop_id_foreign" foreign key ("pop_id") references "pop" ("id") on update cascade on delete cascade;`);
  }

}
