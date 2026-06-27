import { Migration } from '@mikro-orm/migrations';

export class Migration20260429113000_TaskDescriptionVarcharInstructionsText extends Migration {
  override async up(): Promise<void> {
    this.addSql(`
      alter table "tasks"
      alter column "description" type varchar(500)
      using left("description", 500);
    `);

    this.addSql(`
      alter table "tasks"
      alter column "instructions" type text
      using "instructions"::text;
    `);
  }

  override async down(): Promise<void> {
    this.addSql(`
      alter table "tasks"
      alter column "description" type text
      using "description"::text;
    `);

    this.addSql(`
      alter table "tasks"
      alter column "instructions" type varchar(500)
      using left("instructions", 500);
    `);
  }
}
