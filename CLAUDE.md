# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Important Rules

- **Documentation**: All generated documentation must go in `/docs`. Never modify `/documentation` (manual docs only).
- **Commit messages**: Never mention AI, Claude, or automated generation in commit messages. Write them as a human developer would.

## Build & Development Commands

```bash
# Install dependencies
yarn install

# Development with hot reload
yarn start:dev

# Production build
yarn build
yarn start:prod

# Linting and formatting
yarn lint          # ESLint with auto-fix
yarn format        # Prettier formatting
```

## Database Commands

```bash
# Migrations
yarn migration:create   # Generate migration from entity changes
yarn migration:up       # Run pending migrations
yarn migration:down     # Rollback last migration
yarn migration:pending  # Check pending migrations

# Schema (development only)
yarn schema:update      # Update schema directly

# Seeding
yarn seeder:run         # Run database seeders
```

## Testing

```bash
yarn test               # Run unit tests
yarn test:watch         # Watch mode
yarn test:cov           # Coverage report
yarn test:e2e           # End-to-end tests
yarn test user.service  # Run specific test file
```

## Architecture Overview

UC Core is a **modular monolithic NestJS application** for agricultural management. It uses:

- **MikroORM v6** with Unit of Work pattern (PostgreSQL 16 + PostGIS 3.4)
- **JWT authentication** with refresh tokens via Passport.js
- **Role-based access control (RBAC)** with fine-grained permissions (`resource:action` format)
- **Global audit logging** via AuditInterceptor (applied in app.module.ts)

### Layer Structure

Each module follows: `controllers/ → services/ → repositories/ → entities/`

- **Controllers**: HTTP handlers with guards, validation, Swagger decorators
- **Services**: Business logic, transaction management via `EntityManager.flush()`
- **Repositories**: Data access extending MikroORM's EntityRepository
- **Entities**: Extend `BaseEntity` (UUID, timestamps, soft delete via `deletedAt`)

### Key Modules

| Module | Purpose |
|--------|---------|
| `auth` | JWT authentication, local strategy, refresh tokens |
| `user` | User management with farm access control |
| `role`/`permission` | RBAC implementation |
| `farm`/`plot` | Geospatial entities with PostGIS boundaries |
| `crop`/`crop-plan`/`cultivation` | Agricultural planning |
| `task`/`task-category`/`activity` | Task management and tracking |
| `sensor` | IoT data: assets, data streams, observations |
| `upload` | AWS S3 file management |
| `audit` | Audit logging for all mutations |
| `forecast` | Weather integration with scheduled updates |

### File Naming Conventions

- Entities: `*.entity.ts`
- DTOs: `create-*.dto.ts`, `update-*.dto.ts`
- Services: `*.service.ts`
- Controllers: `*.controller.ts`
- Repositories: `*.repository.ts`

### Creating New Entities

All entities must extend `BaseEntity` from `src/common/database/base.entity.ts`:
```typescript
import { BaseEntity } from '@/common/database/base.entity';

@Entity({ tableName: 'table_name' })
export class MyEntity extends BaseEntity {
  // BaseEntity provides: id (UUID), createdAt, updatedAt, deletedAt
}
```

### MikroORM Patterns

Use `EntityManager.flush()` to persist changes (Unit of Work):
```typescript
const entity = this.repository.create(dto);
await this.em.flush(); // Commits all tracked changes
```

For relationships, use eager loading to avoid N+1:
```typescript
await this.repository.findAll({ populate: ['relation'] });
```

### Authorization

- `@Public()` decorator bypasses JWT guard
- `@Roles('admin')` for role-based checks
- `@RequirePermission('users:delete')` for permission-based checks
- Guards execute: JwtAuthGuard → RolesGuard → PermissionsGuard

### Geospatial Data

Farms and plots use PostGIS with SRID 4326 (WGS84). Boundaries are stored as GeoJSON Polygons, locations as Points.

## Configuration

- Environment: `.env` file (copy from `.env.example`)
- MikroORM config: `src/config/mikro-orm.config.ts`
- Swagger docs available at `/api/docs` when running
