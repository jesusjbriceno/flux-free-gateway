# 🌌 Aura-Free-Gateway

[Versión en Español (España)](file:///d:/WF/ai-agent/README.es.md)

**Aura-Free-Gateway** is a robust ecosystem for managing and consuming AI models in free tiers, based on the model rotation architecture popularized by @midudev.

## 🚀 Features

- **Model Rotation**: Strategy pattern to handle multiple AI providers (OpenAI, Anthropic, etc.).
- **Admin Dashboard**: Built with Astro + React + Tailwind CSS v4.
- **Security**: Google OAuth 2.0 with strict @gmail.com whitelist.
- **High Performance**: Powered by Bun, Redis caching, and PostgreSQL.
- **Dockerized**: Easy deployment with Docker Compose.
- **Multilingual**: Support for `es`, `en`, `it`, `fr`, `pt`, `de`.

## 🛠️ Stack

- **Runtime**: Bun
- **Backend**: ElysiaJS, Prisma, Redis
- **Frontend**: Astro, React, Tailwind CSS v4
- **Database**: PostgreSQL

## 📦 Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/jesusjbriceno/aura-free-gateway.git
   cd aura-free-gateway
   ```

2. **Configure Environment**:
   Copy `.env.example` to `.env` and fill in your credentials.

3. **Start with Docker**:
   ```bash
   docker-compose up --build
   ```

## 🔐 Configuration Guides

### Google Cloud Console
1. Create a project in [Google Cloud Console](https://console.cloud.google.com/).
2. Configure OAuth Consent Screen (Internal/External).
3. Create OAuth 2.0 Client IDs.
4. Add `http://localhost:4321/api/auth/google/callback` to authorized redirect URIs.

### Cloudflare Tunnels
To expose your gateway securely:
1. Install `cloudflared`.
2. Run `cloudflared tunnel create aura-tunnel`.
3. Route traffic to `http://localhost:4321`.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](file:///d:/WF/ai-agent/LICENSE) file for details.

---
*Inspired by the architecture and tutorial of [@midudev](https://www.youtube.com/@midudev).*
*Source video: [Deja de pagar la API de OpenAI](https://www.youtube.com/watch?v=ax7_QNZZ-pk).*
