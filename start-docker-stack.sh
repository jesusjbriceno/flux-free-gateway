#!/bin/bash

# Aura-Free-Gateway Full Docker Stack Startup Script
# Usage: ./start-docker-stack.sh

# Colors for better output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}🌌 Starting Aura-Free-Gateway as a Docker Stack...${NC}"

# 1. Check Docker status
if ! docker info > /dev/null 2>&1; then
    echo -e "${RED}❌ Docker is not running. Please start Docker and try again.${NC}"
    exit 1
fi

# 2. Build and Start Services
echo -e "${YELLOW}🐳 Orchestrating containers (Postgres, Redis, API, Dashboard)...${NC}"
docker-compose up --build -d

# 3. Wait for API to be ready
echo -e "${YELLOW}⏳ Waiting for API to be operational...${NC}"
(
    MAX_RETRIES=30
    RETRY_COUNT=0
    until $(curl -s http://localhost:3000/health | grep -q '"status":"ok"'); do
        RETRY_COUNT=$((RETRY_COUNT+1))
        if [ $RETRY_COUNT -ge $MAX_RETRIES ]; then
            echo -e "${RED}❌ API failed to start in time. Check 'docker-compose logs api' for details.${NC}"
            exit 1
        fi
        echo -n "."
        sleep 3
    done
    echo -e "\n${GREEN}✨ Aura Stack is fully operational!${NC}"
    echo -e "${BLUE}💡 Dashboard: http://localhost:4321${NC}"
    echo -e "${BLUE}💡 API: http://localhost:3000${NC}"
)
