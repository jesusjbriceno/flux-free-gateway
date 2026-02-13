# Flux Gate: Agent Guidelines

This file provides context and instructions for AI agents working on this project. It is updated periodically to reflect the project's evolution.

## 🌌 Project Overview
Flux Gate is a model rotation system (OpenAI-compatible) designed to maximize free-tier usage across multiple providers (OpenAI, Anthropic, Gemini, Groq, etc.).

## 🛠️ Architecture
- **Monorepo**: Managed with pnpm Workspaces.
  - `packages/api`: Hono backend with Prisma (PostgreSQL).
  - `packages/dashboard`: Astro frontend with React & Tailwind CSS v4.
- **API Documentation**: A static OpenAPI 3.0 document is available at `context/openapi.json`.
- **Database**: Prisma handles schema and migrations. Check `packages/api/prisma/schema.prisma`.
- **Security**: 
  - Google OAuth 2.0 integration.
  - Whitelist-based access controlled by the `User` table (Role: ROOT, ADMIN, APP).
  - `ROOT_EMAIL` in `.env` auto-whitelists the first admin.
- **Provider Strategy**: Implementation of the Strategy pattern in `packages/api/src/strategies/`.
  - Integration via Vercel AI SDK (`ai` package).
- **i18n**: Supported languages (ES, EN, IT, FR, PT, DE) managed in `packages/dashboard/src/i18n/`.

## 🤖 Agent Instructions

### Development Workflow
1. **Context First**: Always check `context/openapi.json` for API structure and `schema.prisma` for data models.
2. **Startup**: Use `./start-hybrid-flux.sh` or `pnpm run dev` in both package directories.
3. **Database Changes**: Run `pnpm run prisma:migrate` in `packages/api` after schema changes.
4. **Environment**: Ensure `.env` is configured (see `.env.example`).
5. **Versioning Policy**: When committing to `develop` or `main` branches, you MUST increase the version number in all relevant `package.json` files (root, `packages/api`, `packages/dashboard`) following Semantic Versioning (SemVer) principles.

### Coding Standards
- **Git Flow**: Follow standard Git Flow. New features go to `feature/` branches, then merged into `develop`.
- **Imports**: Use explicit `.ts` or `.tsx` extensions in imports to remain compatible with native Node.js runners.
- **Styling**: Tailwind CSS v4 is mandatory. Aim for "vibrant, premium, and dynamic" designs. Avoid default/plain looks.
- **I18n**: Never hardcode UI strings. Use the translations system in `packages/dashboard/src/i18n/`.
- **Type Safety**: Leverage Zod and `@hono/zod-validator` for API validation.

### 🧪 Testing & Verification
- **Unit Tests**: Place `*.test.ts` next to the source files.
- **Execution**: Run with `pnpm run test` or `node --import tsx --test path/to/test.ts`.
- **Manual Check**: Verify dashboard changes on `http://localhost:4321` and API on `http://localhost:3000`.

## 🗺️ Roadmap Status
- [x] Basic Model Rotation (Strategy Pattern)
- [x] Google OAuth & Whitelist
- [x] Admin Dashboard (Unified Table UI & Management)
- [x] Technical Documentation Overhaul (Implementer-focused)
- [x] API Documentation (OpenAPI 3.0)
- [x] PostgreSQL Naming Convention (snake_case)
- [ ] Usage Analytics & Quotas (Priority)
- [ ] OpenAI-compatible endpoint for external apps (Planned)

Refer to the current `task.md` in the brain directory for active tasks.
