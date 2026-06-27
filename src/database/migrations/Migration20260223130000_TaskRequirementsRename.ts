import { Migration } from '@mikro-orm/migrations';

/**
 * Rename mis-spelled requirement fields on tasks:
 * - equipement_requirement   -> equipment_requirement
 * - personel_requirment      -> personnel_requirement
 * - time_requirment          -> time_requirement
 *
 * input_requirement is already correctly spelled and is left as-is.
 */
export class Migration20260223130000_TaskRequirementsRename extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      'ALTER TABLE "tasks" ' +
        'RENAME COLUMN "equipement_requirement" TO "equipment_requirement";',
    );
    this.addSql(
      'ALTER TABLE "tasks" ' +
        'RENAME COLUMN "personel_requirment" TO "personnel_requirement";',
    );
    this.addSql(
      'ALTER TABLE "tasks" ' +
        'RENAME COLUMN "time_requirment" TO "time_requirement";',
    );
  }

  override async down(): Promise<void> {
    this.addSql(
      'ALTER TABLE "tasks" ' +
        'RENAME COLUMN "equipment_requirement" TO "equipement_requirement";',
    );
    this.addSql(
      'ALTER TABLE "tasks" ' +
        'RENAME COLUMN "personnel_requirement" TO "personel_requirment";',
    );
    this.addSql(
      'ALTER TABLE "tasks" ' +
        'RENAME COLUMN "time_requirement" TO "time_requirment";',
    );
  }
}

