import { Migration } from '@mikro-orm/migrations';

export class Migration20260406000000_PopVersioning extends Migration {
  override async up(): Promise<void> {
    // ----------------------------------------------------------------
    // 1. Drop granular pop sub-tables (leaf tables first)
    // ----------------------------------------------------------------
    this.addSql(`
      ALTER TABLE "pop_task_equipment"
        DROP CONSTRAINT IF EXISTS "pop_task_equipment_task_id_foreign",
        DROP CONSTRAINT IF EXISTS "pop_task_equipment_equipment_id_foreign"
    `);
    this.addSql(`
      ALTER TABLE "pop_task_inputs"
        DROP CONSTRAINT IF EXISTS "pop_task_inputs_task_id_foreign",
        DROP CONSTRAINT IF EXISTS "pop_task_inputs_input_id_foreign"
    `);
    this.addSql(`
      ALTER TABLE "pop_task_swis"
        DROP CONSTRAINT IF EXISTS "pop_task_swis_task_id_foreign"
    `);
    this.addSql(`
      ALTER TABLE "pop_tasks"
        DROP CONSTRAINT IF EXISTS "pop_tasks_stage_id_foreign",
        DROP CONSTRAINT IF EXISTS "pop_tasks_pop_id_foreign"
    `);
    this.addSql(`
      ALTER TABLE "pop_stages"
        DROP CONSTRAINT IF EXISTS "pop_stages_pop_id_foreign"
    `);

    this.addSql(`DROP TABLE IF EXISTS "pop_task_equipment"`);
    this.addSql(`DROP TABLE IF EXISTS "pop_task_inputs"`);
    this.addSql(`DROP TABLE IF EXISTS "pop_task_swis"`);
    this.addSql(`DROP TABLE IF EXISTS "pop_tasks"`);
    this.addSql(`DROP TABLE IF EXISTS "pop_stages"`);

    // ----------------------------------------------------------------
    // 2. Strip mutable content columns from pop (identity-only now)
    // ----------------------------------------------------------------
    this.addSql(`
      ALTER TABLE "pop"
        DROP COLUMN IF EXISTS "version",
        DROP COLUMN IF EXISTS "is_current_version",
        DROP COLUMN IF EXISTS "total_duration_days",
        DROP COLUMN IF EXISTS "description",
        DROP COLUMN IF EXISTS "author",
        DROP COLUMN IF EXISTS "reviewer",
        DROP COLUMN IF EXISTS "reviewed_at",
        DROP COLUMN IF EXISTS "status"
    `);

    // ----------------------------------------------------------------
    // 3. Create pop_versions table
    // ----------------------------------------------------------------
    this.addSql(`
      CREATE TABLE "pop_versions" (
        "id"          uuid          NOT NULL DEFAULT gen_random_uuid(),
        "created_at"  timestamptz   NOT NULL DEFAULT now(),
        "updated_at"  timestamptz   NOT NULL DEFAULT now(),
        "deleted_at"  timestamptz   NULL,
        "pop_id"      uuid          NOT NULL,
        "version"     varchar(20)   NOT NULL,
        "data"        jsonb         NOT NULL,
        "is_current"  boolean       NOT NULL DEFAULT false,
        "status"      text          NOT NULL DEFAULT 'DRAFT'
                        CHECK ("status" IN ('DRAFT','REVIEW','PUBLISHED','ARCHIVED')),
        "author"      varchar(255)  NULL,
        "reviewer"    varchar(255)  NULL,
        "reviewed_at" timestamptz   NULL,
        CONSTRAINT "pop_versions_pkey" PRIMARY KEY ("id")
      )
    `);

    this.addSql(`
      CREATE INDEX "pop_versions_pop_id_index" ON "pop_versions" ("pop_id")
    `);

    this.addSql(`
      ALTER TABLE "pop_versions"
        ADD CONSTRAINT "pop_versions_pop_id_foreign"
        FOREIGN KEY ("pop_id") REFERENCES "pop" ("id")
        ON UPDATE CASCADE ON DELETE CASCADE
    `);
  }

  override async down(): Promise<void> {
    // ----------------------------------------------------------------
    // 1. Drop pop_versions
    // ----------------------------------------------------------------
    this.addSql(`
      ALTER TABLE "pop_versions"
        DROP CONSTRAINT IF EXISTS "pop_versions_pop_id_foreign"
    `);
    this.addSql(`DROP TABLE IF EXISTS "pop_versions"`);

    // ----------------------------------------------------------------
    // 2. Restore columns on pop
    // ----------------------------------------------------------------
    this.addSql(`
      ALTER TABLE "pop"
        ADD COLUMN "version"             varchar(20)   NOT NULL DEFAULT '1.0',
        ADD COLUMN "is_current_version"  boolean       NOT NULL DEFAULT true,
        ADD COLUMN "total_duration_days" int           NULL,
        ADD COLUMN "description"         text          NULL,
        ADD COLUMN "author"              varchar(255)  NULL,
        ADD COLUMN "reviewer"            varchar(255)  NULL,
        ADD COLUMN "reviewed_at"         timestamptz   NULL,
        ADD COLUMN "status"              text          NOT NULL DEFAULT 'DRAFT'
    `);

    // ----------------------------------------------------------------
    // 3. Recreate pop_stages
    // ----------------------------------------------------------------
    this.addSql(`
      CREATE TABLE "pop_stages" (
        "id"             uuid          NOT NULL DEFAULT gen_random_uuid(),
        "created_at"     timestamptz   NOT NULL DEFAULT now(),
        "updated_at"     timestamptz   NOT NULL DEFAULT now(),
        "deleted_at"     timestamptz   NULL,
        "pop_id"         uuid          NOT NULL,
        "stage_name"     varchar(255)  NOT NULL,
        "stage_order"    int           NOT NULL,
        "start_day"      int           NULL,
        "end_day"        int           NULL,
        "description"    text          NULL,
        "key_objectives" text          NULL,
        CONSTRAINT "pop_stages_pkey" PRIMARY KEY ("id")
      )
    `);
    this.addSql(`
      ALTER TABLE "pop_stages"
        ADD CONSTRAINT "pop_stages_pop_id_foreign"
        FOREIGN KEY ("pop_id") REFERENCES "pop" ("id")
        ON UPDATE CASCADE ON DELETE CASCADE
    `);

    // ----------------------------------------------------------------
    // 4. Recreate pop_tasks
    // ----------------------------------------------------------------
    this.addSql(`
      CREATE TABLE "pop_tasks" (
        "id"              uuid          NOT NULL DEFAULT gen_random_uuid(),
        "created_at"      timestamptz   NOT NULL DEFAULT now(),
        "updated_at"      timestamptz   NOT NULL DEFAULT now(),
        "deleted_at"      timestamptz   NULL,
        "pop_id"          uuid          NOT NULL,
        "stage_id"        uuid          NOT NULL,
        "task_name"       varchar(255)  NOT NULL,
        "task_order"      int           NOT NULL,
        "start_day"       int           NULL,
        "end_day"         int           NULL,
        "description"     text          NULL,
        CONSTRAINT "pop_tasks_pkey" PRIMARY KEY ("id")
      )
    `);
    this.addSql(`
      ALTER TABLE "pop_tasks"
        ADD CONSTRAINT "pop_tasks_pop_id_foreign"
          FOREIGN KEY ("pop_id") REFERENCES "pop" ("id") ON UPDATE CASCADE ON DELETE CASCADE,
        ADD CONSTRAINT "pop_tasks_stage_id_foreign"
          FOREIGN KEY ("stage_id") REFERENCES "pop_stages" ("id") ON UPDATE CASCADE ON DELETE CASCADE
    `);

    // ----------------------------------------------------------------
    // 5. Recreate pop_task_swis / pop_task_inputs / pop_task_equipment
    // ----------------------------------------------------------------
    this.addSql(`
      CREATE TABLE "pop_task_swis" (
        "id"         uuid  NOT NULL DEFAULT gen_random_uuid(),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz NULL,
        "task_id"    uuid  NOT NULL,
        "swi_id"     uuid  NOT NULL,
        CONSTRAINT "pop_task_swis_pkey" PRIMARY KEY ("id")
      )
    `);
    this.addSql(`
      ALTER TABLE "pop_task_swis"
        ADD CONSTRAINT "pop_task_swis_task_id_foreign"
        FOREIGN KEY ("task_id") REFERENCES "pop_tasks" ("id") ON UPDATE CASCADE ON DELETE CASCADE
    `);

    this.addSql(`
      CREATE TABLE "pop_task_inputs" (
        "id"          uuid          NOT NULL DEFAULT gen_random_uuid(),
        "created_at"  timestamptz   NOT NULL DEFAULT now(),
        "updated_at"  timestamptz   NOT NULL DEFAULT now(),
        "deleted_at"  timestamptz   NULL,
        "task_id"     uuid          NOT NULL,
        "input_id"    uuid          NOT NULL,
        "quantity"    numeric(10,2) NULL,
        "unit"        varchar(50)   NULL,
        CONSTRAINT "pop_task_inputs_pkey" PRIMARY KEY ("id")
      )
    `);
    this.addSql(`
      ALTER TABLE "pop_task_inputs"
        ADD CONSTRAINT "pop_task_inputs_task_id_foreign"
          FOREIGN KEY ("task_id") REFERENCES "pop_tasks" ("id") ON UPDATE CASCADE ON DELETE CASCADE,
        ADD CONSTRAINT "pop_task_inputs_input_id_foreign"
          FOREIGN KEY ("input_id") REFERENCES "inputs" ("id") ON UPDATE CASCADE
    `);

    this.addSql(`
      CREATE TABLE "pop_task_equipment" (
        "id"           uuid  NOT NULL DEFAULT gen_random_uuid(),
        "created_at"   timestamptz NOT NULL DEFAULT now(),
        "updated_at"   timestamptz NOT NULL DEFAULT now(),
        "deleted_at"   timestamptz NULL,
        "task_id"      uuid  NOT NULL,
        "equipment_id" uuid  NOT NULL,
        CONSTRAINT "pop_task_equipment_pkey" PRIMARY KEY ("id")
      )
    `);
    this.addSql(`
      ALTER TABLE "pop_task_equipment"
        ADD CONSTRAINT "pop_task_equipment_task_id_foreign"
          FOREIGN KEY ("task_id") REFERENCES "pop_tasks" ("id") ON UPDATE CASCADE ON DELETE CASCADE,
        ADD CONSTRAINT "pop_task_equipment_equipment_id_foreign"
          FOREIGN KEY ("equipment_id") REFERENCES "equipment" ("id") ON UPDATE CASCADE
    `);
  }
}
