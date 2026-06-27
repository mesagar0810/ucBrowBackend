#!/bin/bash

###############################################################################
# ONE-TIME Migration: Old Single Backend → Blue-Green Setup
# 
# Run this script ONCE on the server to migrate from old deployment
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
    log_info "Migrating to Blue-Green Deployment"
    log_info "=========================================="
    echo ""
    
    # Check if old backend exists
    if docker ps | grep -q "uc-core-backend"; then
        log_info "Found old backend - will migrate"
        HAS_OLD=true
    else
        log_info "No old backend - fresh setup"
        HAS_OLD=false
    fi
    echo ""
    
    # Start backend-green
    log_info "Starting backend-green..."
    docker-compose up -d backend-green
    sleep 15
    
    # Wait for health
    log_info "Waiting for backend-green..."
    max_attempts=30
    for i in $(seq 1 $max_attempts); do
        if docker-compose ps backend-green | grep -q "healthy"; then
            log_success "backend-green is healthy"
            break
        fi
        echo -n "."
        sleep 2
    done
    echo ""
    
    # Stop old backend FIRST to free port 3000
    if [ "$HAS_OLD" = true ]; then
        log_info "Stopping old backend to free port 3000..."
        docker stop uc-core-backend || true
        docker rm uc-core-backend || true
        log_success "Old backend stopped"
    fi
    echo ""
    
    # Now start nginx (port 3000 is free)
    log_info "Starting nginx..."
    docker-compose up -d nginx
    sleep 5
    log_success "nginx started"
    echo ""
    
    # Start backend-blue
    log_info "Starting backend-blue..."
    docker-compose up -d backend-blue
    echo ""
    
    # Verify
    if curl -sf http://localhost:3000/ > /dev/null 2>&1; then
        log_success "Migration successful!"
        log_info "Both blue and green are running"
        log_info "nginx is routing to green"
        log_info "Future deployments will use deploy-blue-green.sh"
    else
        log_error "Verification failed"
        exit 1
    fi
    echo ""
    
    docker-compose ps
}

main "$@"
