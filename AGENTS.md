# Aura-Free-Gateway: Agent Guidelines

This file provides context and instructions for AI agents working on this project.

## 🌌 Project Overview
Aura-Free-Gateway is a model rotation system (OpenAI-compatible) designed to maximize free-tier usage across multiple providers.

## 🛠️ Architecture
- **Monorepo**: Managed with Bun Workspaces.
  - `packages/api`: ElysiaJS backend with Prisma.
  - `packages/dashboard`: Astro frontend with React & Tailwind CSS v4.
- **TDD**: Native Node.js test runner (`node --test`).
- **i18n**: Six languages supported (ES, EN, IT, FR, PT, DE).
- **Security**: Google OAuth 2.0 with Whitelist.
- **Provider Strategy**: Implementation of the Strategy pattern in `packages/api/src/strategies/`.
  - Supported: OpenAI, Anthropic, Gemini 3 Flash, Groq, Cerebras, OpenRouter.
  - Integration: Vercel AI SDK (`ai` package).

## 🤖 Agent Instructions

### Development Workflow
1. **Startup**: Use `./start-aura.sh` (Bash) or follow manual steps in `README.md`.
2. **Database**: Managed via Prisma in `packages/api`.
3. **Tests**: Run tests using `bun run test` (if defined) or `node --experimental-strip-types --test path/to/test.ts`.

### Coding Standards
- **File Extensions**: Use explicit `.ts` or `.tsx` in imports when using the native Node.js runner.
- **Styling**: Tailwind CSS v4 (Vanilla CSS logic).
- **I18n**: All UI strings MUST be in `packages/dashboard/src/i18n/ui.ts`. Use `useTranslations` hook.

## 🧪 Testing Environment
- **Unit Tests**: Located alongside source files (`*.test.ts`).
- **Native Execution**: Use `--experimental-strip-types` with Node.js 24+.

## 🗺️ Roadmap Status
Refer to the current `task.md` in the brain directory for active tasks and progress.
