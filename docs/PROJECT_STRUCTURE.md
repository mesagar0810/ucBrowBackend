# Project Structure & Architecture

This document provides a comprehensive overview of the UC Core architecture, technology stack, and project organization.

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Technology Stack](#technology-stack)
- [Project Directory Structure](#project-directory-structure)
- [Module Architecture](#module-architecture)
- [Database Architecture](#database-architecture)
- [Authentication & Authorization](#authentication--authorization)
- [File Organization Patterns](#file-organization-patterns)
- [Design Patterns](#design-patterns)

## Architecture Overview

UC Core follows a **modular monolithic architecture** using NestJS framework principles:

- **Layered Architecture**: Clear separation between controllers, services, repositories, and entities
- **Domain-Driven Design**: Organized by business domains (farm, task, sensor, etc.)
- **SOLID Principles**: Dependency injection, single responsibility, interface segregation
- **Clean Architecture**: Business logic isolated from frameworks and infrastructure

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        API Layer                             │
│  Controllers (HTTP/REST) + Guards + Interceptors + Filters   │
└─────────────────────────────────────────────────────────────┘
                            │
┌─────────────────────────────────────────────────────────────┐
│                     Application Layer                        │
│           Services (Business Logic + Orchestration)          │
└─────────────────────────────────────────────────────────────┘
                            │
┌─────────────────────────────────────────────────────────────┐
│                      Data Access Layer                       │
│        Repositories (MikroORM) + Custom Query Methods        │
└─────────────────────────────────────────────────────────────┘
                            │
┌─────────────────────────────────────────────────────────────┐
│                     Infrastructure Layer                     │
│    PostgreSQL + PostGIS + Redis + AWS S3 + External APIs    │
└─────────────────────────────────────────────────────────────┘
```

### Cross-Cutting Concerns

- **Logging**: Pino logger with request tracking and performance monitoring
- **Audit**: Global audit interceptor capturing all mutations
- **Validation**: Class-validator DTOs with automatic validation
- **Error Handling**: Global exception filter with standardized responses
- **Authentication**: JWT strategy with passport guards
- **Authorization**: Role and permission guards

## Technology Stack

### Core Framework

| Technology | Version | Purpose |
|------------|---------|---------|
| **NestJS** | v11.0.1 | Progressive Node.js framework with dependency injection |
| **TypeScript** | v5.7.3 | Type-safe JavaScript superset |
| **Node.js** | v20+ | JavaScript runtime |
| **Express** | v4.21.2 | HTTP server (NestJS platform) |

### Database & ORM

| Technology | Version | Purpose |
|------------|---------|---------|
| **PostgreSQL** | v16 | Primary relational database |
| **PostGIS** | v3.4 | Geospatial extension for PostgreSQL |
| **MikroORM** | v6.5.8 | TypeScript ORM with Unit of Work pattern |
| **MikroORM Migrations** | v6.5.8 | Database version control |

### Authentication & Security

| Technology | Version | Purpose |
|------------|---------|---------|
| **@nestjs/jwt** | v11.0.1 | JWT token generation and validation |
| **Passport** | v0.7.0 | Authentication middleware |
| **passport-jwt** | v4.0.1 | JWT authentication strategy |
| **passport-local** | v1.0.0 | Local authentication strategy |
| **bcrypt** | v6.0.0 | Password hashing |

### Logging & Monitoring

| Technology | Version | Purpose |
|------------|---------|---------|
| **Pino** | v10.1.0 | High-performance structured logger |
| **nestjs-pino** | v4.4.1 | NestJS Pino integration |
| **pino-http** | v11.0.0 | HTTP request logging |
| **pino-roll** | v4.0.0 | Log rotation |

### API Documentation

| Technology | Version | Purpose |
|------------|---------|---------|
| **@nestjs/swagger** | v11.2.1 | OpenAPI/Swagger documentation |
| **swagger-ui-express** | (included) | Interactive API explorer |

### File Storage

| Technology | Version | Purpose |
|------------|---------|---------|
| **@aws-sdk/client-s3** | v3.914.0 | AWS S3 file uploads |
| **@aws-sdk/s3-request-presigner** | v3.914.0 | Presigned URL generation |
| **multer** | v2.0.2 | Multipart file upload handling |

### Validation & Transformation

| Technology | Version | Purpose |
|------------|---------|---------|
| **class-validator** | v0.14.2 | DTO validation decorators |
| **class-transformer** | v0.5.1 | Object transformation |

### Utilities

| Technology | Version | Purpose |
|------------|---------|---------|
| **@nestjs/config** | v4.0.2 | Configuration management |
| **@nestjs/schedule** | v6.0.1 | Cron jobs and scheduled tasks |
| **axios** | v1.13.2 | HTTP client for external APIs |
| **compression** | v1.8.1 | Response compression |
| **uuid** | v13.0.0 | UUID generation |
| **dotenv** | v17.2.3 | Environment variable loading |

### Development Tools

| Technology | Version | Purpose |
|------------|---------|---------|
| **Jest** | v30.0.0 | Testing framework |
| **ESLint** | v9.18.0 | Code linting |
| **Prettier** | v3.4.2 | Code formatting |
| **ts-node** | v10.9.2 | TypeScript execution |

### DevOps

| Technology | Version | Purpose |
|------------|---------|---------|
| **Docker** | Latest | Containerization |
| **Docker Compose** | Latest | Multi-container orchestration |
| **GitHub Actions** | N/A | CI/CD pipeline |

## Project Directory Structure

```
uc-core/
│
├── .github/
│   └── workflows/
│       └── deploy.yml              # CI/CD pipeline configuration
│
├── documentation/
│   ├── arc.md                      # Architecture documentation
│   ├── database_schema.md          # Database schema reference
│   ├── devops.md                   # DevOps documentation
│   └── UC-Core-API-Collection.postman_collection.json
│
├── docs/                           # New comprehensive documentation
│   ├── PROJECT_STRUCTURE.md        # This file
│   ├── DEVELOPMENT.md              # Development guidelines
│   ├── API.md                      # API reference
│   ├── USAGE.md                    # Usage guide
│   └── CI_CD.md                    # CI/CD documentation
│
├── src/
│   │
│   ├── common/                     # Shared application utilities
│   │   ├── constants/              # Application constants
│   │   │   └── error-codes.constant.ts
│   │   │
│   │   ├── database/
│   │   │   ├── base.entity.ts      # Base entity with UUID, timestamps, soft delete
│   │   │   ├── base.repository.ts  # Base repository with common methods
│   │   │   └── types/
│   │   │       └── geometry.type.ts # PostGIS geometry types
│   │   │
│   │   ├── decorators/             # Custom decorators
│   │   │   ├── current-user.decorator.ts    # Extract current user from request
│   │   │   ├── permissions.decorator.ts     # Permission-based authorization
│   │   │   └── roles.decorator.ts           # Role-based authorization
│   │   │
│   │   ├── exceptions/             # Custom exception classes
│   │   │   └── api.exception.ts
│   │   │
│   │   ├── filters/                # Global exception filters
│   │   │   ├── all-exceptions.filter.ts
│   │   │   └── http-exception.filter.ts
│   │   │
│   │   ├── guards/                 # Authorization guards
│   │   │   ├── permissions.guard.ts
│   │   │   └── roles.guard.ts
│   │   │
│   │   ├── interceptors/           # Global interceptors
│   │   │   ├── logging.interceptor.ts       # Request logging
│   │   │   └── transform.interceptor.ts     # Response transformation
│   │   │
│   │   ├── interfaces/             # Shared TypeScript interfaces
│   │   │   └── api-response.interface.ts
│   │   │
│   │   ├── logger/                 # Logger configuration
│   │   │   ├── logger.module.ts
│   │   │   └── logger.service.ts
│   │   │
│   │   ├── pipes/                  # Custom pipes
│   │   │   └── optional-uuid.pipe.ts
│   │   │
│   │   ├── data/                   # Static data mappings
│   │   │   └── farm-mapping.ts
│   │   │
│   │   └── middleware/             # Custom middleware
│   │       └── mikro-orm-request-context.middleware.ts
│   │
│   ├── config/                     # Configuration files
│   │   ├── mikro-orm.config.ts     # MikroORM configuration
│   │   ├── gis.config.ts           # PostGIS configuration
│   │   ├── logger.config.ts        # Pino logger configuration
│   │   ├── queue.config.ts         # BullMQ queue configuration
│   │   └── redis.config.ts         # Redis connection configuration
│   │
│   ├── database/
│   │   ├── migrations/             # Database migrations (auto-generated)
│   │   │   └── Migration*.ts
│   │   └── seeders/                # Database seeders
│   │       └── DatabaseSeeder.ts
│   │
│   ├── modules/                    # Feature modules (19 modules)
│   │   │
│   │   ├── activity/               # Activity tracking and logging
│   │   │   ├── entities/
│   │   │   │   └── activity.entity.ts
│   │   │   ├── repositories/
│   │   │   │   └── activity.repository.ts
│   │   │   ├── activity.controller.ts
│   │   │   ├── activity.service.ts
│   │   │   ├── dto/
│   │   │   │   ├── create-activity.dto.ts
│   │   │   │   └── update-activity.dto.ts
│   │   │   └── activity.module.ts
│   │   │
│   │   ├── app-config/             # Public app configuration
│   │   │   ├── app-config.controller.ts
│   │   │   ├── app-config.module.ts
│   │   │   └── app-config.service.ts
│   │   │
│   │   ├── audit/                  # Audit logging module
│   │   │   ├── entities/
│   │   │   │   └── audit-log.entity.ts
│   │   │   ├── repositories/
│   │   │   │   └── audit-log.repository.ts
│   │   │   ├── services/
│   │   │   │   └── audit.service.ts
│   │   │   ├── interceptors/
│   │   │   │   └── audit.interceptor.ts
│   │   │   ├── filters/
│   │   │   │   └── audit-exception.filter.ts
│   │   │   ├── utils/
│   │   │   │   └── audit.utils.ts
│   │   │   └── audit.module.ts
│   │   │
│   │   ├── auth/                   # Authentication & authorization
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts
│   │   │   ├── auth.module.ts
│   │   │   ├── strategies/
│   │   │   │   ├── jwt.strategy.ts
│   │   │   │   └── local.strategy.ts
│   │   │   ├── guards/
│   │   │   │   ├── jwt-auth.guard.ts
│   │   │   │   └── local-auth.guard.ts
│   │   │   ├── decorators/
│   │   │   │   └── public.decorator.ts   # @Public() decorator to bypass auth
│   │   │   ├── entities/
│   │   │   │   └── refresh-token.entity.ts
│   │   │   ├── repositories/
│   │   │   │   └── refresh-token.repository.ts
│   │   │   └── dto/
│   │   │       ├── login.dto.ts
│   │   │       ├── refresh-token.dto.ts
│   │   │       └── reset-password.dto.ts
│   │   │
│   │   ├── changelog/              # Background changelog processing (BullMQ)
│   │   │   ├── entities/
│   │   │   │   └── changelog.entity.ts
│   │   │   ├── repositories/
│   │   │   │   └── changelog.repository.ts
│   │   │   ├── services/
│   │   │   │   └── changelog.service.ts
│   │   │   ├── queue/
│   │   │   │   ├── changelog.consumer.ts
│   │   │   │   ├── changelog.processor.ts
│   │   │   │   └── changelog.producer.ts
│   │   │   ├── utils/
│   │   │   │   └── diff.util.ts
│   │   │   └── changelog.module.ts
│   │   │
│   │   ├── crop/                   # Crop and variety master data
│   │   │   ├── entities/
│   │   │   │   ├── crop.entity.ts
│   │   │   │   └── variety.entity.ts
│   │   │   ├── crop.controller.ts
│   │   │   ├── variety.controller.ts
│   │   │   ├── crop.service.ts
│   │   │   ├── variety.service.ts
│   │   │   └── crop.module.ts
│   │   │
│   │   ├── crop-plan/              # Crop planning
│   │   │   ├── entities/
│   │   │   │   └── crop-plan.entity.ts
│   │   │   ├── crop-plan.controller.ts
│   │   │   ├── crop-plan.service.ts
│   │   │   └── crop-plan.module.ts
│   │   │
│   │   ├── cultivation/            # Cultivation tracking
│   │   │   ├── entities/
│   │   │   │   └── cultivation.entity.ts
│   │   │   ├── repositories/
│   │   │   │   └── cultivation.repository.ts
│   │   │   ├── cultivation.controller.ts
│   │   │   ├── cultivation.service.ts
│   │   │   ├── dto/
│   │   │   │   ├── create-cultivation.dto.ts
│   │   │   │   └── update-cultivation.dto.ts
│   │   │   └── cultivation.module.ts
│   │   │
│   │   ├── farm/                   # Farm management (geospatial)
│   │   ├── forecast/               # Weather forecast integration
│   │   │   ├── services/
│   │   │   │   └── forecast-setup.service.ts
│   │   │   └── forecast.module.ts
│   │   │
│   │   ├── permission/             # Permission management (RBAC)
│   │   ├── plot/                   # Plot management (geospatial)
│   │   ├── role/                   # Role management (RBAC)
│   │   │
│   │   ├── sensor/                 # Sensor & IoT data management
│   │   │   ├── controllers/        # 6 controllers
│   │   │   │   ├── asset.controller.ts
│   │   │   │   ├── asset-type.controller.ts
│   │   │   │   ├── asset-assignment.controller.ts
│   │   │   │   ├── data-stream.controller.ts
│   │   │   │   ├── observation.controller.ts  # Includes MQTT ingest endpoint
│   │   │   │   └── forecast.controller.ts
│   │   │   ├── entities/
│   │   │   │   ├── asset.entity.ts
│   │   │   │   ├── asset-type.entity.ts
│   │   │   │   ├── asset-assignment.entity.ts
│   │   │   │   ├── data-stream.entity.ts
│   │   │   │   ├── observation.entity.ts
│   │   │   │   ├── forecast-run.entity.ts
│   │   │   │   └── forecast-value.entity.ts
│   │   │   ├── services/
│   │   │   ├── repositories/
│   │   │   ├── guards/
│   │   │   │   └── mqtt-basic-auth.guard.ts
│   │   │   ├── dto/
│   │   │   ├── utils/
│   │   │   └── sensor.module.ts
│   │   │
│   │   ├── task/                   # Task management
│   │   ├── task-category/          # Task categorization
│   │   ├── upload/                 # File upload (S3)
│   │   │
│   │   └── user/                   # User management
│   │       ├── entities/
│   │       │   ├── user.entity.ts
│   │       │   └── user-farm-access.entity.ts
│   │       ├── repositories/
│   │       │   ├── user.repository.ts
│   │       │   └── user-farm-access.repository.ts
│   │       ├── dto/
│   │       │   ├── create-user.dto.ts
│   │       │   ├── update-user.dto.ts
│   │       │   ├── assign-roles.dto.ts
│   │       │   └── assign-farm-access.dto.ts
│   │       ├── user.controller.ts
│   │       ├── user.service.ts
│   │       └── user.module.ts
│   │
│   ├── app.controller.ts           # Root controller (health check)
│   ├── app.service.ts              # Root service
│   ├── app.module.ts               # Root module (imports all feature modules)
│   └── main.ts                     # Application entry point
│
├── test/                           # E2E tests
│   ├── jest-e2e.json              # Jest E2E configuration
│   └── *.e2e-spec.ts              # E2E test files
│
├── .env.example                    # Environment variable template (create from docker-compose env vars)
├── .eslintrc.js                   # ESLint configuration
├── .prettierrc                    # Prettier configuration
├── docker-compose.yml             # Production Docker Compose
├── docker-compose.dev.yml         # Development Docker Compose
├── Dockerfile                     # Multi-stage production build
├── mikro-orm.config.ts           # MikroORM CLI configuration
├── nest-cli.json                 # NestJS CLI configuration
├── package.json                  # Dependencies and scripts
├── tsconfig.json                 # TypeScript configuration
├── tsconfig.build.json           # TypeScript build configuration
└── yarn.lock                     # Lock file
```

## Module Architecture

Each feature module follows a consistent structure:

### Standard Module Structure

```
module-name/
├── entities/               # Database entities (models)
│   └── entity.entity.ts
├── repositories/           # Data access layer
│   └── entity.repository.ts
├── controllers/            # HTTP request handlers
│   └── entity.controller.ts
├── services/               # Business logic
│   └── entity.service.ts
├── dto/                    # Data Transfer Objects
│   ├── create-entity.dto.ts
│   ├── update-entity.dto.ts
│   └── query-entity.dto.ts
├── guards/                 # Module-specific guards (optional)
├── interceptors/           # Module-specific interceptors (optional)
└── module-name.module.ts  # Module definition
```

### Layer Responsibilities

#### 1. Controllers (`*.controller.ts`)
- Handle HTTP requests and responses
- Route definitions with decorators (`@Get()`, `@Post()`, etc.)
- Apply guards, interceptors, and validation pipes
- Delegate business logic to services
- Transform service responses to DTOs

**Example:**
```typescript
@Controller('users')
@UseGuards(JwtAuthGuard)
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  @ApiOperation({ summary: 'Get all users' })
  async findAll(@Query() query: QueryUserDto) {
    return this.userService.findAll(query);
  }
}
```

#### 2. Services (`*.service.ts`)
- Business logic and orchestration
- Transaction management
- Validation of business rules
- Call repositories for data access
- No direct HTTP concerns

**Example:**
```typescript
@Injectable()
export class UserService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly em: EntityManager,
  ) {}

  async create(dto: CreateUserDto): Promise<User> {
    // Business logic
    const user = this.userRepository.create(dto);
    await this.em.flush();
    return user;
  }
}
```

#### 3. Repositories (`*.repository.ts`)
- Data access layer
- Custom query methods
- Extend MikroORM's EntityRepository
- No business logic

**Example:**
```typescript
@Repository(User)
export class UserRepository extends BaseRepository<User> {
  async findByEmail(email: string): Promise<User | null> {
    return this.findOne({ email });
  }
}
```

#### 4. Entities (`*.entity.ts`)
- Database table definitions
- MikroORM decorators for mapping
- Extend BaseEntity for common fields
- Define relationships

**Example:**
```typescript
@Entity({ tableName: 'users' })
export class User extends BaseEntity {
  @Property({ unique: true })
  email!: string;

  @ManyToMany(() => Role)
  roles = new Collection<Role>(this);
}
```

#### 5. DTOs (`*.dto.ts`)
- Data validation
- API request/response shapes
- Class-validator decorators
- Swagger documentation decorators

**Example:**
```typescript
export class CreateUserDto {
  @ApiProperty()
  @IsEmail()
  email!: string;

  @ApiProperty()
  @IsString()
  @MinLength(8)
  password!: string;
}
```

## Database Architecture

### Entity Relationship Overview

```
┌─────────────┐      ┌──────────┐      ┌─────────────┐
│    Users    │──────│UserRoles │──────│    Roles    │
└─────────────┘  M:N └──────────┘  M:N └─────────────┘
       │                                       │
       │ 1:N                                   │ M:N
       │                              ┌────────────────┐
┌─────────────┐                       │RolePermissions │
│UserFarmAccess│                      └────────────────┘
└─────────────┘                                │
       │ N:1                                    │ M:N
       │                              ┌─────────────────┐
┌─────────────┐                       │  Permissions    │
│    Farms    │                       └─────────────────┘
└─────────────┘
       │ 1:N
       │
┌─────────────┐      ┌──────────┐      ┌──────────────┐
│    Plots    │──────│CropPlans │──────│Cultivations  │
└─────────────┘  1:N └──────────┘  1:N └──────────────┘
       │                   │                    │
       │ 1:N               │ N:1                │ 1:N
       │            ┌──────────┐         ┌──────────────┐
       │            │  Crops   │         │  Activities  │
       │            └──────────┘         └──────────────┘
       │                   │
       │            ┌──────────┐
       │            │ Varieties│
       │            └──────────┘
       │
┌─────────────┐      ┌──────────────┐
│    Tasks    │──────│TaskCategory  │
└─────────────┘  N:1 └──────────────┘
       │ 1:N
       │
┌─────────────┐
│ Activities  │
└─────────────┘
```

### Base Entity

All entities extend `BaseEntity`:

```typescript
export abstract class BaseEntity {
  @PrimaryKey({ type: 'uuid' })
  id: string = v4();

  @Property()
  createdAt: Date = new Date();

  @Property({ onUpdate: () => new Date() })
  updatedAt: Date = new Date();

  @Property({ nullable: true })
  deletedAt?: Date;
}
```

**Features:**
- UUID primary keys
- Automatic timestamps
- Soft delete support
- Consistent across all entities

### Geospatial Support

Farms and Plots use PostGIS for boundaries:

```typescript
@Property({ type: GeometryType, nullable: true })
boundary?: Geometry;

@Property({ type: GeometryType, nullable: true })
location?: Point;
```

**SRID 4326** (WGS84 coordinate system) is used throughout.

## Authentication & Authorization

### Authentication Flow

```
┌──────────┐                 ┌──────────┐
│  Client  │                 │   API    │
└──────────┘                 └──────────┘
     │                            │
     │  POST /auth/login          │
     │──────────────────────────>│
     │  { email, password }       │
     │                            │
     │                        ┌───┴────┐
     │                        │ Verify │
     │                        │  User  │
     │                        └───┬────┘
     │                            │
     │  { access_token,           │
     │    refresh_token, user }   │
     │<────────────────────────── │
     │                            │
     │  GET /users                │
     │  Authorization: Bearer ... │
     │──────────────────────────>│
     │                            │
     │                        ┌───┴─────┐
     │                        │  Verify │
     │                        │   JWT   │
     │                        └───┬─────┘
     │                            │
     │  { users: [...] }          │
     │<────────────────────────── │
```

### Authorization Layers

1. **JwtAuthGuard**: Validates JWT token (applied globally)
2. **RolesGuard**: Checks user has required role(s)
3. **PermissionsGuard**: Checks user has required permission(s)
4. **Farm Access**: Additional layer for farm-specific resources

### Guard Execution Order

```
Request
  │
  ├─> JwtAuthGuard (validate token, load user)
  │
  ├─> RolesGuard (check @Roles decorator)
  │
  ├─> PermissionsGuard (check @RequirePermission decorator)
  │
  └─> Controller Method
```

## File Organization Patterns

### Naming Conventions

- **Files**: `kebab-case.type.ts` (e.g., `user.entity.ts`, `user.service.ts`)
- **Classes**: `PascalCase` (e.g., `UserEntity`, `UserService`)
- **Interfaces**: `PascalCase` with `I` prefix (e.g., `IUser`, `IPaginationOptions`)
- **DTOs**: `PascalCase` with `Dto` suffix (e.g., `CreateUserDto`)
- **Constants**: `UPPER_SNAKE_CASE` (e.g., `JWT_SECRET`)

### Import Organization

```typescript
// 1. External libraries
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';

// 2. Internal modules
import { User } from './entities/user.entity';
import { UserRepository } from './repositories/user.repository';

// 3. Common/shared
import { BaseService } from '@/common/database/base.service';
```

## Design Patterns

### 1. Repository Pattern

Separate data access logic from business logic:

```typescript
// Repository: Data access only
class UserRepository {
  findByEmail(email: string) { ... }
}

// Service: Business logic
class UserService {
  constructor(private repo: UserRepository) {}
  async register(dto: CreateUserDto) {
    // Business logic here
    return this.repo.create(dto);
  }
}
```

### 2. Dependency Injection

All dependencies injected via constructor:

```typescript
@Injectable()
export class UserService {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly roleRepo: RoleRepository,
    private readonly em: EntityManager,
  ) {}
}
```

### 3. Unit of Work (MikroORM)

Changes are tracked and flushed together:

```typescript
const user = this.userRepo.create(dto);
const role = this.roleRepo.findOne({ name: 'user' });
user.roles.add(role);

await this.em.flush(); // Single transaction
```

### 4. Decorator Pattern

Extensive use of decorators for:
- Routing (`@Get()`, `@Post()`)
- Validation (`@IsString()`, `@IsEmail()`)
- Authorization (`@Roles()`, `@RequirePermission()`)
- Documentation (`@ApiOperation()`, `@ApiResponse()`)

### 5. Strategy Pattern

Authentication strategies (JWT, Local) use strategy pattern via Passport.js:

```typescript
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  validate(payload: any) { ... }
}
```

### 6. Interceptor Pattern

Cross-cutting concerns handled via interceptors:
- Audit logging
- Response transformation
- Performance monitoring

### 7. Filter Pattern

Exception handling via filters:
- Global HTTP exception filter
- Audit exception filter
- Custom business exception filters

## Configuration Management

### Environment-Based Configuration

```typescript
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: `.env.${process.env.NODE_ENV}`,
    }),
  ],
})
export class AppModule {}
```

### Configuration Service

```typescript
@Injectable()
export class ConfigService {
  get(key: string): string {
    return process.env[key];
  }
}
```

## Summary

UC Core is built with:

- **Clean architecture** with clear separation of concerns
- **Modular design** for maintainability and scalability
- **Type safety** with TypeScript throughout
- **Enterprise patterns** (Repository, DI, Unit of Work)
- **Comprehensive validation** at all layers
- **Production-ready** logging, error handling, and monitoring
- **Geospatial capabilities** with PostGIS
- **Flexible authorization** with RBAC
- **Modern DevOps** with Docker and CI/CD

This architecture supports:
- Easy testing and mocking
- Independent module development
- Code reusability
- Horizontal and vertical scaling
- Future feature additions without major refactoring
