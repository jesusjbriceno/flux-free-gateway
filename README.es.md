# 🌌 Aura-Free-Gateway

**Aura-Free-Gateway** es un ecosistema robusto para la gestión y consumo de modelos de IA en capa gratuita, basado en la arquitectura de rotación de modelos popularizada por @midudev.

## 🚀 Características

- **Rotación de Modelos**: Patrón Strategy para gestionar múltiples proveedores de IA (OpenAI, Anthropic, etc.).
- **Dashboard de Administración**: Construido con Astro + React + Tailwind CSS v4.
- **Seguridad**: Google OAuth 2.0 con lista blanca estricta para correos @gmail.com.
- **Alto Rendimiento**: Basado en Bun, caché con Redis y PostgreSQL.
- **Dockerizado**: Implementación sencilla con Docker Compose.
- **Multilingüe**: Soporte para `es`, `en`, `it`, `fr`, `pt`, `de`.

## 🛠️ Stack Tecnológico

- **Runtime**: Bun
- **Backend**: ElysiaJS, Prisma, Redis
- **Frontend**: Astro, React, Tailwind CSS v4
- **Base de Datos**: PostgreSQL

## 📦 Instalación

1. **Clonar el repositorio**:
   ```bash
   git clone https://github.com/jesusjbriceno/aura-free-gateway.git
   cd aura-free-gateway
   ```

2. **Configurar Entorno**:
   Copia `.env.example` a `.env` y rellena tus credenciales.

3. **Iniciar con Docker**:
   ```bash
   docker-compose up --build
   ```

## 🔐 Guías de Configuración

- [Configuración de Google OAuth 2.0](file:///d:/WF/ai-agent/docs/es/google-oauth.es.md)
- [Configuración de Cloudflare Tunnels](file:///d:/WF/ai-agent/docs/es/cloudflare-tunnels.es.md)

## 📄 Licencia

Este proyecto está bajo la Licencia MIT - mira el archivo [LICENSE](file:///d:/WF/ai-agent/LICENSE) para más detalles.

---
*Inspirado por la arquitectura y el tutorial de [@midudev](https://www.youtube.com/@midudev).*
*Vídeo fuente: [Deja de pagar la API de OpenAI](https://www.youtube.com/watch?v=ax7_QNZZ-pk).*
