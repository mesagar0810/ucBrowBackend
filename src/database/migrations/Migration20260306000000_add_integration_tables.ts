import { Migration } from '@mikro-orm/migrations';

export class Migration20260306000000_add_integration_tables extends Migration {

    override async up(): Promise<void> {
        // integrations table — use IF NOT EXISTS since schema:update may have created it
        this.addSql(`create table if not exists "integrations" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "name" varchar(100) not null, "slug" varchar(50) not null, "protocol" varchar(255) not null default 'http', "auth_type" varchar(255) not null default 'bearer', "base_url" varchar(255) null, "config" jsonb null, "is_active" boolean not null default true, "last_synced_at" timestamptz null, constraint "integrations_pkey" primary key ("id"));`);
        this.addSql(`do $$ begin if not exists (select 1 from pg_constraint where conname = 'integrations_slug_unique') then alter table "integrations" add constraint "integrations_slug_unique" unique ("slug"); end if; end $$;`);

        // integration_runs table
        this.addSql(`create table if not exists "integration_runs" ("id" uuid not null default gen_random_uuid(), "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "integration_id" uuid not null, "entity_ref" varchar(100) null, "fetch_from" timestamptz not null, "fetch_to" timestamptz not null, "status" varchar(20) not null default 'running', "records_fetched" integer not null default 0, "records_saved" integer not null default 0, "error" text null, "finished_at" timestamptz null, constraint "integration_runs_pkey" primary key ("id"));`);
        this.addSql(`create index if not exists "integration_runs_integration_id_index" on "integration_runs" ("integration_id");`);

        this.addSql(`do $$ begin if not exists (select 1 from pg_constraint where conname = 'integration_runs_integration_id_foreign') then alter table "integration_runs" add constraint "integration_runs_integration_id_foreign" foreign key ("integration_id") references "integrations" ("id") on update cascade; end if; end $$;`);
    }

    override async down(): Promise<void> {
        this.addSql(`alter table "integration_runs" drop constraint if exists "integration_runs_integration_id_foreign";`);
        this.addSql(`drop table if exists "integration_runs" cascade;`);
        this.addSql(`drop table if exists "integrations" cascade;`);
    }

}
