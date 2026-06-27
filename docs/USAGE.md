# Usage Guide

This document provides comprehensive usage instructions for UC Core, including configuration, deployment, and operational guidelines.

## Table of Contents

- [Environment Configuration](#environment-configuration)
- [Running the Application](#running-the-application)
- [Database Management](#database-management)
- [Docker Usage](#docker-usage)
- [API Usage Examples](#api-usage-examples)
- [Logging](#logging)
- [Monitoring](#monitoring)
- [Troubleshooting](#troubleshooting)
- [Production Considerations](#production-considerations)

## Environment Configuration

### Environment Variables

UC Core uses environment variables for configuration. Create a `.env` file in the project root.

#### Required Variables

```bash
# Node Environment
NODE_ENV=development              # development, production, test
PORT=3000                          # Server port (default: 3000)

# Database Configuration
DB_HOST=localhost                  # PostgreSQL host
DB_PORT=5432                       # PostgreSQL port
DB_NAME=uc_core                   # Database name
DB_USER=postgres                  # Database user
DB_PASSWORD=your_password         # Database password
DB_SSL_REJECT_UNAUTHORIZED=false  # SSL certificate validation (production: true)

# JWT Authentication
JWT_ACCESS_SECRET=your-super-secret-access-key-minimum-32-characters
JWT_REFRESH_SECRET=your-super-secret-refresh-key-minimum-32-characters
JWT_EXPIRES_IN=1d                 # Access token expiration (e.g., 1d, 24h, 1800s)
JWT_REFRESH_EXPIRES_IN=7d         # Refresh token expiration

# Redis (for background jobs)
REDIS_HOST=localhost              # Redis host
REDIS_PORT=6379                   # Redis port

# AWS S3 (for file uploads)
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-aws-access-key
AWS_SECRET_ACCESS_KEY=your-aws-secret-key
AWS_S3_BUCKET=your-bucket-name
```

#### Optional Variables

```bash
# Logging
LOG_LEVEL=debug                   # debug, info, warn, error (production: info)

# CORS
CORS_ORIGIN=http://localhost:3000 # Allowed origins (comma-separated)

# Database Connection Pool
DB_POOL_MIN=2                     # Minimum connections
DB_POOL_MAX=10                    # Maximum connections

# Redis (production)
REDIS_USERNAME=default            # Redis username (if required)
REDIS_PASSWORD=your-password      # Redis password (if required)
REDIS_TLS=false                   # Enable TLS for Redis connection

# Changelog Queue (optional)
DISABLE_CHANGELOG_QUEUE=false     # Disable background changelog processing
CHANGELOG_BATCH_SIZE=100          # Batch size for changelog processing
CHANGELOG_PROCESS_INTERVAL=5000   # Processing interval in milliseconds
```

### Environment Files

Create environment-specific files:

```bash
.env                    # Default (development)
.env.development        # Development
.env.production         # Production
.env.test              # Testing
```

Load specific environment:

```bash
NODE_ENV=production yarn start:prod
```

### Security Best Practices

1. **Never commit `.env` files** to version control
2. **Use strong secrets** for JWT (minimum 32 characters)
3. **Rotate secrets regularly** in production
4. **Use different secrets** for different environments
5. **Enable SSL** in production (`DB_SSL_REJECT_UNAUTHORIZED=true`)

### Example Configuration

#### Development

```bash
# .env.development
NODE_ENV=development
PORT=3000
LOG_LEVEL=debug

DB_HOST=localhost
DB_PORT=5432
DB_NAME=uc_core_dev
DB_USER=postgres
DB_PASSWORD=postgres

JWT_ACCESS_SECRET=dev-access-secret-key-32-chars-min
JWT_REFRESH_SECRET=dev-refresh-secret-key-32-chars-min
JWT_EXPIRES_IN=1d
JWT_REFRESH_EXPIRES_IN=7d

AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=dev-access-key
AWS_SECRET_ACCESS_KEY=dev-secret-key
AWS_S3_BUCKET=uc-core-dev
```

#### Production

```bash
# .env.production
NODE_ENV=production
PORT=3000
LOG_LEVEL=info

DB_HOST=production-db.aws.com
DB_PORT=5432
DB_NAME=uc_core_prod
DB_USER=uc_core_user
DB_PASSWORD=strong-production-password
DB_SSL_REJECT_UNAUTHORIZED=true

JWT_ACCESS_SECRET=production-access-secret-very-long-and-secure
JWT_REFRESH_SECRET=production-refresh-secret-very-long-and-secure
JWT_EXPIRES_IN=15d
JWT_REFRESH_EXPIRES_IN=30d

AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=prod-access-key
AWS_SECRET_ACCESS_KEY=prod-secret-key
AWS_S3_BUCKET=uc-core-production
```

## Running the Application

### Local Development

#### 1. Install Dependencies

```bash
yarn install
```

#### 2. Set Up Database

```bash
# Create database
createdb uc_core

# Enable PostGIS
psql -d uc_core -c "CREATE EXTENSION IF NOT EXISTS postgis;"

# Run migrations
yarn migration:up

# Seed data (optional)
yarn seeder:run
```

#### 3. Start Development Server

```bash
# Start with hot reload
yarn start:dev

# Application runs at http://localhost:3000
# Swagger docs at http://localhost:3000/api/docs
```

#### 4. Watch Mode

Development server automatically reloads on file changes.

### Production Build

```bash
# Build TypeScript to JavaScript
yarn build

# Output in dist/ directory

# Run production build
yarn start:prod
```

### Available Scripts

```bash
# Development
yarn start              # Start (no watch)
yarn start:dev          # Start with hot reload
yarn start:debug        # Start in debug mode
yarn start:prod         # Run production build

# Build
yarn build              # Compile TypeScript

# Database
yarn migration:create   # Create migration
yarn migration:up       # Run migrations
yarn migration:down     # Rollback migration
yarn migration:pending  # List pending migrations
yarn schema:update      # Update schema (dev only)
yarn schema:fresh       # Drop and recreate schema
yarn seeder:run        # Run seeders

# Testing
yarn test               # Run unit tests
yarn test:watch         # Test watch mode
yarn test:cov           # Test with coverage
yarn test:debug         # Debug tests
yarn test:e2e           # E2E tests

# Code Quality
yarn lint               # Run ESLint with auto-fix
yarn format             # Format with Prettier
```

## Database Management

### Migrations

Migrations manage database schema changes over time.

#### Create Migration

```bash
# Auto-generate from entity changes
yarn migration:create

# Creates file: src/database/migrations/Migration<timestamp>.ts
```

#### Run Migrations

```bash
# Apply pending migrations
yarn migration:up

# Rollback last migration
yarn migration:down

# Check migration status
yarn migration:pending
```

#### Manual Migration Example

```typescript
// src/database/migrations/Migration20240315000000.ts
import { Migration } from '@mikro-orm/migrations';

export class Migration20240315000000 extends Migration {
  async up(): Promise<void> {
    this.addSql(`
      ALTER TABLE farms
      ADD COLUMN certification_type VARCHAR(50);
    `);
  }

  async down(): Promise<void> {
    this.addSql(`
      ALTER TABLE farms
      DROP COLUMN certification_type;
    `);
  }
}
```

### Seeders

Seeders populate database with initial or test data.

#### Run Seeders

```bash
yarn seeder:run
```

#### Custom Seeder Example

```typescript
// src/database/seeders/UserSeeder.ts
import { EntityManager } from '@mikro-orm/core';
import { Seeder } from '@mikro-orm/seeder';
import { User } from '@/modules/user/entities/user.entity';
import * as bcrypt from 'bcrypt';

export class UserSeeder extends Seeder {
  async run(em: EntityManager): Promise<void> {
    const admin = em.create(User, {
      email: 'admin@uc-core.com',
      username: 'admin',
      password: await bcrypt.hash('admin123', 10),
      firstName: 'Admin',
      lastName: 'User',
      isEmailVerified: true,
    });

    await em.flush();
  }
}
```

Register in main seeder:

```typescript
// src/database/seeders/DatabaseSeeder.ts
import { Seeder } from '@mikro-orm/seeder';
import { UserSeeder } from './UserSeeder';

export class DatabaseSeeder extends Seeder {
  async run(em: EntityManager): Promise<void> {
    return this.call(em, [UserSeeder]);
  }
}
```

### Database Backup & Restore

#### Backup

```bash
# Backup entire database
pg_dump -U postgres -d uc_core > backup_$(date +%Y%m%d).sql

# Backup with compression
pg_dump -U postgres -d uc_core | gzip > backup_$(date +%Y%m%d).sql.gz

# Backup schema only
pg_dump -U postgres -d uc_core --schema-only > schema_backup.sql

# Backup data only
pg_dump -U postgres -d uc_core --data-only > data_backup.sql
```

#### Restore

```bash
# Restore from backup
psql -U postgres -d uc_core < backup_20240315.sql

# Restore from compressed backup
gunzip -c backup_20240315.sql.gz | psql -U postgres -d uc_core

# Restore to new database
createdb uc_core_restored
psql -U postgres -d uc_core_restored < backup_20240315.sql
```

## Docker Usage

### Development with Docker Compose

#### Start Services

```bash
# Start all services (PostgreSQL + application)
docker-compose -f docker-compose.dev.yml up

# Start in detached mode
docker-compose -f docker-compose.dev.yml up -d

# Start only database
docker-compose -f docker-compose.dev.yml up -d postgres
```

#### Stop Services

```bash
# Stop all services
docker-compose -f docker-compose.dev.yml down

# Stop and remove volumes (clears database)
docker-compose -f docker-compose.dev.yml down -v
```

#### View Logs

```bash
# All services
docker-compose -f docker-compose.dev.yml logs

# Follow logs
docker-compose -f docker-compose.dev.yml logs -f

# Specific service
docker-compose -f docker-compose.dev.yml logs -f backend
```

#### Execute Commands

```bash
# Run migrations
docker-compose -f docker-compose.dev.yml exec backend yarn migration:up

# Run seeders
docker-compose -f docker-compose.dev.yml exec backend yarn seeder:run

# Access database
docker-compose -f docker-compose.dev.yml exec postgres psql -U postgres -d uc_core

# Shell access
docker-compose -f docker-compose.dev.yml exec backend sh
```

### Production Deployment

#### Build Image

```bash
# Build Docker image
docker build -t uc-core:latest .

# Build with tag
docker build -t uc-core:v1.0.0 .
```

#### Run Container

```bash
# Run production container
docker run -d \
  --name uc-core \
  -p 3000:3000 \
  --env-file .env.production \
  uc-core:latest

# With custom network
docker network create uc-network
docker run -d \
  --name uc-core \
  --network uc-network \
  -p 3000:3000 \
  --env-file .env.production \
  uc-core:latest
```

#### Docker Compose Production

```bash
# Start production stack
docker-compose up -d

# Run migrations
docker-compose exec backend yarn migration:up

# Check health
docker-compose ps
```

## API Usage Examples

### Using cURL

#### Login

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123"
  }'
```

#### Authenticated Request

```bash
# Store token
TOKEN="eyJhbGc..."

# Make request
curl -X GET http://localhost:3000/users \
  -H "Authorization: Bearer $TOKEN"
```

#### Create Resource

```bash
curl -X POST http://localhost:3000/farms \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Green Valley Farm",
    "size": 50.5,
    "sizeUnit": "HECTARES"
  }'
```

### Using Postman

Import the Postman collection:

```
documentation/UC-Core-API-Collection.postman_collection.json
```

**Environment Variables:**
- `base_url`: `http://localhost:3000`
- `access_token`: (auto-populated from login)

### Using HTTP Clients (JavaScript)

#### Axios Example

```javascript
import axios from 'axios';

// Create client
const client = axios.create({
  baseURL: 'http://localhost:3000',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Login
const { data } = await client.post('/auth/login', {
  email: 'user@example.com',
  password: 'password123',
});

const { accessToken } = data;

// Set token for future requests
client.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;

// Make authenticated request
const users = await client.get('/users');
console.log(users.data);
```

## Logging

### Log Levels

UC Core uses Pino for structured logging with the following levels:

- `debug`: Detailed information for debugging
- `info`: General informational messages
- `warn`: Warning messages
- `error`: Error messages

### Configuration

Set log level via environment variable:

```bash
LOG_LEVEL=debug  # development
LOG_LEVEL=info   # production
```

### Log Format

Development (pretty-printed):

```
[2024-03-15 10:30:00.123] INFO  (12345): Server started
  port: 3000
  env: development
```

Production (JSON):

```json
{
  "level": 30,
  "time": 1710497400123,
  "msg": "Server started",
  "port": 3000,
  "env": "production",
  "hostname": "server-01"
}
```

### Viewing Logs

#### Development

Logs printed to console with colors.

#### Production

```bash
# Docker logs
docker logs uc-core

# Follow logs
docker logs -f uc-core

# Filter by level
docker logs uc-core 2>&1 | grep ERROR
```

### Log Rotation

Logs are automatically rotated using `pino-roll`:

- **Rotation:** Daily
- **Retention:** 14 days
- **Location:** `logs/` directory (in production)

## Monitoring

### Health Check

```bash
# Check application health
curl http://localhost:3000/health

# Response
{
  "status": "ok",
  "timestamp": "2024-03-15T10:30:00.000Z"
}
```

### Application Metrics

Monitor these metrics in production:

1. **Request Rate**: Requests per second
2. **Response Time**: Average, P95, P99
3. **Error Rate**: 4xx and 5xx errors
4. **Database Connections**: Active connections
5. **Memory Usage**: Heap size and usage
6. **CPU Usage**: Percentage

### Database Monitoring

```bash
# Check connections
psql -U postgres -c "SELECT count(*) FROM pg_stat_activity;"

# Check database size
psql -U postgres -c "SELECT pg_size_pretty(pg_database_size('uc_core'));"

# Check table sizes
psql -U postgres -d uc_core -c "
  SELECT
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
  FROM pg_tables
  WHERE schemaname NOT IN ('pg_catalog', 'information_schema')
  ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
"
```

## Troubleshooting

### Common Issues

#### 1. Database Connection Failed

**Error:**
```
Error: connect ECONNREFUSED 127.0.0.1:5432
```

**Solutions:**
- Check PostgreSQL is running: `pg_isready`
- Verify credentials in `.env`
- Check `DB_HOST` and `DB_PORT`
- Ensure database exists: `psql -l`

#### 2. Migration Failed

**Error:**
```
Migration failed: relation "table_name" already exists
```

**Solutions:**
- Check migration status: `yarn migration:pending`
- Rollback: `yarn migration:down`
- Fix migration file
- Re-run: `yarn migration:up`

#### 3. JWT Token Invalid

**Error:**
```
401 Unauthorized: jwt malformed
```

**Solutions:**
- Ensure `JWT_ACCESS_SECRET` matches between environments
- Check token expiration
- Refresh token using `/auth/refresh`
- Login again to get new token

#### 4. Port Already in Use

**Error:**
```
Error: listen EADDRINUSE :::3000
```

**Solutions:**
- Kill process: `lsof -ti:3000 | xargs kill -9`
- Change port in `.env`: `PORT=3001`
- Find process: `lsof -i :3000`

#### 5. Module Not Found

**Error:**
```
Error: Cannot find module '@/modules/...'
```

**Solutions:**
- Clean install: `rm -rf node_modules yarn.lock && yarn install`
- Rebuild: `yarn build`
- Check `tsconfig.json` paths

### Debug Mode

Run in debug mode for detailed logs:

```bash
# Development
yarn start:debug

# Attach debugger on port 9229
```

### VS Code Debugging

Use launch configuration:

```json
{
  "type": "node",
  "request": "launch",
  "name": "Debug NestJS",
  "runtimeExecutable": "yarn",
  "runtimeArgs": ["start:debug"],
  "restart": true,
  "protocol": "inspector"
}
```

## Production Considerations

### Performance Optimization

1. **Enable Compression**
   ```typescript
   app.use(compression());
   ```

2. **Database Connection Pooling**
   ```bash
   DB_POOL_MIN=2
   DB_POOL_MAX=10
   ```

3. **Caching**
   - Implement Redis for session storage
   - Cache frequently accessed data
   - Use HTTP caching headers

4. **Rate Limiting**
   - Protect against DoS attacks
   - Configure per-endpoint limits

### Security Checklist

- [ ] Use HTTPS in production
- [ ] Enable CORS with specific origins
- [ ] Set secure JWT secrets (32+ characters)
- [ ] Enable database SSL (`DB_SSL_REJECT_UNAUTHORIZED=true`)
- [ ] Use environment variables for secrets
- [ ] Implement rate limiting
- [ ] Enable helmet middleware for security headers
- [ ] Regular dependency updates
- [ ] Enable audit logging
- [ ] Implement input validation on all endpoints

### Scalability

#### Horizontal Scaling

Run multiple instances behind a load balancer:

```bash
# Start multiple instances
docker-compose up --scale backend=3
```

Configure load balancer (nginx, HAProxy, AWS ALB).

#### Database Scaling

- **Read Replicas**: Route read queries to replicas
- **Connection Pooling**: Use PgBouncer
- **Partitioning**: Partition large tables
- **Indexing**: Add indexes for common queries

### Backup Strategy

1. **Daily automated backups**
2. **Retain backups for 30 days**
3. **Test restore procedures monthly**
4. **Store backups in different region/location**
5. **Encrypt backup files**

### Monitoring Tools

Recommended tools for production:

- **APM**: DataDog, New Relic, AppDynamics
- **Logging**: ELK Stack, Splunk, CloudWatch
- **Metrics**: Prometheus + Grafana
- **Uptime**: Pingdom, UptimeRobot
- **Error Tracking**: Sentry, Rollbar

## Summary

This usage guide covers:

- Complete environment configuration
- Running the application in various modes
- Database management and migrations
- Docker deployment
- API usage examples
- Logging and monitoring
- Troubleshooting common issues
- Production best practices

For additional help, refer to:
- [API Documentation](./API.md)
- [Development Guidelines](./DEVELOPMENT.md)
- [CI/CD Documentation](./CI_CD.md)
