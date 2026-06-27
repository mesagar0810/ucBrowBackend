import { Migration } from '@mikro-orm/migrations';

export class Migration20260409110000_StandardizeCoreColumns extends Migration {
  override async up(): Promise<void> {
    this.addSql(`alter table "farms" rename column "farm_code" to "code";`);
    this.addSql(`alter table "plots" rename column "plot_code" to "code";`);
    this.addSql(`alter table "tasks" rename column "task_title" to "title";`);
    this.addSql(`alter table "tasks" rename column "task_description" to "description";`);
    this.addSql(`alter table "activities" rename column "activity_type" to "type";`);
    this.addSql(`alter table "swi" rename column "swi_code" to "code";`);
    this.addSql(`alter table "crop_plans" rename column "plan_type" to "type";`);
    this.addSql(`alter table "pop" rename column "pop_code" to "code";`);
    this.addSql(`alter table "equipment" rename column "equipment_code" to "code";`);
    this.addSql(`alter table "equipment" rename column "equipment_category" to "category";`);
    this.addSql(`alter table "inputs" rename column "input_code" to "code";`);
    this.addSql(`alter table "inputs" rename column "input_type" to "type";`);
    this.addSql(`alter table "competencies" rename column "competency_code" to "code";`);
    this.addSql(`alter table "competencies" rename column "competency_level" to "level";`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "competencies" rename column "level" to "competency_level";`);
    this.addSql(`alter table "competencies" rename column "code" to "competency_code";`);
    this.addSql(`alter table "inputs" rename column "type" to "input_type";`);
    this.addSql(`alter table "inputs" rename column "code" to "input_code";`);
    this.addSql(`alter table "equipment" rename column "category" to "equipment_category";`);
    this.addSql(`alter table "equipment" rename column "code" to "equipment_code";`);
    this.addSql(`alter table "pop" rename column "code" to "pop_code";`);
    this.addSql(`alter table "crop_plans" rename column "type" to "plan_type";`);
    this.addSql(`alter table "swi" rename column "code" to "swi_code";`);
    this.addSql(`alter table "activities" rename column "type" to "activity_type";`);
    this.addSql(`alter table "tasks" rename column "description" to "task_description";`);
    this.addSql(`alter table "tasks" rename column "title" to "task_title";`);
    this.addSql(`alter table "plots" rename column "code" to "plot_code";`);
    this.addSql(`alter table "farms" rename column "code" to "farm_code";`);
  }
}

