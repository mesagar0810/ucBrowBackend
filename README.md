<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

Terra Core - A production-ready NestJS application with MikroORM integration, following industry-standard best practices and clean architecture principles.

## Features

- ✅ **NestJS** (v11) - Progressive Node.js framework
- ✅ **MikroORM** (v6) - TypeScript ORM with Unit of Work pattern
- ✅ **PostgreSQL** - Production-ready database
- ✅ **Pino Logger** - High-performance logging with rotation
- ✅ **TypeScript** - Full type safety
- ✅ **Class Validator** - DTO validation
- ✅ **Repository Pattern** - Clean data access layer
- ✅ **Base Entity** - UUID, timestamps, soft deletes
- ✅ **Migrations & Seeders** - Database version control
- ✅ **Global Exception Filter** - Standardized error responses
- ✅ **Request Validation** - Automated input validation
- ✅ **CORS Enabled** - Cross-origin resource sharing
- ✅ **Structured Logging** - Request tracking and performance monitoring

## Project Structure

```
src/
├── common/              # Shared utilities
│   ├── database/        # Base entities and repositories
│   ├── decorators/      # Custom decorators
│   ├── filters/         # Exception filters
│   ├── interceptors/    # Custom interceptors
│   └── middleware/      # Custom middleware
├── config/              # Configuration files
├── database/            # Migrations and seeders
└── modules/             # Feature modules
    └── user/            # User module (example)
```

## Quick Start

### 1. Install Dependencies

```bash
yarn install
```

### 2. Environment Configuration

```bash
cp .env.example .env
# Update database credentials in .env
```

### 3. Database Setup

```bash
# Create database
createdb terra_core

# Run migrations
yarn migration:create --initial
yarn migration:up

# Seed data (optional)
yarn seeder:run
```

### 4. Run the Application

```bash
# development
yarn start:dev

# production mode
yarn build
yarn start:prod
```

Application will be available at `http://localhost:3000`

## Database Commands

### Migrations
```bash
yarn migration:create      # Create new migration
yarn migration:up          # Run pending migrations
yarn migration:down        # Rollback last migration
yarn migration:pending     # List pending migrations
```

### Schema Management
```bash
yarn schema:create         # Create schema from entities
yarn schema:update         # Update schema (dev only)
yarn schema:fresh          # Drop and recreate schema
```

### Seeders
```bash
yarn seeder:run           # Run database seeders
```

## API Endpoints

### Users
- `POST /users` - Create user
- `GET /users` - Get all users
- `GET /users/:id` - Get user by ID
- `PATCH /users/:id` - Update user
- `DELETE /users/:id` - Delete user (soft delete)
- `POST /users/:id/verify-email` - Verify user email
- `GET /users/active/list` - Get active users

## Run Tests

```bash
# unit tests
yarn test

# e2e tests
yarn test:e2e

# test coverage
yarn test:cov
```

## Documentation

- **[ARCHITECTURE.md](./ARCHITECTURE.md)** - Detailed architecture documentation
- **[GETTING_STARTED.md](./GETTING_STARTED.md)** - Complete getting started guide
- **[LOGGING.md](./LOGGING.md)** - Comprehensive logging documentation

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ yarn install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
