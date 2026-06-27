import { Migration } from '@mikro-orm/migrations';

export class Migration20260422120000_UsersEmailOptional extends Migration {
  override async up(): Promise<void> {
    this.addSql(`alter table "users" alter column "email" drop not null;`);
    this.addSql(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1
          FROM pg_constraint
          WHERE conname = 'users_email_unique'
        ) THEN
          ALTER TABLE "users" ADD CONSTRAINT "users_email_unique" UNIQUE ("email");
        END IF;
      END
      $$;
    `);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "users" alter column "email" set not null;`);
    this.addSql(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1
          FROM pg_constraint
          WHERE conname = 'users_email_unique'
        ) THEN
          ALTER TABLE "users" ADD CONSTRAINT "users_email_unique" UNIQUE ("email");
        END IF;
      END
      $$;
    `);
  }
}
