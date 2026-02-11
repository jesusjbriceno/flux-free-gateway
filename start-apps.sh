#!/bin/bash

# Aura-Free-Gateway Unified Startup Script
# Usage: ./start-aura.sh

# Load environment variables from root .env if it exists
if [ -f .env ]; then
    # Read .env file, ignore comments and empty lines, and export variables
    while IFS='=' read -r key value || [ -n "$key" ]; do
        # Strip comments starting with #
        key=$(echo "$key" | sed 's/[[:space:]]*#.*//')
        # Ignore empty keys or full comments
        if [[ -z "$key" || "$key" =~ ^# ]]; then continue; fi
        # Strip potential trailing comments from value
        value=$(echo "$value" | sed 's/[[:space:]]*#.*//' | xargs)
        export "$key=$value"
    done < .env
fi

# Colors for better output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}🌌 Starting Aura-Free-Gateway Ecosystem...${NC}"

# 1. Wait for Database to be ready
echo -e "${YELLOW}🗄️  Verifying database connection...${NC}"
MAX_RETRIES=10
RETRY_COUNT=0
until npx prisma db pull --print > /dev/null 2>&1 || [ $RETRY_COUNT -eq $MAX_RETRIES ]; do
    echo -n "."
    RETRY_COUNT=$((RETRY_COUNT+1))
    sleep 3
done

if [ $RETRY_COUNT -eq $MAX_RETRIES ]; then
    echo -e "\n${RED}❌ Could not connect to database. Please check your DATABASE_URL in .env${NC}"
    exit 1
fi
echo -e "\n${GREEN}✅ Database connection established!${NC}"

# 2. Database Setup (Prisma)
echo -e "${YELLOW}🗄️  Verifying database state...${NC}"
cd packages/api

# Check if migrations/push are needed by checking a table (e.g., User)
# We use prisma db pull or similar to check connection and schema
if ! npx prisma db pull --print > /dev/null 2>&1; then
    echo -e "${YELLOW}🔄 Database schema not found. Pushing schema...${NC}"
    npx prisma db push
    echo -e "${YELLOW}🌱 Seeding initial data...${NC}"
    pnpm run prisma:seed
else
    # Check if we have at least one user (the root)
    USER_COUNT=$(npx prisma user count 2>/dev/null || echo "0")
    if [ "$USER_COUNT" -eq "0" ]; then
        echo -e "${YELLOW}🌱 Database is empty. Seeding initial data...${NC}"
        pnpm run prisma:seed
    fi
fi

cd ../..

# 3. Start Applications
echo -e "${GREEN}🚀 All systems go! Starting API and Dashboard...${NC}"
echo -e "${BLUE}💡 Tip: Dashboard will be at http://localhost:4321${NC}"
echo -e "${BLUE}💡 Tip: API will be at http://localhost:3000${NC}"
echo -e "${YELLOW}🌐 Health check will be available at http://localhost:${API_PORT:-3000}/health${NC}"

# Background check for when the API is ready
(
    MAX_RETRIES=20
    RETRY_COUNT=0
    # Wait a bit for the server to start
    sleep 5
    until $(curl -s http://localhost:${API_PORT:-3000}/health | grep -q '"status":"ok"'); do
        RETRY_COUNT=$((RETRY_COUNT+1))
        if [ $RETRY_COUNT -ge $MAX_RETRIES ]; then
            break
        fi
        sleep 3
    done
    if [ $RETRY_COUNT -lt $MAX_RETRIES ]; then
        echo -e "\n${GREEN}✨ System is fully operational!${NC}"
    fi
) &

pnpm run dev
