#!/bin/bash

# Aura-Free-Gateway Shutdown Script
# Usage: ./stop-aura.sh

# Colors for better output
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}🌌 Stopping Aura-Free-Gateway Ecosystem...${NC}"

# 1. Stop Docker Services
echo -e "${YELLOW}🐳 Stopping Docker containers...${NC}"
docker-compose down

# 2. Release Ports (find and kill processes)
# Load environment variables from root .env if it exists
if [ -f .env ]; then
    while IFS='=' read -r key value || [ -n "$key" ]; do
        key=$(echo "$key" | sed 's/[[:space:]]*#.*//')
        if [[ -z "$key" || "$key" =~ ^# ]]; then continue; fi
        value=$(echo "$value" | sed 's/[[:space:]]*#.*//' | xargs)
        export "$key=$value"
    done < .env
fi

API_PORT_TO_CLEAN=${API_PORT:-3000}
DASHBOARD_PORT_TO_CLEAN=4321

echo -e "${YELLOW}🧹 Cleaning up processes on ports $API_PORT_TO_CLEAN and $DASHBOARD_PORT_TO_CLEAN...${NC}"

# Function to kill process on port
kill_port() {
    local port=$1
    local pids=""
    
    echo -e "${YELLOW}🔍 Checking port $port...${NC}"

    if command -v lsof >/dev/null 2>&1; then
        pids=$(lsof -t -i:$port)
    elif command -v netstat >/dev/null 2>&1; then
        # Windows/MINGW: find the PID from netstat output
        # Use a more flexible grep to catch different address formats
        pids=$(netstat -ano | grep LISTENING | grep ":$port" | awk '{print $NF}' | sort -u)
    fi

    if [ -n "$pids" ]; then
        for p in $pids; do
            if [ "$p" != "0" ]; then
                echo -e "${YELLOW}Killing process $p on port $port...${NC}"
                if command -v taskkill >/dev/null 2>&1; then
                    # Force kill process and its children on Windows
                    taskkill //F //PID $p //T >/dev/null 2>&1 || true
                else
                    kill -9 $p 2>/dev/null || true
                fi
            fi
        done
    else
        echo -e "${GREEN}Port $port is already free.${NC}"
    fi
}

kill_port $API_PORT_TO_CLEAN
kill_port $DASHBOARD_PORT_TO_CLEAN

echo -e "${GREEN}✅ All services have been stopped and ports released.${NC}"
