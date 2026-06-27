import { Migration } from '@mikro-orm/migrations';

export class Migration20251028094309 extends Migration {
  override async up(): Promise<void> {
    // Enable PostGIS extension if not already enabled
    this.addSql(`CREATE EXTENSION IF NOT EXISTS postgis;`);

    // Convert farms.boundary from jsonb to geometry
    // Step 1: Add a temporary geometry column
    this.addSql(
      `ALTER TABLE "farms" ADD COLUMN "boundary_temp" geometry(Geometry, 4326);`,
    );

    // Step 2: Convert existing jsonb GeoJSON data to PostGIS geometry
    // Handle Feature, FeatureCollection, and direct geometry objects
    this.addSql(`
      UPDATE "farms" 
      SET "boundary_temp" = 
        CASE 
          -- Handle Feature type - extract geometry
          WHEN "boundary"->>'type' = 'Feature' 
            THEN ST_GeomFromGeoJSON("boundary"->'geometry')
          -- Handle FeatureCollection - extract first feature's geometry
          WHEN "boundary"->>'type' = 'FeatureCollection' 
            THEN ST_GeomFromGeoJSON("boundary"->'features'->0->'geometry')
          -- Handle direct Polygon or MultiPolygon
          WHEN "boundary"->>'type' IN ('Polygon', 'MultiPolygon')
            THEN ST_GeomFromGeoJSON("boundary"::text)
          ELSE NULL
        END
      WHERE "boundary" IS NOT NULL;
    `);

    // Step 3: Drop the old jsonb column
    this.addSql(`ALTER TABLE "farms" DROP COLUMN "boundary";`);

    // Step 4: Rename the temp column to boundary
    this.addSql(
      `ALTER TABLE "farms" RENAME COLUMN "boundary_temp" TO "boundary";`,
    );

    // Convert plots.boundary from jsonb to geometry
    // Step 1: Add a temporary geometry column
    this.addSql(
      `ALTER TABLE "plots" ADD COLUMN "boundary_temp" geometry(Geometry, 4326);`,
    );

    // Step 2: Convert existing jsonb GeoJSON data to PostGIS geometry
    this.addSql(`
      UPDATE "plots" 
      SET "boundary_temp" = 
        CASE 
          -- Handle Feature type - extract geometry
          WHEN "boundary"->>'type' = 'Feature' 
            THEN ST_GeomFromGeoJSON("boundary"->'geometry')
          -- Handle FeatureCollection - extract first feature's geometry
          WHEN "boundary"->>'type' = 'FeatureCollection' 
            THEN ST_GeomFromGeoJSON("boundary"->'features'->0->'geometry')
          -- Handle direct Polygon or MultiPolygon
          WHEN "boundary"->>'type' IN ('Polygon', 'MultiPolygon')
            THEN ST_GeomFromGeoJSON("boundary"::text)
          ELSE NULL
        END
      WHERE "boundary" IS NOT NULL;
    `);

    // Step 3: Drop the old jsonb column
    this.addSql(`ALTER TABLE "plots" DROP COLUMN "boundary";`);

    // Step 4: Rename the temp column to boundary
    this.addSql(
      `ALTER TABLE "plots" RENAME COLUMN "boundary_temp" TO "boundary";`,
    );

    // Create spatial indexes for better query performance
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "farms_boundary_idx" ON "farms" USING GIST ("boundary");`,
    );
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "plots_boundary_idx" ON "plots" USING GIST ("boundary");`,
    );
  }

  override async down(): Promise<void> {
    // Drop spatial indexes
    this.addSql(`DROP INDEX IF EXISTS "farms_boundary_idx";`);
    this.addSql(`DROP INDEX IF EXISTS "plots_boundary_idx";`);

    // Convert farms.boundary from geometry back to jsonb
    // Step 1: Add temporary jsonb column
    this.addSql(`ALTER TABLE "farms" ADD COLUMN "boundary_temp" jsonb;`);

    // Step 2: Convert PostGIS geometry back to GeoJSON
    this.addSql(`
      UPDATE "farms" 
      SET "boundary_temp" = ST_AsGeoJSON("boundary")::jsonb
      WHERE "boundary" IS NOT NULL;
    `);

    // Step 3: Drop the geometry column
    this.addSql(`ALTER TABLE "farms" DROP COLUMN "boundary";`);

    // Step 4: Rename temp column to boundary
    this.addSql(
      `ALTER TABLE "farms" RENAME COLUMN "boundary_temp" TO "boundary";`,
    );

    // Convert plots.boundary from geometry back to jsonb
    // Step 1: Add temporary jsonb column
    this.addSql(`ALTER TABLE "plots" ADD COLUMN "boundary_temp" jsonb;`);

    // Step 2: Convert PostGIS geometry back to GeoJSON
    this.addSql(`
      UPDATE "plots" 
      SET "boundary_temp" = ST_AsGeoJSON("boundary")::jsonb
      WHERE "boundary" IS NOT NULL;
    `);

    // Step 3: Drop the geometry column
    this.addSql(`ALTER TABLE "plots" DROP COLUMN "boundary";`);

    // Step 4: Rename temp column to boundary
    this.addSql(
      `ALTER TABLE "plots" RENAME COLUMN "boundary_temp" TO "boundary";`,
    );
  }
}
