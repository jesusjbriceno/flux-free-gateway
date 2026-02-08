# 🌌 Aura-Free-Gateway

[Versión en Español (España)](file:///d:/WF/ai-agent/README.es.md)

**Aura-Free-Gateway** is a robust ecosystem for managing and consuming AI models in free tiers, based on the model rotation architecture popularized by @midudev.

## 🚀 Features

- **Model Rotation**: Strategy pattern to handle multiple AI providers (OpenAI, Anthropic, Google Gemini, Groq, Cerebras, OpenRouter).
- **Admin Dashboard**: Unified premium table-based UI built with Astro + React + Tailwind CSS v4.
- **Implementer-Focused Docs**: Technical documentation with focus on system extension and integration.
- **Security**: Google OAuth 2.0 with strict @gmail.com whitelist.
- **High Performance**: Powered by Bun, Redis caching, and PostgreSQL.
- **Full Localization**: Support for `es`, `en`, `it`, `fr`, `pt`, `de`.

## 🛠️ Stack

- **Runtime**: Bun
- **Backend**: ElysiaJS, Prisma, Redis
- **Frontend**: Astro, React, Tailwind CSS v4
- **Database**: PostgreSQL

## 📦 Quick Start

1. **Clone the repository**:
   ```bash
   git clone https://github.com/jesusjbriceno/aura-free-gateway.git
   cd aura-free-gateway
   ```

2. **Configure Environment**:
   Duplicate `.env.example` as `.env` in the root and in the `packages/api/` and `packages/dashboard/` directories.

3. **Choose your Deployment Mode**:
   We offer three ways to run Aura. Run `chmod +x *.sh` to ensure scripts are executable.

   - **Option A: Full Docker Stack** (Recommended)
     ```bash
     ./start-docker-stack.sh
     ```
   - **Option B: Hybrid Mode** (For Developers)
     ```bash
     ./start-hybrid-aura.sh
     ```
   - **Option C: External Apps Only** (Standalone)
     ```bash
     ./start-apps.sh
     ```

   *Review the [Full Deployment Guide](file:///d:/WF/ai-agent/docs/deployment.md) for more details.*

## 🧪 Testing & Quality

We follow a **TDD (Test-Driven Development)** approach using the native Node.js test runner.

- **Run all tests**: `bun run test` (or manually via node test runner)
- **Coverage**: Native coverage reports are generated via `node --test --experimental-test-coverage`.

## 📚 Documentation

- [Deployment Guide](file:///d:/WF/ai-agent/docs/deployment.md)
- [Google OAuth Guide](file:///d:/WF/ai-agent/docs/google-oauth.md)
- [Application Authentication Guide](file:///d:/WF/ai-agent/docs/auth-apps.md)
- [Chat API Documentation](file:///d:/WF/ai-agent/docs/chat-api.md)
- [Agent Guide (AGENTS.md)](file:///d:/WF/ai-agent/AGENTS.md)
- [Multi-language Support](file:///d:/WF/ai-agent/packages/dashboard/src/i18n/ui.ts)

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](file:///d:/WF/ai-agent/LICENSE) file for details.

---
*Inspired by the architecture and tutorial of [@midudev](https://www.youtube.com/@midudev).*
*Source video: [Deja de pagar la API de OpenAI](https://www.youtube.com/watch?v=ax7_QNZZ-pk).*
