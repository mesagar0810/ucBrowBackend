#!/bin/bash

###############################################################################
# Rollback Script for Blue-Green Deployment
# 
# This script quickly rolls back to the previous environment
###############################################################################

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

main() {
    log_info "=========================================="
    log_info "Starting Rollback"
    log_info "=========================================="
    echo ""
    
    # Detect current active from nginx.conf proxy_pass line
    log_info "Detecting current active environment..."
    if grep "proxy_pass" nginx.conf | grep -q "backend_blue"; then
        CURRENT="backend-blue"
        ROLLBACK_TO="backend-green"
        ROLLBACK_UPSTREAM="backend_green"
    else
        CURRENT="backend-green"
        ROLLBACK_TO="backend-blue"
        ROLLBACK_UPSTREAM="backend_blue"
    fi
    
    log_info "Current: $CURRENT"
    log_info "Rolling back to: $ROLLBACK_TO"
    echo ""
    
    # Check if rollback target is running
    if ! docker-compose ps -q "$ROLLBACK_TO" | grep -q .; then
        log_error "$ROLLBACK_TO is not running. Starting it..."
        docker-compose up -d "$ROLLBACK_TO"
        sleep 10
    fi
    
    # Swap nginx config (instant reload)
    log_info "Switching nginx to $ROLLBACK_TO..."
    
    # Use conditional replacement to avoid corruption
    if [ "$ROLLBACK_UPSTREAM" = "backend_blue" ]; then
        sed -i.bak 's|proxy_pass http://backend_green;|proxy_pass http://backend_blue;|' nginx.conf
    else
        sed -i.bak 's|proxy_pass http://backend_blue;|proxy_pass http://backend_green;|' nginx.conf
    fi
    
    # Copy and reload (zero downtime)
    docker cp nginx.conf uc-core-nginx:/etc/nginx/nginx.conf
    docker exec uc-core-nginx nginx -s reload
    sleep 2
    log_success "Traffic switched to $ROLLBACK_TO"
    echo ""
    
    # Verify
    if curl -sf http://localhost:3000/ > /dev/null 2>&1; then
        log_success "Rollback successful!"
    else
        log_error "Verification failed"
        exit 1
    fi
    
    echo ""
    docker-compose ps
}

main "$@"
