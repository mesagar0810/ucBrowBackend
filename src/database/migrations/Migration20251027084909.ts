import { Migration } from '@mikro-orm/migrations';

export class Migration20251027084909_increase_user_agent_length extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `alter table "refresh_tokens" alter column "user_agent" type varchar(500) using ("user_agent"::varchar(500));`,
    );
  }

  override async down(): Promise<void> {
    this.addSql(
      `alter table "refresh_tokens" alter column "user_agent" type varchar(100) using ("user_agent"::varchar(100));`,
    );
  }
}
