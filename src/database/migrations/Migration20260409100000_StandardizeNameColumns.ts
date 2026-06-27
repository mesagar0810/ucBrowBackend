import { Migration } from '@mikro-orm/migrations';

export class Migration20260409100000_StandardizeNameColumns extends Migration {
  override async up(): Promise<void> {
    this.addSql(`alter table "crops" rename column "crop_name" to "name";`);
    this.addSql(`alter table "crop_varieties" rename column "variety_name" to "name";`);
    this.addSql(`alter table "farms" rename column "farm_name" to "name";`);
    this.addSql(`alter table "inputs" rename column "input_name" to "name";`);
    this.addSql(`alter table "equipment" rename column "equipment_name" to "name";`);
    this.addSql(`alter table "competencies" rename column "competency_name" to "name";`);
    this.addSql(`alter table "task_categories" rename column "category_name" to "name";`);
    this.addSql(`alter table "crop_plans" rename column "plan_name" to "name";`);
    this.addSql(`alter table "plots" rename column "plot_name" to "name";`);
    this.addSql(`alter table "pop" rename column "pop_name" to "name";`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "pop" rename column "name" to "pop_name";`);
    this.addSql(`alter table "plots" rename column "name" to "plot_name";`);
    this.addSql(`alter table "crop_plans" rename column "name" to "plan_name";`);
    this.addSql(`alter table "task_categories" rename column "name" to "category_name";`);
    this.addSql(`alter table "competencies" rename column "name" to "competency_name";`);
    this.addSql(`alter table "equipment" rename column "name" to "equipment_name";`);
    this.addSql(`alter table "inputs" rename column "name" to "input_name";`);
    this.addSql(`alter table "farms" rename column "name" to "farm_name";`);
    this.addSql(`alter table "crop_varieties" rename column "name" to "variety_name";`);
    this.addSql(`alter table "crops" rename column "name" to "crop_name";`);
  }
}

