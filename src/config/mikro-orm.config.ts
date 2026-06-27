import { MikroOrmModuleOptions } from '@mikro-orm/nestjs';
import { defineConfig } from '@mikro-orm/postgresql';
import { join } from 'path';

const isProduction = process.env.NODE_ENV === 'production';

export const mikroOrmConfig: MikroOrmModuleOptions = defineConfig({
  entities: ['./dist/**/*.entity.js'],
  entitiesTs: ['./src/**/*.entity.ts'],
  dbName: process.env.DB_NAME || 'terra_core',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',

  // SSL configuration based on environment
  driverOptions: {
    connection: {
      ssl: isProduction
        ? {
            rejectUnauthorized:
              process.env.DB_SSL_REJECT_UNAUTHORIZED === 'true',
          }
        : false,
    },
  },

  migrations: {
    path: join(__dirname, '../database/migrations'),
    pathTs: join(__dirname, '../database/migrations'),
    glob: '!(*.d).{js,ts}',
    transactional: true,
    disableForeignKeys: false,
    allOrNothing: true,
    dropTables: false,
    safe: true,
    snapshot: true,
    emit: 'ts',
    fileName: (timestamp: string) => `Migration${timestamp}`,
  },
  seeder: {
    path: join(__dirname, '../database/seeders'),
    pathTs: join(__dirname, '../database/seeders'),
    defaultSeeder: 'DatabaseSeeder',
    glob: '!(*.d).{js,ts}',
    emit: 'ts',
  },
  schemaGenerator: {
    disableForeignKeys: false,
    createForeignKeyConstraints: true,
  },
  pool: {
    min: 2,
    max: 20,
    acquireTimeoutMillis: 10000,
  },
  debug: process.env.NODE_ENV === 'development',
  allowGlobalContext: true,
  forceEntityConstructor: true,
  validateRequired: true,
  strict: true,
  discovery: {
    warnWhenNoEntities: false,
  },
});

export default mikroOrmConfig;
