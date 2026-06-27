# Development Guidelines

This document provides comprehensive guidelines for developing UC Core, including setup, coding standards, testing strategies, and contribution workflows.

## Table of Contents

- [Development Environment Setup](#development-environment-setup)
- [Coding Standards](#coding-standards)
- [Module Development](#module-development)
- [Database Development](#database-development)
- [Testing Guidelines](#testing-guidelines)
- [Git Workflow](#git-workflow)
- [Code Review Guidelines](#code-review-guidelines)
- [Debugging](#debugging)
- [Performance Best Practices](#performance-best-practices)
- [Security Best Practices](#security-best-practices)

## Development Environment Setup

### Prerequisites

Install the following on your development machine:

- **Node.js** 20+ ([nvm](https://github.com/nvm-sh/nvm) recommended)
- **Yarn** 1.22+ (`npm install -g yarn`)
- **PostgreSQL** 16+ with PostGIS 3.4 extension
- **Redis** 7+ (for background job queues)
- **Docker & Docker Compose** (optional but recommended)
- **Git** 2.40+
- **IDE**: VS Code (recommended) or WebStorm

### Initial Setup

```bash
# Clone repository
git clone <repository-url>
cd uc-core

# Install dependencies
yarn install

# Copy environment template
cp .env.example .env

# Edit .env with your local configuration
nano .env
```

### Database Setup

#### Option 1: Docker (Recommended)

```bash
# Start PostgreSQL with PostGIS and Redis
docker-compose -f docker-compose.dev.yml up -d postgres redis

# PostgreSQL will be available at localhost:5432
# Redis will be available at localhost:6379
```

#### Option 2: Local PostgreSQL

```bash
# Create database
createdb uc_core

# Enable PostGIS extension
psql -d uc_core -c "CREATE EXTENSION IF NOT EXISTS postgis;"

# Update .env with connection details
DB_HOST=localhost
DB_PORT=5432
DB_NAME=uc_core
DB_USER=postgres
DB_PASSWORD=your_password
```

### Run Migrations

```bash
# Run all pending migrations
yarn migration:up

# Seed database with initial data
yarn seeder:run
```

### Start Development Server

```bash
# Start with hot reload
yarn start:dev

# Application will be available at http://localhost:3000
# Swagger docs at http://localhost:3000/api/docs
```

### VS Code Setup

Recommended extensions:

```json
{
  "recommendations": [
    "dbaeumer.vscode-eslint",
    "esbenp.prettier-vscode",
    "ms-vscode.vscode-typescript-next",
    "rangav.vscode-thunder-client",
    "firsttris.vscode-jest-runner"
  ]
}
```

Create `.vscode/settings.json`:

```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "typescript.tsdk": "node_modules/typescript/lib"
}
```

## Coding Standards

### TypeScript Guidelines

#### 1. Use Strict Type Checking

Always enable strict mode in `tsconfig.json`:

```json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true
  }
}
```

#### 2. Avoid `any` Type

```typescript
// Bad
function process(data: any) { ... }

// Good
function process(data: ProcessDto) { ... }
```

#### 3. Use Interfaces for Objects

```typescript
// Prefer interfaces over types for object shapes
interface UserProfile {
  id: string;
  email: string;
  name: string;
}
```

#### 4. Use Enums for Fixed Values

```typescript
export enum TaskStatus {
  TODO = 'TODO',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
}
```

### NestJS Best Practices

#### 1. Dependency Injection

Always use constructor injection:

```typescript
@Injectable()
export class UserService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly roleRepository: RoleRepository,
  ) {}
}
```

#### 2. Use DTOs for All Requests/Responses

```typescript
// create-user.dto.ts
export class CreateUserDto {
  @ApiProperty()
  @IsEmail()
  email: string;

  @ApiProperty()
  @IsString()
  @MinLength(8)
  password: string;
}
```

#### 3. Controller Best Practices

```typescript
@Controller('users')
@UseGuards(JwtAuthGuard)
@ApiTags('Users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  @ApiOperation({ summary: 'Get all users' })
  @ApiResponse({ status: 200, type: [UserResponseDto] })
  async findAll(@Query() query: QueryUserDto) {
    return this.userService.findAll(query);
  }

  @Post()
  @Roles('admin')
  @ApiOperation({ summary: 'Create user' })
  async create(@Body() dto: CreateUserDto) {
    return this.userService.create(dto);
  }
}
```

#### 4. Service Layer Guidelines

```typescript
@Injectable()
export class UserService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly em: EntityManager,
  ) {}

  async create(dto: CreateUserDto): Promise<User> {
    // Validation
    const exists = await this.userRepository.findByEmail(dto.email);
    if (exists) {
      throw new ConflictException('Email already exists');
    }

    // Business logic
    const user = this.userRepository.create({
      ...dto,
      password: await bcrypt.hash(dto.password, 10),
    });

    // Persist
    await this.em.flush();
    return user;
  }
}
```

### Code Organization

#### File Naming

- **Entities**: `user.entity.ts`
- **DTOs**: `create-user.dto.ts`
- **Services**: `user.service.ts`
- **Controllers**: `user.controller.ts`
- **Repositories**: `user.repository.ts`
- **Modules**: `user.module.ts`
- **Tests**: `user.service.spec.ts`, `user.e2e-spec.ts`

#### Import Order

```typescript
// 1. Node.js built-ins
import { join } from 'path';

// 2. External packages
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';

// 3. Internal modules
import { User } from './entities/user.entity';
import { UserRepository } from './repositories/user.repository';

// 4. Common/shared
import { BaseService } from '@/common/database/base.service';

// 5. Types and interfaces
import type { IUserService } from './interfaces/user-service.interface';
```

### Formatting & Linting

#### ESLint Configuration

Project uses ESLint with TypeScript support:

```bash
# Run linter with auto-fix
yarn lint
```

#### Prettier Configuration

Code formatting with Prettier:

```bash
# Format all files
yarn format
```

#### Pre-commit Hooks

Consider setting up Husky for pre-commit hooks:

```json
{
  "husky": {
    "hooks": {
      "pre-commit": "lint-staged"
    }
  },
  "lint-staged": {
    "*.ts": ["eslint --fix", "prettier --write"]
  }
}
```

## Module Development

### Creating a New Module

#### 1. Generate Module Structure

```bash
# Using NestJS CLI
nest g module modules/product
nest g controller modules/product
nest g service modules/product
```

#### 2. Create Entity

```typescript
// src/modules/product/entities/product.entity.ts
import { Entity, Property } from '@mikro-orm/core';
import { BaseEntity } from '@/common/database/base.entity';

@Entity({ tableName: 'products' })
export class Product extends BaseEntity {
  @Property()
  name!: string;

  @Property({ type: 'text', nullable: true })
  description?: string;

  @Property({ type: 'decimal', precision: 10, scale: 2 })
  price!: number;

  @Property({ default: true })
  isActive: boolean = true;
}
```

#### 3. Create Repository

```typescript
// src/modules/product/repositories/product.repository.ts
import { EntityRepository } from '@mikro-orm/postgresql';
import { Product } from '../entities/product.entity';

export class ProductRepository extends EntityRepository<Product> {
  async findActive(): Promise<Product[]> {
    return this.find({ isActive: true });
  }
}
```

#### 4. Create DTOs

```typescript
// src/modules/product/dto/create-product.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, Min, IsOptional } from 'class-validator';

export class CreateProductDto {
  @ApiProperty({ description: 'Product name' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Product description', required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ description: 'Product price', minimum: 0 })
  @IsNumber()
  @Min(0)
  price: number;
}
```

#### 5. Implement Service

```typescript
// src/modules/product/services/product.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/core';
import { ProductRepository } from '../repositories/product.repository';
import { CreateProductDto } from '../dto/create-product.dto';

@Injectable()
export class ProductService {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly em: EntityManager,
  ) {}

  async create(dto: CreateProductDto) {
    const product = this.productRepository.create(dto);
    await this.em.flush();
    return product;
  }

  async findAll() {
    return this.productRepository.findActive();
  }

  async findOne(id: string) {
    const product = await this.productRepository.findOne(id);
    if (!product) {
      throw new NotFoundException(`Product ${id} not found`);
    }
    return product;
  }
}
```

#### 6. Implement Controller

```typescript
// src/modules/product/controllers/product.controller.ts
import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ProductService } from '../services/product.service';
import { CreateProductDto } from '../dto/create-product.dto';

@Controller('products')
@ApiTags('Products')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Post()
  @ApiOperation({ summary: 'Create product' })
  create(@Body() dto: CreateProductDto) {
    return this.productService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all products' })
  findAll() {
    return this.productService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get product by ID' })
  findOne(@Param('id') id: string) {
    return this.productService.findOne(id);
  }
}
```

#### 7. Configure Module

```typescript
// src/modules/product/product.module.ts
import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Product } from './entities/product.entity';
import { ProductController } from './controllers/product.controller';
import { ProductService } from './services/product.service';

@Module({
  imports: [MikroOrmModule.forFeature([Product])],
  controllers: [ProductController],
  providers: [ProductService],
  exports: [ProductService],
})
export class ProductModule {}
```

#### 8. Register in App Module

```typescript
// src/app.module.ts
import { ProductModule } from './modules/product/product.module';

@Module({
  imports: [
    // ... other modules
    ProductModule,
  ],
})
export class AppModule {}
```

## Database Development

### Creating Migrations

#### 1. Automatic Migration Generation

```bash
# Generate migration based on entity changes
yarn migration:create

# This creates a new file in src/database/migrations/
```

#### 2. Manual Migration

```typescript
// src/database/migrations/Migration20240101000000.ts
import { Migration } from '@mikro-orm/migrations';

export class Migration20240101000000 extends Migration {
  async up(): Promise<void> {
    this.addSql(`
      CREATE TABLE products (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) NOT NULL,
        description TEXT,
        price DECIMAL(10,2) NOT NULL,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    this.addSql(`CREATE INDEX idx_products_name ON products(name);`);
  }

  async down(): Promise<void> {
    this.addSql(`DROP TABLE IF EXISTS products;`);
  }
}
```

#### 3. Run Migrations

```bash
# Run pending migrations
yarn migration:up

# Rollback last migration
yarn migration:down

# Check migration status
yarn migration:pending
```

### Database Seeders

```typescript
// src/database/seeders/DatabaseSeeder.ts
import { EntityManager } from '@mikro-orm/core';
import { Seeder } from '@mikro-orm/seeder';
import { User } from '@/modules/user/entities/user.entity';
import * as bcrypt from 'bcrypt';

export class DatabaseSeeder extends Seeder {
  async run(em: EntityManager): Promise<void> {
    // Create admin user
    const adminUser = em.create(User, {
      email: 'admin@example.com',
      username: 'admin',
      password: await bcrypt.hash('admin123', 10),
      isEmailVerified: true,
    });

    await em.flush();
  }
}
```

Run seeder:

```bash
yarn seeder:run
```

### PostGIS Usage

```typescript
// Example: Create farm with boundary
import { Point, Polygon } from 'geojson';

const farm = farmRepository.create({
  name: 'Green Valley Farm',
  boundary: {
    type: 'Polygon',
    coordinates: [
      [
        [lng1, lat1],
        [lng2, lat2],
        [lng3, lat3],
        [lng1, lat1], // Close the polygon
      ],
    ],
  } as Polygon,
  location: {
    type: 'Point',
    coordinates: [longitude, latitude],
  } as Point,
});
```

## Testing Guidelines

### Unit Testing

#### Service Tests

```typescript
// src/modules/user/services/user.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { UserService } from './user.service';
import { UserRepository } from '../repositories/user.repository';
import { EntityManager } from '@mikro-orm/core';

describe('UserService', () => {
  let service: UserService;
  let repository: UserRepository;
  let em: EntityManager;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        {
          provide: UserRepository,
          useValue: {
            findOne: jest.fn(),
            create: jest.fn(),
          },
        },
        {
          provide: EntityManager,
          useValue: {
            flush: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
    repository = module.get<UserRepository>(UserRepository);
    em = module.get<EntityManager>(EntityManager);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a user', async () => {
      const dto = { email: 'test@example.com', password: 'password' };
      const user = { id: '1', ...dto };

      jest.spyOn(repository, 'findOne').mockResolvedValue(null);
      jest.spyOn(repository, 'create').mockReturnValue(user as any);

      const result = await service.create(dto);

      expect(result).toEqual(user);
      expect(em.flush).toHaveBeenCalled();
    });
  });
});
```

#### Run Unit Tests

```bash
# Run all tests
yarn test

# Run with coverage
yarn test:cov

# Run in watch mode
yarn test:watch

# Run specific test file
yarn test user.service.spec
```

### E2E Testing

```typescript
// test/user.e2e-spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('UserController (e2e)', () => {
  let app: INestApplication;
  let accessToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    // Login to get access token
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'test@example.com', password: 'password' });

    accessToken = response.body.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  it('/users (GET)', () => {
    return request(app.getHttpServer())
      .get('/users')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200)
      .expect((res) => {
        expect(Array.isArray(res.body)).toBe(true);
      });
  });

  it('/users (POST)', () => {
    return request(app.getHttpServer())
      .post('/users')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        email: 'newuser@example.com',
        password: 'password123',
      })
      .expect(201);
  });
});
```

#### Run E2E Tests

```bash
yarn test:e2e
```

## Git Workflow

### Branch Strategy

- `main` - Production-ready code
- `develop` - Integration branch
- `feature/*` - Feature branches
- `bugfix/*` - Bug fix branches
- `hotfix/*` - Production hotfixes

### Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <subject>

<body>

<footer>
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting)
- `refactor`: Code refactoring
- `test`: Test additions or changes
- `chore`: Build process or auxiliary tool changes

**Examples:**

```bash
feat(user): add email verification endpoint

Implements email verification with token-based confirmation.
Includes email sending service integration.

Closes #123

---

fix(auth): resolve JWT token expiration issue

Token expiration was not being properly validated.
Updated JWT strategy to check exp claim.

---

docs(api): update API documentation for task endpoints
```

### Pull Request Process

1. **Create Feature Branch**
   ```bash
   git checkout -b feature/add-email-verification
   ```

2. **Make Changes & Commit**
   ```bash
   git add .
   git commit -m "feat(user): add email verification endpoint"
   ```

3. **Push to Remote**
   ```bash
   git push origin feature/add-email-verification
   ```

4. **Create Pull Request**
   - Clear title and description
   - Link related issues
   - Add screenshots if UI changes
   - Request reviewers

5. **Code Review**
   - Address review comments
   - Push additional commits
   - Resolve conflicts if any

6. **Merge**
   - Squash and merge (preferred)
   - Delete branch after merge

## Code Review Guidelines

### As a Reviewer

- **Be constructive**: Focus on code quality, not coding style preferences
- **Ask questions**: "Why did you choose this approach?"
- **Suggest alternatives**: "Have you considered using X instead?"
- **Praise good code**: Recognize well-written code

### Checklist

- [ ] Code follows project conventions
- [ ] All tests pass
- [ ] New features have tests
- [ ] Documentation updated
- [ ] No console.log or debugging code
- [ ] Error handling implemented
- [ ] Security considerations addressed
- [ ] Performance implications considered

## Debugging

### VS Code Debugging

Create `.vscode/launch.json`:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "Debug NestJS",
      "runtimeExecutable": "yarn",
      "runtimeArgs": ["start:debug"],
      "console": "integratedTerminal",
      "restart": true,
      "protocol": "inspector",
      "sourceMaps": true,
      "outFiles": ["${workspaceFolder}/dist/**/*.js"]
    }
  ]
}
```

### Logging

Use Pino logger:

```typescript
import { Logger } from '@nestjs/common';

export class UserService {
  private readonly logger = new Logger(UserService.name);

  async create(dto: CreateUserDto) {
    this.logger.log(`Creating user with email: ${dto.email}`);
    // ... logic
    this.logger.debug('User created successfully', { userId: user.id });
  }
}
```

## Performance Best Practices

### Database Queries

1. **Use Indexes**
   ```typescript
   @Index()
   @Property()
   email: string;
   ```

2. **Avoid N+1 Queries**
   ```typescript
   // Bad: N+1 query
   const users = await userRepository.findAll();
   for (const user of users) {
     await user.roles.loadItems(); // N queries
   }

   // Good: Eager loading
   const users = await userRepository.findAll({
     populate: ['roles'],
   });
   ```

3. **Pagination**
   ```typescript
   const [users, total] = await userRepository.findAndCount(
     {},
     {
       limit: 20,
       offset: 0,
     },
   );
   ```

### Caching

Consider implementing caching for frequently accessed data:

```typescript
import { CacheModule } from '@nestjs/cache-manager';

@Module({
  imports: [CacheModule.register()],
})
export class AppModule {}
```

## Security Best Practices

### Input Validation

Always validate input with DTOs:

```typescript
export class CreateUserDto {
  @IsEmail()
  @MaxLength(255)
  email: string;

  @IsString()
  @MinLength(8)
  @MaxLength(100)
  password: string;
}
```

### SQL Injection Prevention

MikroORM provides automatic parameterization:

```typescript
// Safe - parameterized automatically
userRepository.findOne({ email: userInput });

// Avoid raw SQL when possible
```

### XSS Prevention

Sanitize output in responses. Use DTOs for responses:

```typescript
export class UserResponseDto {
  id: string;
  email: string;
  // Don't include password or sensitive data
}
```

### Authentication

Never store plain text passwords:

```typescript
import * as bcrypt from 'bcrypt';

const hashedPassword = await bcrypt.hash(password, 10);
```

### Environment Variables

Never commit `.env` files:

```bash
# Add to .gitignore
.env
.env.local
.env.*.local
```

## Summary

Following these development guidelines ensures:

- **Code quality** and consistency across the codebase
- **Maintainability** for future developers
- **Testability** with comprehensive test coverage
- **Security** with best practices implemented
- **Performance** optimizations from the start
- **Collaboration** through clear processes and documentation

For questions or suggestions, open an issue or discussion on GitHub.
