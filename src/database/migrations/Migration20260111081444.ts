import { Migration } from '@mikro-orm/migrations';

export class Migration20260111081444 extends Migration {
  override async up(): Promise<void> {
    // Check if the pop_task_swis table exists before adding constraint
    // This makes the migration safe to run on both fresh and existing databases
    this.addSql(`
      DO $$
      BEGIN
        -- Only add the constraint if the table exists and the constraint doesn't exist
        IF EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = 'pop_task_swis'
        ) AND NOT EXISTS (
          SELECT FROM information_schema.table_constraints 
          WHERE constraint_name = 'pop_task_swis_swi_code_foreign'
          AND table_name = 'pop_task_swis'
        ) THEN
          ALTER TABLE "pop_task_swis" 
          ADD CONSTRAINT "pop_task_swis_swi_code_foreign" 
          FOREIGN KEY ("swi_code") 
          REFERENCES "swi" ("swi_code") 
          ON UPDATE CASCADE 
          ON DELETE RESTRICT;
        END IF;
      END $$;
    `);
  }

  override async down(): Promise<void> {
    // Remove the foreign key constraint if it exists
    this.addSql(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT FROM information_schema.table_constraints 
          WHERE constraint_name = 'pop_task_swis_swi_code_foreign'
          AND table_name = 'pop_task_swis'
        ) THEN
          ALTER TABLE "pop_task_swis" 
          DROP CONSTRAINT "pop_task_swis_swi_code_foreign";
        END IF;
      END $$;
    `);
  }
}