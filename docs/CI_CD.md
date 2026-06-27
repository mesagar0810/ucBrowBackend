# CI/CD Documentation

Comprehensive guide to the Continuous Integration and Continuous Deployment pipeline for UC Core.

## Table of Contents

- [Overview](#overview)
- [GitHub Actions Workflow](#github-actions-workflow)
- [Build Process](#build-process)
- [Deployment Process](#deployment-process)
- [Environment Setup](#environment-setup)
- [Secrets Configuration](#secrets-configuration)
- [Infrastructure](#infrastructure)
- [Monitoring & Rollback](#monitoring--rollback)
- [Troubleshooting](#troubleshooting)
- [Best Practices](#best-practices)

## Overview

UC Core uses **GitHub Actions** for automated CI/CD with the following workflow:

1. **Build**: Docker image built and pushed to GitHub Container Registry
2. **Deploy**: Application deployed to AWS EC2 via AWS Systems Manager
3. **Verify**: Health checks and verification performed

### Workflow Triggers

- **Push to main/master**: Full build and deploy

> **Note:** Pull requests do NOT trigger the workflow. Only direct pushes to `main` or `master` branches trigger builds and deployments.

### Deployment Target

- **Platform**: AWS EC2
- **Orchestration**: Docker Compose
- **Registry**: GitHub Container Registry (ghcr.io)
- **Deployment Method**: AWS Systems Manager (SSM)

## GitHub Actions Workflow

### Workflow File

Location: `.github/workflows/deploy.yml`

### Jobs Overview

```
┌─────────────────┐
│ Build & Push    │
│ - Checkout code │
│ - Build image   │
│ - Push to GHCR  │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Deploy (main)   │
│ - Copy files    │
│ - Pull images   │
│ - Run containers│
│ - Migrations    │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Verify          │
│ - Health checks │
│ - Container     │
│   status        │
└─────────────────┘
```

### Job 1: Build and Push

**Purpose**: Build Docker image and push to container registry

**Steps**:

1. **Checkout Code**
   ```yaml
   - uses: actions/checkout@v4
   ```

2. **Set up Docker Buildx**
   ```yaml
   - uses: docker/setup-buildx-action@v3
   ```
   Enables multi-platform builds and caching

3. **Login to Container Registry**
   ```yaml
   - uses: docker/login-action@v3
     with:
       registry: ghcr.io
       username: ${{ github.actor }}
       password: ${{ secrets.GITHUB_TOKEN }}
   ```

4. **Extract Metadata**
   ```yaml
   - uses: docker/metadata-action@v5
   ```
   Generates tags:
   - Branch name (e.g., `main`)
   - PR number (e.g., `pr-123`)
   - Git SHA (e.g., `main-abc1234`)
   - `latest` (for default branch)

5. **Build and Push Image**
   ```yaml
   - uses: docker/build-push-action@v5
     with:
       context: .
       push: true
       cache-from: type=gha
       cache-to: type=gha,mode=max
   ```

**Benefits**:
- ✅ Layer caching for faster builds
- ✅ Multi-stage builds for smaller images
- ✅ Automatic tagging
- ✅ Parallel builds

### Job 2: Deploy

**Purpose**: Deploy application to AWS EC2

**Condition**: Only runs on push to `main` or `master` branch

**Steps**:

1. **Configure AWS Credentials**
   ```yaml
   - uses: aws-actions/configure-aws-credentials@v4
     with:
       aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
       aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
       aws-region: ${{ secrets.AWS_REGION }}
   ```

2. **Create .env.production File**

   Generates environment file with all required variables from GitHub secrets:
   ```bash
   NODE_ENV=production
   PORT=3000
   DB_NAME=...
   JWT_SECRET=...
   AWS_S3_BUCKET=...
   ```

3. **Copy Files to EC2 via SSM**

   - Creates tarball of `docker-compose.yml` and `.env`
   - Encodes to base64
   - Sends via AWS SSM to EC2
   - Extracts files on EC2

4. **Deploy to EC2**

   Executes deployment commands via SSM:
   ```bash
   cd /home/ubuntu/workspace/uc-core
   docker-compose down
   docker login ghcr.io
   docker-compose pull
   docker-compose up -d
   docker-compose exec backend yarn migration:up
   ```

5. **Verify Deployment**

   - Checks container status
   - Performs health checks
   - Verifies environment variables
   - Checks database connection

## Build Process

### Dockerfile

Multi-stage build for optimized production images:

```dockerfile
# Stage 1: Builder
FROM node:20-alpine AS builder
WORKDIR /app
COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile
COPY . .
RUN yarn build

# Stage 2: Production
FROM node:20-alpine
WORKDIR /app
COPY package.json yarn.lock ./
RUN yarn install --production --frozen-lockfile
COPY --from=builder /app/dist ./dist
CMD ["node", "dist/main"]
```

**Benefits**:
- **Smaller images**: Production image only contains runtime dependencies
- **Faster builds**: Layer caching optimizes rebuild times
- **Security**: No dev dependencies in production

### Build Optimization

1. **Layer Caching**
   - Package installation cached separately from source code
   - GitHub Actions cache speeds up builds

2. **Build Arguments**
   ```bash
   --build-arg NODE_ENV=production
   ```

3. **Cache Configuration**
   ```yaml
   cache-from: type=gha
   cache-to: type=gha,mode=max
   ```

### Image Tags

Images are tagged with:
- `ghcr.io/org/uc-core-backend:main` (branch)
- `ghcr.io/org/uc-core-backend:pr-123` (PR)
- `ghcr.io/org/uc-core-backend:main-abc1234` (SHA)
- `ghcr.io/org/uc-core-backend:latest` (default branch)

## Deployment Process

### Pre-Deployment

1. **Stop Existing Containers**
   ```bash
   docker-compose down
   ```

2. **Clean Up Old Images**
   ```bash
   docker image prune -f
   ```

3. **Login to Registry**
   ```bash
   echo "$TOKEN" | docker login ghcr.io -u $USER --password-stdin
   ```

### Deployment

1. **Pull Latest Images**
   ```bash
   docker-compose pull
   ```

2. **Start Services**
   ```bash
   docker-compose up -d
   ```

3. **Wait for Initialization**
   ```bash
   sleep 45
   ```

### Post-Deployment

1. **Run Database Migrations**
   ```bash
   docker-compose exec -T backend yarn migration:up
   ```

2. **Health Checks**
   ```bash
   curl -f http://localhost:3000/health
   ```

3. **Verify Containers**
   ```bash
   docker-compose ps
   ```

### Deployment Flow

```
┌──────────────────┐
│ Stop containers  │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Pull new images  │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Start containers │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Run migrations   │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Health checks    │
└──────────────────┘
```

## Environment Setup

### AWS EC2 Setup

#### 1. Launch EC2 Instance

```bash
# Amazon Linux 2 or Ubuntu 22.04
# Instance type: t3.medium or larger
# Storage: 30GB+ SSD
```

#### 2. Install Dependencies

```bash
# Update system
sudo yum update -y  # Amazon Linux
# or
sudo apt update && sudo apt upgrade -y  # Ubuntu

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker ubuntu

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Verify installations
docker --version
docker-compose --version
```

#### 3. Create Workspace

```bash
mkdir -p /home/ubuntu/workspace/uc-core
cd /home/ubuntu/workspace/uc-core
```

#### 4. Configure SSM Agent

SSM Agent is pre-installed on Amazon Linux 2 and Ubuntu AMIs.

Verify:
```bash
sudo systemctl status amazon-ssm-agent
```

If not installed:
```bash
sudo snap install amazon-ssm-agent --classic
sudo snap start amazon-ssm-agent
```

#### 5. IAM Role

Attach IAM role to EC2 with policies:
- `AmazonSSMManagedInstanceCore` (for SSM access)
- `AmazonEC2ContainerRegistryReadOnly` (if using ECR)

### GitHub Container Registry

#### 1. Enable GitHub Packages

No additional setup required - included with GitHub.

#### 2. Permissions

Workflow has permission to write packages:
```yaml
permissions:
  contents: read
  packages: write
```

### Database Setup

#### Option 1: Managed PostgreSQL (RDS)

```bash
# AWS RDS PostgreSQL with PostGIS
# Instance: db.t3.medium
# Storage: 100GB SSD
# Enable automated backups
# Enable Multi-AZ for production
```

#### Option 2: Docker PostgreSQL

Included in `docker-compose.yml`:
```yaml
postgres:
  image: postgis/postgis:16-3.4-alpine
  volumes:
    - postgres_data:/var/lib/postgresql/data
```

## Secrets Configuration

### Required GitHub Secrets

Navigate to: `Settings` → `Secrets and variables` → `Actions`

#### AWS Configuration

| Secret | Description | Example |
|--------|-------------|---------|
| `AWS_ACCESS_KEY_ID` | AWS access key | `AKIAIOSFODNN7EXAMPLE` |
| `AWS_SECRET_ACCESS_KEY` | AWS secret key | `wJalrXUtnFEMI/K7MDENG...` |
| `AWS_REGION` | AWS region | `us-east-1` |
| `EC2_INSTANCE_ID` | EC2 instance ID | `i-0123456789abcdef0` |
| `AWS_S3_BUCKET` | S3 bucket name | `uc-core-production` |

#### Database Configuration

| Secret | Description | Example |
|--------|-------------|---------|
| `DB_HOST` | Database host | `prod-db.abc123.us-east-1.rds.amazonaws.com` |
| `DB_NAME` | Database name | `uc_core_prod` |
| `DB_USER` | Database user | `uc_core_user` |
| `DB_PASSWORD` | Database password | `strong-secure-password` |

#### JWT Configuration

| Secret | Description | Example |
|--------|-------------|---------|
| `JWT_SECRET` | Legacy JWT secret | `your-super-secret-jwt-key-32-chars-min` |
| `JWT_ACCESS_SECRET` | Access token secret | `access-token-secret-32-characters-minimum` |
| `JWT_REFRESH_SECRET` | Refresh token secret | `refresh-token-secret-32-characters-minimum` |
| `JWT_EXPIRES_IN` | Access token TTL | `1d` |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token TTL | `7d` |

#### Redis Configuration

| Secret | Description | Example |
|--------|-------------|---------|
| `REDIS_HOST` | Redis host | `redis.example.com` |
| `REDIS_PORT` | Redis port | `6379` |
| `REDIS_USERNAME` | Redis username | `default` |
| `REDIS_PASSWORD` | Redis password | `your-redis-password` |
| `REDIS_TLS` | Enable TLS | `true` |

### Creating AWS Access Keys

1. Go to AWS IAM Console
2. Create user: `github-actions-deploy`
3. Attach policies:
   - `AmazonEC2FullAccess` (or custom policy)
   - `AmazonSSMFullAccess`
   - `AmazonS3FullAccess` (for S3 access)
4. Create access key
5. Copy to GitHub Secrets

### Security Best Practices

- ✅ Use separate AWS users for CI/CD
- ✅ Apply least privilege principle
- ✅ Rotate secrets regularly
- ✅ Use different secrets for dev/staging/prod
- ✅ Never log secrets in workflow output
- ✅ Enable secret scanning on repository

## Infrastructure

### Architecture Diagram

```
┌─────────────────┐
│ GitHub Actions  │
│   (CI/CD)       │
└────────┬────────┘
         │
         │ (SSM)
         ▼
┌─────────────────────────────────┐
│     AWS EC2 Instance            │
│  ┌──────────────────────────┐   │
│  │  Docker Compose          │   │
│  │  ┌────────────────────┐  │   │
│  │  │  Backend (NestJS)  │  │   │
│  │  │  Port: 3000        │  │   │
│  │  └────────────────────┘  │   │
│  │  ┌────────────────────┐  │   │
│  │  │  PostgreSQL +      │  │   │
│  │  │  PostGIS           │  │   │
│  │  │  Port: 5432        │  │   │
│  │  └────────────────────┘  │   │
│  │  ┌────────────────────┐  │   │
│  │  │  Redis             │  │   │
│  │  │  Port: 6379        │  │   │
│  │  └────────────────────┘  │   │
│  └──────────────────────────┘   │
└─────────────────────────────────┘
         │
         │
         ▼
┌─────────────────┐
│   AWS S3        │
│ (File Storage)  │
└─────────────────┘
```

### Docker Compose Services

```yaml
version: '3.8'

services:
  postgres:
    image: postgis/postgis:16-3.4-alpine
    volumes:
      - postgres_data:/var/lib/postgresql/data
    environment:
      POSTGRES_DB: ${DB_NAME}
      POSTGRES_USER: ${DB_USER}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    ports:
      - "5432:5432"

  redis:
    image: redis:7-alpine
    command: redis-server --appendonly yes
    volumes:
      - redis_data:/data
    ports:
      - "6379:6379"

  backend:
    image: ghcr.io/${GITHUB_REPOSITORY}/uc-core-backend:${IMAGE_TAG:-latest}
    depends_on:
      - postgres
      - redis
    env_file:
      - .env
    ports:
      - "3000:3000"
    restart: unless-stopped

volumes:
  postgres_data:
  redis_data:
```

### Network Configuration

- **Backend Port**: 3000 (mapped to host)
- **Database Port**: 5432 (mapped to host)
- **Redis Port**: 6379 (mapped to host)
- **Security Group**: Allow inbound on ports 3000, 5432, 6379 (restrict to necessary IPs)

### SSL/TLS (Production)

Use reverse proxy (nginx) for HTTPS:

```nginx
server {
    listen 443 ssl;
    server_name api.uc-core.com;

    ssl_certificate /etc/ssl/certs/cert.pem;
    ssl_certificate_key /etc/ssl/private/key.pem;

    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## Monitoring & Rollback

### Health Monitoring

#### Application Health

```bash
# Health check endpoint
curl http://localhost:3000/health

# Expected response
{
  "status": "ok",
  "timestamp": "2024-03-15T10:30:00.000Z"
}
```

#### Container Health

```bash
# Check container status
docker-compose ps

# Check logs
docker-compose logs -f backend

# Check resource usage
docker stats
```

#### Database Health

```bash
# Check PostgreSQL
docker-compose exec postgres pg_isready

# Check connections
docker-compose exec postgres psql -U $DB_USER -d $DB_NAME -c "SELECT count(*) FROM pg_stat_activity;"
```

### Rollback Procedure

#### Option 1: Rollback to Previous Image

```bash
# SSH to EC2
ssh ubuntu@ec2-instance

# Edit .env to use previous image tag
cd /home/ubuntu/workspace/uc-core
nano .env

# Change IMAGE_TAG to previous version
IMAGE_TAG=main-abc1234  # previous SHA

# Restart services
docker-compose down
docker-compose pull
docker-compose up -d
```

#### Option 2: Revert Code and Redeploy

```bash
# Revert commit on GitHub
git revert <commit-sha>
git push origin main

# Automatic redeployment triggers
```

#### Option 3: Manual Rollback

```bash
# SSH to EC2
cd /home/ubuntu/workspace/uc-core

# Use specific image tag
docker-compose down
docker pull ghcr.io/org/uc-core-backend:main-previous-sha
docker tag ghcr.io/org/uc-core-backend:main-previous-sha ghcr.io/org/uc-core-backend:latest
docker-compose up -d
```

### Monitoring Tools

Recommended for production:

- **Application Monitoring**: DataDog, New Relic
- **Log Aggregation**: CloudWatch Logs, ELK Stack
- **Uptime Monitoring**: Pingdom, UptimeRobot
- **Error Tracking**: Sentry
- **Infrastructure**: CloudWatch, Prometheus + Grafana

## Troubleshooting

### Common Issues

#### 1. Build Fails

**Error**: Docker build fails

**Solutions**:
- Check Dockerfile syntax
- Verify package.json dependencies
- Review build logs in GitHub Actions
- Test build locally: `docker build -t test .`

#### 2. SSM Command Fails

**Error**: Cannot connect to EC2 via SSM

**Solutions**:
- Verify SSM agent is running: `sudo systemctl status amazon-ssm-agent`
- Check IAM role attached to EC2
- Verify instance appears in Systems Manager → Fleet Manager
- Check AWS credentials in GitHub Secrets

#### 3. Container Won't Start

**Error**: Container exits immediately

**Solutions**:
```bash
# Check logs
docker-compose logs backend

# Check environment variables
docker-compose exec backend env

# Verify .env file exists
ls -la /home/ubuntu/workspace/uc-core/.env

# Test database connection
docker-compose exec backend yarn migration:up
```

#### 4. Health Check Fails

**Error**: Health endpoint returns 503 or times out

**Solutions**:
- Check container status: `docker-compose ps`
- Review logs: `docker-compose logs backend`
- Verify port mapping: `docker-compose ps`
- Test locally: `curl localhost:3000/health`

#### 5. Database Migration Fails

**Error**: Migration command fails

**Solutions**:
```bash
# Check database is accessible
docker-compose exec backend yarn migration:pending

# Check migration files
ls -la src/database/migrations/

# Run migrations manually
docker-compose exec backend yarn migration:up

# Rollback if needed
docker-compose exec backend yarn migration:down
```

### Debugging Workflow

1. **Check GitHub Actions Logs**
   - Navigate to Actions tab
   - Click on failed workflow
   - Expand failed step
   - Review error messages

2. **Check EC2 Logs**
   ```bash
   # SSM command output in CloudWatch Logs
   # Or SSH to instance
   ssh ubuntu@ec2-instance
   docker-compose logs -f
   ```

3. **Verify Environment**
   ```bash
   # Check .env file
   cat /home/ubuntu/workspace/uc-core/.env

   # Check container environment
   docker-compose exec backend env | grep DB_
   ```

## Best Practices

### CI/CD Best Practices

1. **Version Control**
   - Tag releases: `v1.0.0`, `v1.1.0`
   - Use semantic versioning
   - Maintain changelog

2. **Testing Before Deploy**
   - Run unit tests in CI
   - Run E2E tests
   - Code quality checks (linting)

3. **Zero-Downtime Deployment**
   - Use blue-green deployment
   - Implement health checks
   - Gradual rollout for large changes

4. **Secrets Management**
   - Rotate secrets regularly
   - Use different secrets per environment
   - Never commit secrets to code

5. **Monitoring**
   - Set up alerts for failures
   - Monitor deployment metrics
   - Log all deployment events

### Security Best Practices

1. **Minimize Permissions**
   - Use least privilege IAM roles
   - Restrict GitHub Actions permissions

2. **Secure Communication**
   - Use HTTPS for all traffic
   - Enable SSL for database connections
   - Encrypt data at rest

3. **Audit Logging**
   - Log all deployments
   - Track who deployed what and when
   - Retain logs for compliance

4. **Vulnerability Scanning**
   - Scan Docker images for vulnerabilities
   - Keep dependencies updated
   - Use Dependabot for updates

### Performance Best Practices

1. **Optimize Docker Images**
   - Use multi-stage builds
   - Minimize layers
   - Use alpine base images

2. **Cache Effectively**
   - Use GitHub Actions cache
   - Implement layer caching
   - Cache dependencies

3. **Parallel Execution**
   - Run independent jobs in parallel
   - Optimize build times

## Summary

UC Core's CI/CD pipeline provides:

- ✅ **Automated builds** with Docker multi-stage builds
- ✅ **Container registry** via GitHub Container Registry
- ✅ **Automated deployment** to AWS EC2 via SSM
- ✅ **Health verification** and rollback capabilities
- ✅ **Zero-downtime deployment** with docker-compose
- ✅ **Secure secrets management** with GitHub Secrets
- ✅ **Production-ready** infrastructure on AWS

For updates or issues, refer to:
- [Development Guidelines](./DEVELOPMENT.md)
- [Usage Guide](./USAGE.md)
- [Project Structure](./PROJECT_STRUCTURE.md)
