# 🚀 Deployment Guide

Aura-Free-Gateway is designed to be flexible and easy to deploy. We offer three primary ways to run the ecosystem depending on your needs.

## 📋 Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose.
- [Node.js](https://nodejs.org/) >= 22 and [pnpm](https://pnpm.io/) >= 9.

---

## 🏗️ Deployment Options

### 1. Full Docker Stack (Recommended for Production/Quick Start)
This mode builds and runs everything (API, Dashboard, Postgres, Redis) in isolated containers.

- **Ideal for**: Direct use, production-like environments, testing without local dependencies.
- **Commands**:
  ```bash
  ./start-docker-stack.sh
  ```
- **Result**:
  - API: `http://localhost:3000`
  - Dashboard: `http://localhost:4321`

### 2. Hybrid Mode (Recommended for Developers)
Runs Postgres and Redis in Docker containers, but runs the API and Dashboard locally using `pnpm run dev`. This allows for fast hot-reloading while keeping the infrastructure portable.

- **Ideal for**: Developing new features, debugging providers.
- **Commands**:
  ```bash
  ./start-hybrid-aura.sh
  ```
- **Result**:
  - API: `http://localhost:3000` (Local process)
  - Dashboard: `http://localhost:4321` (Local process)
  - Database: `localhost:5432` (Docker)
  - Redis: `localhost:6379` (Docker)

### 3. External Infrastructure (Manual Control)
Assumes you already have a running Postgres and Redis (either locally or managed). This script only starts the applications.

- **Ideal for**: Deploying to platforms with managed databases (RDS, Upstash, etc.).
- **Commands**:
  ```bash
  ./start-apps.sh
  ```

---

## 🛠️ Configuration

Configure your environment by duplicating the `.env-example` files in each package or creating a root `.env`.

### Key Variables
Consulta el detalle completo en [docs/deployment/environment-variables.md](docs/deployment/environment-variables.md).

---

## 🛑 Stopping the Services

- **For Local/Hybrid Apps**:
  ```bash
  ./stop-apps.sh
  ```
- **For Docker Containers**:
  ```bash
  docker-compose down
  ```

---

## 🔐 Initial Setup

Upon the first launch:
1. The system will automatically run Prisma migrations.
2. Initial seed data (default models like `gpt-5-nano`, `gemini-3-flash-preview`, `llama-3.3-70b-versatile`) will be created.
3. Access the dashboard at `http://localhost:4321` and log in with your configured `ROOT_EMAIL`.

## ✅ Deployment Checklist (DB)

1. Run Prisma migrations.
2. Check if core data exists (root user + initial models).
3. If missing, run the seed.
