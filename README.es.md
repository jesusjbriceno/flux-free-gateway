# 🌌 Aura-Free-Gateway

**Aura-Free-Gateway** es un ecosistema robusto para la gestión y consumo de modelos de IA en capa gratuita, basado en la arquitectura de rotación de modelos popularizada por @midudev.

## 🚀 Características

- **Rotación de Modelos**: Patrón Strategy para gestionar múltiples proveedores de IA (OpenAI, Anthropic, Google Gemini, Groq, Cerebras, OpenRouter).
- **Dashboard de Administración**: Interfaz premium unificada basada en tablas con Astro + React + Tailwind CSS v4.
- **Documentación para Implementadores**: Documentación técnica enfocada en la extensión e integración del sistema.
- **Seguridad**: Google OAuth 2.0 con lista blanca estricta para correos @gmail.com.
- **Alto Rendimiento**: Basado en Bun, caché con Redis y PostgreSQL.
- **Localización Completa**: Soporte para `es`, `en`, `it`, `fr`, `pt`, `de`.

## 🛠️ Stack Tecnológico

- **Runtime**: Bun
- **Backend**: ElysiaJS, Prisma, Redis
- **Frontend**: Astro, React, Tailwind CSS v4
- **Base de Datos**: PostgreSQL

## 📦 Inicio Rápido

1. **Clonar el repositorio**:
   ```bash
   git clone https://github.com/jesusjbriceno/aura-free-gateway.git
   cd aura-free-gateway
   ```

2. **Configurar Entorno**:
   Copia `.env.example` a `.env` en la raíz y en los paquetes `api` y `dashboard`.
   *Nota: Asegúrate de configurar las credenciales de Google OAuth.*

3. **Ejecutar el Script Mágico**:
   ```bash
   chmod +x start-aura.sh
   ./start-aura.sh
   ```
   Este script se encarga de Docker, Prisma y de arrancar ambos servidores.

## 🧪 Testing y Calidad

Utilizamos **TDD (Test-Driven Development)** con el test runner nativo de Node.js.

- **Ejecutar tests**: `node --experimental-strip-types --test **/*.test.ts`
- **Cobertura**: Reportes generados vía `node --test --experimental-test-coverage`.

## 📚 Documentación

- [Guía de Google OAuth](file:///d:/WF/ai-agent/docs/es/google-oauth.es.md)
- [Autenticación de Aplicaciones](file:///d:/WF/ai-agent/docs/es/auth-apps.es.md)
- [Consumo de API de Chat](file:///d:/WF/ai-agent/docs/es/chat-api.es.md)
- [Guía para Agentes (AGENTS.md)](file:///d:/WF/ai-agent/AGENTS.md)
- [Testing y Cobertura (docs/es/testing.md)](file:///d:/WF/ai-agent/docs/es/testing.md)

## 📄 Licencia

Este proyecto está bajo la Licencia MIT - mira el archivo [LICENSE](file:///d:/WF/ai-agent/LICENSE) para más detalles.

---
*Inspirado por la arquitectura y el tutorial de [@midudev](https://www.youtube.com/@midudev).*
*Vídeo fuente: [Deja de pagar la API de OpenAI](https://www.youtube.com/watch?v=ax7_QNZZ-pk).*
