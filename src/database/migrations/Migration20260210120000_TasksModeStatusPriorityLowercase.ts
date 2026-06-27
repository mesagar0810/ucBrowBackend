import { Migration } from '@mikro-orm/migrations';

/**
 * Align DB CHECK constraints and defaults with app enums (lowercase).
 * - tasks: mode, status, priority (Task entity)
 * - users: status (User entity)
 * - crop_plans: plan_type, status (CropPlan entity)
 */
export class Migration20260210120000_TasksModeStatusPriorityLowercase extends Migration {
  override async up(): Promise<void> {
    // --- tasks ---
    this.addSql(
      `UPDATE tasks SET mode = 'draft' WHERE mode = 'Draft'`,
    );
    this.addSql(
      `UPDATE tasks SET mode = 'published' WHERE mode = 'Published'`,
    );
    this.addSql(
      `UPDATE tasks SET status = 'todo' WHERE status = 'ToDo'`,
    );
    this.addSql(
      `UPDATE tasks SET status = 'in_progress' WHERE status = 'InProgress'`,
    );
    this.addSql(
      `UPDATE tasks SET status = 'on_hold' WHERE status = 'OnHold'`,
    );
    this.addSql(
      `UPDATE tasks SET status = 'in_review' WHERE status = 'InReview'`,
    );
    this.addSql(
      `UPDATE tasks SET status = 'completed' WHERE status = 'Completed'`,
    );
    this.addSql(
      `UPDATE tasks SET status = 'cancelled' WHERE status = 'Cancelled'`,
    );
    this.addSql(
      `UPDATE tasks SET priority = 'low' WHERE priority = 'Low'`,
    );
    this.addSql(
      `UPDATE tasks SET priority = 'medium' WHERE priority = 'Medium'`,
    );
    this.addSql(
      `UPDATE tasks SET priority = 'high' WHERE priority = 'High'`,
    );
    this.addSql(
      `UPDATE tasks SET priority = 'urgent' WHERE priority = 'Urgent'`,
    );

    // 2. Drop old CHECK constraints and set new ones + defaults
    this.addSql(
      `ALTER TABLE tasks DROP CONSTRAINT IF EXISTS tasks_mode_check`,
    );
    this.addSql(
      `ALTER TABLE tasks ADD CONSTRAINT tasks_mode_check CHECK (mode IN ('draft', 'published'))`,
    );
    this.addSql(
      `ALTER TABLE tasks ALTER COLUMN mode SET DEFAULT 'draft'`,
    );

    this.addSql(
      `ALTER TABLE tasks DROP CONSTRAINT IF EXISTS tasks_status_check`,
    );
    this.addSql(
      `ALTER TABLE tasks ADD CONSTRAINT tasks_status_check CHECK (status IN ('todo', 'in_progress', 'on_hold', 'in_review', 'completed', 'cancelled'))`,
    );
    this.addSql(
      `ALTER TABLE tasks ALTER COLUMN status SET DEFAULT 'todo'`,
    );

    this.addSql(
      `ALTER TABLE tasks DROP CONSTRAINT IF EXISTS tasks_priority_check`,
    );
    this.addSql(
      `ALTER TABLE tasks ADD CONSTRAINT tasks_priority_check CHECK (priority IN ('low', 'medium', 'high', 'urgent'))`,
    );
    this.addSql(
      `ALTER TABLE tasks ALTER COLUMN priority SET DEFAULT 'medium'`,
    );

    // --- users: status (Active/Inactive/Suspended -> active/inactive/suspended) ---
    this.addSql(`UPDATE users SET status = 'active' WHERE status = 'Active'`);
    this.addSql(`UPDATE users SET status = 'inactive' WHERE status = 'Inactive'`);
    this.addSql(`UPDATE users SET status = 'suspended' WHERE status = 'Suspended'`);
    this.addSql(`ALTER TABLE users DROP CONSTRAINT IF EXISTS users_status_check`);
    this.addSql(
      `ALTER TABLE users ADD CONSTRAINT users_status_check CHECK (status IN ('active', 'inactive', 'suspended'))`,
    );
    this.addSql(`ALTER TABLE users ALTER COLUMN status SET DEFAULT 'active'`);

    // --- crop_plans: plan_type and status ---
    this.addSql(`UPDATE crop_plans SET plan_type = 'simulation' WHERE plan_type = 'Simulation'`);
    this.addSql(`UPDATE crop_plans SET plan_type = 'trial' WHERE plan_type = 'Trial'`);
    this.addSql(`UPDATE crop_plans SET plan_type = 'actual' WHERE plan_type = 'Actual'`);
    this.addSql(`UPDATE crop_plans SET status = 'planned' WHERE status = 'Planned'`);
    this.addSql(`UPDATE crop_plans SET status = 'in_progress' WHERE status = 'In Progress'`);
    this.addSql(`UPDATE crop_plans SET status = 'completed' WHERE status = 'Completed'`);
    this.addSql(`UPDATE crop_plans SET status = 'cancelled' WHERE status = 'Cancelled'`);
    this.addSql(`ALTER TABLE crop_plans DROP CONSTRAINT IF EXISTS crop_plans_plan_type_check`);
    this.addSql(
      `ALTER TABLE crop_plans ADD CONSTRAINT crop_plans_plan_type_check CHECK (plan_type IN ('simulation', 'trial', 'actual'))`,
    );
    this.addSql(`ALTER TABLE crop_plans ALTER COLUMN plan_type SET DEFAULT 'actual'`);
    this.addSql(`ALTER TABLE crop_plans DROP CONSTRAINT IF EXISTS crop_plans_status_check`);
    this.addSql(
      `ALTER TABLE crop_plans ADD CONSTRAINT crop_plans_status_check CHECK (status IN ('planned', 'in_progress', 'completed', 'cancelled'))`,
    );
    this.addSql(`ALTER TABLE crop_plans ALTER COLUMN status SET DEFAULT 'planned'`);
  }

  override async down(): Promise<void> {
    // Revert data to PascalCase
    this.addSql(
      `UPDATE tasks SET mode = 'Draft' WHERE mode = 'draft'`,
    );
    this.addSql(
      `UPDATE tasks SET mode = 'Published' WHERE mode = 'published'`,
    );
    this.addSql(
      `UPDATE tasks SET status = 'ToDo' WHERE status = 'todo'`,
    );
    this.addSql(
      `UPDATE tasks SET status = 'InProgress' WHERE status = 'in_progress'`,
    );
    this.addSql(
      `UPDATE tasks SET status = 'OnHold' WHERE status = 'on_hold'`,
    );
    this.addSql(
      `UPDATE tasks SET status = 'InReview' WHERE status = 'in_review'`,
    );
    this.addSql(
      `UPDATE tasks SET status = 'Completed' WHERE status = 'completed'`,
    );
    this.addSql(
      `UPDATE tasks SET status = 'Cancelled' WHERE status = 'cancelled'`,
    );
    this.addSql(
      `UPDATE tasks SET priority = 'Low' WHERE priority = 'low'`,
    );
    this.addSql(
      `UPDATE tasks SET priority = 'Medium' WHERE priority = 'medium'`,
    );
    this.addSql(
      `UPDATE tasks SET priority = 'High' WHERE priority = 'high'`,
    );
    this.addSql(
      `UPDATE tasks SET priority = 'Urgent' WHERE priority = 'urgent'`,
    );

    // Restore old constraints and defaults
    this.addSql(
      `ALTER TABLE tasks DROP CONSTRAINT IF EXISTS tasks_mode_check`,
    );
    this.addSql(
      `ALTER TABLE tasks ADD CONSTRAINT tasks_mode_check CHECK (mode IN ('Draft', 'Published'))`,
    );
    this.addSql(
      `ALTER TABLE tasks ALTER COLUMN mode SET DEFAULT 'Draft'`,
    );

    this.addSql(
      `ALTER TABLE tasks DROP CONSTRAINT IF EXISTS tasks_status_check`,
    );
    this.addSql(
      `ALTER TABLE tasks ADD CONSTRAINT tasks_status_check CHECK (status IN ('ToDo', 'InProgress', 'OnHold', 'InReview', 'Completed', 'Cancelled'))`,
    );
    this.addSql(
      `ALTER TABLE tasks ALTER COLUMN status SET DEFAULT 'ToDo'`,
    );

    this.addSql(
      `ALTER TABLE tasks DROP CONSTRAINT IF EXISTS tasks_priority_check`,
    );
    this.addSql(
      `ALTER TABLE tasks ADD CONSTRAINT tasks_priority_check CHECK (priority IN ('Low', 'Medium', 'High', 'Urgent'))`,
    );
    this.addSql(
      `ALTER TABLE tasks ALTER COLUMN priority SET DEFAULT 'Medium'`,
    );

    // Revert users
    this.addSql(`UPDATE users SET status = 'Active' WHERE status = 'active'`);
    this.addSql(`UPDATE users SET status = 'Inactive' WHERE status = 'inactive'`);
    this.addSql(`UPDATE users SET status = 'Suspended' WHERE status = 'suspended'`);
    this.addSql(`ALTER TABLE users DROP CONSTRAINT IF EXISTS users_status_check`);
    this.addSql(
      `ALTER TABLE users ADD CONSTRAINT users_status_check CHECK (status IN ('Active', 'Inactive', 'Suspended'))`,
    );
    this.addSql(`ALTER TABLE users ALTER COLUMN status SET DEFAULT 'Active'`);

    // Revert crop_plans
    this.addSql(`UPDATE crop_plans SET plan_type = 'Simulation' WHERE plan_type = 'simulation'`);
    this.addSql(`UPDATE crop_plans SET plan_type = 'Trial' WHERE plan_type = 'trial'`);
    this.addSql(`UPDATE crop_plans SET plan_type = 'Actual' WHERE plan_type = 'actual'`);
    this.addSql(`UPDATE crop_plans SET status = 'Planned' WHERE status = 'planned'`);
    this.addSql(`UPDATE crop_plans SET status = 'In Progress' WHERE status = 'in_progress'`);
    this.addSql(`UPDATE crop_plans SET status = 'Completed' WHERE status = 'completed'`);
    this.addSql(`UPDATE crop_plans SET status = 'Cancelled' WHERE status = 'cancelled'`);
    this.addSql(`ALTER TABLE crop_plans DROP CONSTRAINT IF EXISTS crop_plans_plan_type_check`);
    this.addSql(
      `ALTER TABLE crop_plans ADD CONSTRAINT crop_plans_plan_type_check CHECK (plan_type IN ('Simulation', 'Trial', 'Actual'))`,
    );
    this.addSql(`ALTER TABLE crop_plans ALTER COLUMN plan_type SET DEFAULT 'Actual'`);
    this.addSql(`ALTER TABLE crop_plans DROP CONSTRAINT IF EXISTS crop_plans_status_check`);
    this.addSql(
      `ALTER TABLE crop_plans ADD CONSTRAINT crop_plans_status_check CHECK (status IN ('Planned', 'In Progress', 'Completed', 'Cancelled'))`,
    );
    this.addSql(`ALTER TABLE crop_plans ALTER COLUMN status SET DEFAULT 'Planned'`);
  }
}
