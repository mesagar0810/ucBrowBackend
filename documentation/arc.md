# Terra Core - Technical Reference

## Tech Stack
- **NestJS** v11 - Framework
- **MikroORM** v6 - ORM (PostgreSQL)
- **JWT** - Authentication (access + refresh tokens)
- **Pino** - Logging with rotation
- **bcrypt** - Password hashing
- **class-validator** - DTO validation

## Project Structure

```
uc-core/
├── src/
│   ├── config/
│   │   ├── mikro-orm.config.ts    # ORM configuration
│   │   └── logger.config.ts       # Pino logger setup
│   ├── common/
│   │   ├── database/
│   │   │   ├── base.entity.ts     # Base entity (UUID, timestamps, soft delete)
│   │   │   ├── base.repository.ts # Generic CRUD operations
│   │   │   └── database.module.ts
│   │   ├── decorators/
│   │   │   └── current-user.decorator.ts
│   │   ├── filters/
│   │   │   └── http-exception.filter.ts
│   │   ├── interceptors/
│   │   │   ├── logging.interceptor.ts
│   │   │   └── transform.interceptor.ts
│   │   ├── logger/
│   │   │   ├── logger.module.ts
│   │   │   └── logger.service.ts
│   │   └── middleware/
│   │       └── mikro-orm-request-context.middleware.ts
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── decorators/
│   │   │   │   ├── current-user.decorator.ts
│   │   │   │   └── public.decorator.ts    # @Public() for unprotected routes
│   │   │   ├── dto/
│   │   │   │   ├── auth-response.dto.ts
│   │   │   │   ├── login.dto.ts
│   │   │   │   ├── refresh-token.dto.ts
│   │   │   │   └── register.dto.ts
│   │   │   ├── entities/
│   │   │   │   └── refresh-token.entity.ts
│   │   │   ├── guards/
│   │   │   │   ├── jwt-auth.guard.ts      # Global auth guard
│   │   │   │   └── local-auth.guard.ts
│   │   │   ├── repositories/
│   │   │   │   └── refresh-token.repository.ts
│   │   │   ├── strategies/
│   │   │   │   ├── jwt.strategy.ts
│   │   │   │   └── local.strategy.ts
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts
│   │   │   └── auth.module.ts
│   │   ├── user/
│   │   │   ├── dto/
│   │   │   ├── entities/
│   │   │   │   └── user.entity.ts
│   │   │   ├── repositories/
│   │   │   │   └── user.repository.ts
│   │   │   ├── user.controller.ts
│   │   │   ├── user.service.ts
│   │   │   └── user.module.ts
│   │   ├── role/
│   │   │   ├── dto/
│   │   │   ├── entities/
│   │   │   │   └── role.entity.ts
│   │   │   ├── repositories/
│   │   │   ├── role.controller.ts
│   │   │   ├── role.service.ts
│   │   │   └── role.module.ts
│   │   └── permission/
│   │       ├── dto/
│   │       ├── entities/
│   │       │   └── permission.entity.ts
│   │       ├── repositories/
│   │       ├── permission.controller.ts
│   │       ├── permission.service.ts
│   │       └── permission.module.ts
│   ├── database/
│   │   ├── migrations/
│   │   │   ├── Migration20251021070544.ts  # Users, Roles, Permissions
│   │   │   └── Migration20251022031409.ts  # Refresh Tokens
│   │   └── seeders/
│   │       ├── DatabaseSeeder.ts
│   │       └── UserSeeder.ts
│   ├── app.module.ts
│   └── main.ts
├── mikro-orm.config.ts              # MikroORM CLI config
├── .env                             # Environment variables
└── package.json
```

## Architecture Patterns

### Base Entity Pattern
All entities extend `BaseEntity`:
- `id` (UUID, auto-generated)
- `createdAt`, `updatedAt` (auto timestamps)
- `deletedAt` (soft delete support)

### Repository Pattern
- Custom repositories extend `BaseRepository<T>`
- Built-in methods: `findAllActive()`, `findOneActive()`, `softDelete()`, `restore()`
- Type-safe, entity-specific methods

### Global Authentication
- `JwtAuthGuard` applied globally via `APP_GUARD`
- All routes protected by default
- Use `@Public()` decorator to bypass auth
- `@CurrentUser()` decorator to inject authenticated user

