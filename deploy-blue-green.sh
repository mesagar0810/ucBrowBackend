#!/bin/bash

###############################################################################
# Simple Blue-Green Deployment Script
# 
# How it works:
# 1. Detects which backend nginx is currently routing to (blue or green)
# 2. Deploys to the OTHER backend
# 3. Swaps nginx config to point to new backend
# 4. Rebuilds nginx with new config
# 5. Stops old backend
###############################################################################

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

wait_for_health() {
    local service=$1
    local max_attempts=30
    local attempt=1
    
    log_info "Waiting for $service to be healthy..."
    while [ $attempt -le $max_attempts ]; do
        if docker-compose ps $service | grep -q "healthy"; then
            log_success "$service is healthy"
            return 0
        fi
        echo -n "."
        sleep 2
        attempt=$((attempt + 1))
    done
    
    log_error "$service failed health check"
    return 1
}

main() {
    log_info "=========================================="
    log_info "Blue-Green Deployment"
    log_info "=========================================="
    echo ""
    
    # Step 1: Detect active backend from nginx.conf proxy_pass line
    log_info "Step 1: Detecting active environment..."
    if grep "proxy_pass" nginx.conf | grep -q "backend_blue"; then
        OLD_ENV="backend-blue"
        NEW_ENV="backend-green"
        NEW_UPSTREAM="backend_green"
    else
        OLD_ENV="backend-green"
        NEW_ENV="backend-blue"
        NEW_UPSTREAM="backend_blue"
    fi
    log_info "Current: $OLD_ENV → Deploying to: $NEW_ENV"
    echo ""
    
    # Step 2: Pull images
    log_info "Step 2: Pulling latest images..."
    docker-compose pull $NEW_ENV
    echo ""
    
    # Step 3: Start new environment
    log_info "Step 3: Starting $NEW_ENV..."
    docker-compose up -d $NEW_ENV
    echo ""
    
    # Step 4: Health check
    if ! wait_for_health "$NEW_ENV"; then
        log_error "Deployment failed"
        exit 1
    fi
    echo ""
    
    # Step 5: Run migrations
    log_info "Step 5: Running migrations..."
    docker-compose exec -T $NEW_ENV yarn migration:up || log_info "No migrations"
    echo ""
    
    # Step 6: Swap nginx config (ZERO DOWNTIME)
    log_info "Step 6: Switching nginx to $NEW_ENV..."
    
    # Use conditional replacement to avoid corruption
    if [ "$NEW_UPSTREAM" = "backend_blue" ]; then
        sed -i.bak 's|proxy_pass http://backend_green;|proxy_pass http://backend_blue;|' nginx.conf
    else
        sed -i.bak 's|proxy_pass http://backend_blue;|proxy_pass http://backend_green;|' nginx.conf
    fi
    
    # Copy new config to running nginx container and reload (instant, no downtime!)
    docker cp nginx.conf uc-core-nginx:/etc/nginx/nginx.conf
    docker exec uc-core-nginx nginx -s reload
    sleep 2
    log_success "Traffic switched to $NEW_ENV (zero downtime!)"
    echo ""
    
    # Step 7: Verify
    log_info "Step 7: Verifying..."
    if curl -sf http://localhost:3000/ > /dev/null 2>&1; then
        log_success "Deployment successful!"
    else
        log_error "Verification failed"
        exit 1
    fi
    echo ""
    
    # Step 8: Stop old environment
    # log_info "Step 8: Stopping $OLD_ENV..."
    # docker-compose stop $OLD_ENV
    log_success "Deployment complete!"
    echo ""
    
    docker-compose ps
}

main "$@"
