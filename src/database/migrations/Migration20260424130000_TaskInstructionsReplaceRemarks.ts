import { Migration } from '@mikro-orm/migrations';

export class Migration20260424130000_TaskInstructionsReplaceRemarks extends Migration {
  override async up(): Promise<void> {
    this.addSql(`
      alter table "tasks"
      add column if not exists "instructions" varchar(500) null;
    `);

    this.addSql(`
      update "tasks"
      set "instructions" = "remarks"
      where "instructions" is null and "remarks" is not null;
    `);

    this.addSql(`
      comment on column "tasks"."instructions" is 'Task execution instructions';
    `);

    this.addSql(`
      alter table "tasks"
      drop column if exists "remarks";
    `);
  }

  override async down(): Promise<void> {
    this.addSql(`
      alter table "tasks"
      add column if not exists "remarks" varchar(500) null;
    `);

    this.addSql(`
      update "tasks"
      set "remarks" = "instructions"
      where "remarks" is null and "instructions" is not null;
    `);

    this.addSql(`
      comment on column "tasks"."remarks" is 'Legacy field from FarmTask for additional notes';
    `);

    this.addSql(`
      alter table "tasks"
      drop column if exists "instructions";
    `);
  }
}
