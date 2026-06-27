import { Migration } from '@mikro-orm/migrations';

/**
 * Align remaining enum-like DB columns with code enums/documentation:
 * - changelogs.triggered_by: use upper-case values to match TriggeredBy enum
 * - cultivations.stage: use lowercase snake_case to match CultivationStage enum + docs
 * - farms/plots.area_unit: use 'nos' instead of 'NOS' to match UnitOfMeasure enum
 */
export class Migration20260210123000_EnumConsistencyFixes extends Migration {
  override async up(): Promise<void> {
    // --- changelogs.triggered_by: lowercase -> UPPERCASE ---
    this.addSql(
      `UPDATE "changelogs" SET "triggered_by" = 'USER' WHERE "triggered_by" = 'user'`,
    );
    this.addSql(
      `UPDATE "changelogs" SET "triggered_by" = 'SYSTEM' WHERE "triggered_by" = 'system'`,
    );
    this.addSql(
      `UPDATE "changelogs" SET "triggered_by" = 'CRON' WHERE "triggered_by" = 'cron'`,
    );
    this.addSql(
      `ALTER TABLE "changelogs" DROP CONSTRAINT IF EXISTS "changelogs_triggered_by_check"`,
    );
    this.addSql(
      `ALTER TABLE "changelogs" ADD CONSTRAINT "changelogs_triggered_by_check" CHECK ("triggered_by" IN ('USER', 'SYSTEM', 'CRON'))`,
    );

    // --- cultivations.stage: PascalCase -> lowercase snake_case ---
    this.addSql(
      `UPDATE "cultivations" SET "stage" = 'sowing' WHERE "stage" = 'Sowing'`,
    );
    this.addSql(
      `UPDATE "cultivations" SET "stage" = 'germination' WHERE "stage" = 'Germination'`,
    );
    this.addSql(
      `UPDATE "cultivations" SET "stage" = 'vegetative' WHERE "stage" = 'Vegetative'`,
    );
    this.addSql(
      `UPDATE "cultivations" SET "stage" = 'flowering' WHERE "stage" = 'Flowering'`,
    );
    this.addSql(
      `UPDATE "cultivations" SET "stage" = 'fruiting' WHERE "stage" = 'Fruiting'`,
    );
    this.addSql(
      `UPDATE "cultivations" SET "stage" = 'maturation' WHERE "stage" = 'Maturation'`,
    );
    this.addSql(
      `UPDATE "cultivations" SET "stage" = 'harvesting' WHERE "stage" = 'Harvesting'`,
    );
    this.addSql(
      `UPDATE "cultivations" SET "stage" = 'post_harvest' WHERE "stage" = 'Post Harvest'`,
    );
    this.addSql(
      `ALTER TABLE "cultivations" DROP CONSTRAINT IF EXISTS "cultivations_stage_check"`,
    );
    this.addSql(
      `ALTER TABLE "cultivations" ADD CONSTRAINT "cultivations_stage_check" CHECK ("stage" IN ('sowing', 'germination', 'vegetative', 'flowering', 'fruiting', 'maturation', 'harvesting', 'post_harvest'))`,
    );

    // --- farms/plots.area_unit: 'NOS' -> 'nos' to match UnitOfMeasure enum ---
    this.addSql(
      `UPDATE "farms" SET "area_unit" = 'nos' WHERE "area_unit" = 'NOS'`,
    );
    this.addSql(
      `UPDATE "plots" SET "area_unit" = 'nos' WHERE "area_unit" = 'NOS'`,
    );
    this.addSql(
      `ALTER TABLE "farms" DROP CONSTRAINT IF EXISTS "farms_area_unit_check"`,
    );
    this.addSql(
      `ALTER TABLE "farms" ADD CONSTRAINT "farms_area_unit_check" CHECK ("area_unit" IN ('kg', 'g', 'lbs', 'tons', 'l', 'ml', 'gal', 'nos', 'pcs', 'bags', 'boxes', 'bottles', 'cans', 'acre', 'hectare', 'sqm', 'sqft', 'm', 'cm', 'ft', 'hours', 'days', 'weeks', 'months'))`,
    );
    this.addSql(
      `ALTER TABLE "plots" DROP CONSTRAINT IF EXISTS "plots_area_unit_check"`,
    );
    this.addSql(
      `ALTER TABLE "plots" ADD CONSTRAINT "plots_area_unit_check" CHECK ("area_unit" IN ('kg', 'g', 'lbs', 'tons', 'l', 'ml', 'gal', 'nos', 'pcs', 'bags', 'boxes', 'bottles', 'cans', 'acre', 'hectare', 'sqm', 'sqft', 'm', 'cm', 'ft', 'hours', 'days', 'weeks', 'months'))`,
    );
  }

  override async down(): Promise<void> {
    // --- revert changelogs.triggered_by to lowercase ---
    this.addSql(
      `UPDATE "changelogs" SET "triggered_by" = 'user' WHERE "triggered_by" = 'USER'`,
    );
    this.addSql(
      `UPDATE "changelogs" SET "triggered_by" = 'system' WHERE "triggered_by" = 'SYSTEM'`,
    );
    this.addSql(
      `UPDATE "changelogs" SET "triggered_by" = 'cron' WHERE "triggered_by" = 'CRON'`,
    );
    this.addSql(
      `ALTER TABLE "changelogs" DROP CONSTRAINT IF EXISTS "changelogs_triggered_by_check"`,
    );
    this.addSql(
      `ALTER TABLE "changelogs" ADD CONSTRAINT "changelogs_triggered_by_check" CHECK ("triggered_by" IN ('user', 'system', 'cron'))`,
    );

    // --- revert cultivations.stage to PascalCase form ---
    this.addSql(
      `UPDATE "cultivations" SET "stage" = 'Sowing' WHERE "stage" = 'sowing'`,
    );
    this.addSql(
      `UPDATE "cultivations" SET "stage" = 'Germination' WHERE "stage" = 'germination'`,
    );
    this.addSql(
      `UPDATE "cultivations" SET "stage" = 'Vegetative' WHERE "stage" = 'vegetative'`,
    );
    this.addSql(
      `UPDATE "cultivations" SET "stage" = 'Flowering' WHERE "stage" = 'flowering'`,
    );
    this.addSql(
      `UPDATE "cultivations" SET "stage" = 'Fruiting' WHERE "stage" = 'fruiting'`,
    );
    this.addSql(
      `UPDATE "cultivations" SET "stage" = 'Maturation' WHERE "stage" = 'maturation'`,
    );
    this.addSql(
      `UPDATE "cultivations" SET "stage" = 'Harvesting' WHERE "stage" = 'harvesting'`,
    );
    this.addSql(
      `UPDATE "cultivations" SET "stage" = 'Post Harvest' WHERE "stage" = 'post_harvest'`,
    );
    this.addSql(
      `ALTER TABLE "cultivations" DROP CONSTRAINT IF EXISTS "cultivations_stage_check"`,
    );
    this.addSql(
      `ALTER TABLE "cultivations" ADD CONSTRAINT "cultivations_stage_check" CHECK ("stage" IN ('Sowing', 'Germination', 'Vegetative', 'Flowering', 'Fruiting', 'Maturation', 'Harvesting', 'Post Harvest'))`,
    );

    // --- revert farms/plots.area_unit back to 'NOS' ---
    this.addSql(
      `UPDATE "farms" SET "area_unit" = 'NOS' WHERE "area_unit" = 'nos'`,
    );
    this.addSql(
      `UPDATE "plots" SET "area_unit" = 'NOS' WHERE "area_unit" = 'nos'`,
    );
    this.addSql(
      `ALTER TABLE "farms" DROP CONSTRAINT IF EXISTS "farms_area_unit_check"`,
    );
    this.addSql(
      `ALTER TABLE "farms" ADD CONSTRAINT "farms_area_unit_check" CHECK ("area_unit" IN ('kg', 'g', 'lbs', 'tons', 'l', 'ml', 'gal', 'NOS', 'pcs', 'bags', 'boxes', 'bottles', 'cans', 'acre', 'hectare', 'sqm', 'sqft', 'm', 'cm', 'ft', 'hours', 'days', 'weeks', 'months'))`,
    );
    this.addSql(
      `ALTER TABLE "plots" DROP CONSTRAINT IF EXISTS "plots_area_unit_check"`,
    );
    this.addSql(
      `ALTER TABLE "plots" ADD CONSTRAINT "plots_area_unit_check" CHECK ("area_unit" IN ('kg', 'g', 'lbs', 'tons', 'l', 'ml', 'gal', 'NOS', 'pcs', 'bags', 'boxes', 'bottles', 'cans', 'acre', 'hectare', 'sqm', 'sqft', 'm', 'cm', 'ft', 'hours', 'days', 'weeks', 'months'))`,
    );
  }
}

