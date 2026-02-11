# 🛰️ Guía de despliegue: Aura Free Gateway en Coolify

> **⚠️ OBSOLETO**: Este documento fue escrito para el stack Bun/Elysia. Para el stack actual (Node.js 22 + pnpm + Hono), consulta la **Fase 3** de [migration-bun-to-node.md](./migration-bun-to-node.md), que incluye la configuración actualizada de Coolify v4 con Dockerfiles multi-etapa.

Esta guía explica cómo desplegar el API y el Dashboard del monorepo Aura en Coolify, conectándolos a PostgreSQL y Redis.

---

## Resumen

- Orden de despliegue recomendado:
  1. Servicios de datos (Postgres, Redis)
  2. API (packages/api)
  3. Dashboard (packages/dashboard)

---

## 1. Build context (requisito crítico)

Al tratarse de un monorepo con `packages/shared`, el contexto de build debe ser la raíz del repositorio. Si el contexto apunta a la carpeta de cada paquete, las importaciones a `packages/shared` fallarán.

---

## 2. Networking y variables

- Asegúrate de que PostgreSQL y Redis estén en la misma red interna de Coolify.
- Usa el host interno que Coolify asigne (ej. `postgresql`) en `DATABASE_URL` y `REDIS_URL`.

---

## 3. Ejemplo: `docker-compose.yml` (para Coolify)

Usa la siguiente estructura como referencia al crear un recurso Docker Compose en Coolify:

```yaml
version: '3.8'

services:
  api:
    image: aura-api:latest
    build:
      context: .
      dockerfile: packages/api/Dockerfile
    environment:
      - NODE_ENV=production
      - DATABASE_URL=${DATABASE_URL}
      - REDIS_URL=${REDIS_URL}
      - PORT=3000
    labels:
      - "coolify.managed=true"
    networks:
      - coolify-network
    healthcheck:
      test: ["CMD-SHELL", "bun -e \"fetch('http://localhost:3000/metrics').then(r => r.ok ? process.exit(0) : process.exit(1))\""]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 30s

  dashboard:
    image: aura-dashboard:latest
    build:
      context: .
      dockerfile: packages/dashboard/Dockerfile
    environment:
      - VITE_API_URL=https://${API_FQDN}
    depends_on:
      api:
        condition: service_healthy
    labels:
      - "coolify.managed=true"
    networks:
      - coolify-network

networks:
  coolify-network:
    external: true
    name: coolify
```

---

## 4. Dockerfile del API — ejecutar migraciones en el start

Ejemplo de `packages/api/Dockerfile` que genera Prisma durante el build y ejecuta migraciones al iniciar:

```dockerfile
FROM oven/bun:latest
WORKDIR /app

# Copiar archivos raíz
COPY package.json bun.lock ./
COPY tsconfig.base.json ./

# Copiar paquetes
COPY packages/shared ./packages/shared
COPY packages/api ./packages/api

# Instalar dependencias
RUN bun install

WORKDIR /app/packages/api

# Generar cliente de Prisma
RUN bunx prisma generate

EXPOSE 3000

# Ejecutar migraciones y arrancar
CMD ["sh", "-c", "bunx prisma migrate deploy && bun run src/index.ts"]
```

> Nota: `prisma migrate deploy` asegura que las migraciones se apliquen en producción antes de aceptar conexiones.

---

## 5. Pasos críticos en la UI de Coolify

1. Crear el Stack: Projects → Tu Proyecto → New Resource → Docker Compose.
2. Subir `docker-compose.yml` o pegar la configuración similar al ejemplo.
3. Añadir variables de entorno: `DATABASE_URL`, `REDIS_URL`, `ROOT_EMAIL`, etc.
4. Asignar dominios: `api.tudominio.com`, `dashboard.tudominio.com`.
5. Configurar Health Check del API: path `/metrics`.

---

## 6. Observabilidad

- El API expone métricas en `/metrics`. Coolify puede usar ese endpoint para healthchecks.
- Para monitorización externa, apunta Prometheus a `http://api:3000/metrics` dentro de la red.

---

## 7. Troubleshooting

- **Migraciones fallan**: revisa logs del contenedor; si `prisma migrate deploy` falla, el servidor no arrancará.
- **Shared package no encontrado**: verifica que `context` en el `docker-compose` sea la raíz `.`.
- **Errores por OpenSSL / Prisma Client**: añade `openssl` en `nixPkgs` si construyes con Nixpacks.
- **Builds que consumen mucha RAM**: en VPS pequeños (KVM 2) reduce `Concurrent Builds` o aumenta recursos.

---

Si quieres, puedo:

- Validar y ajustar los `nixpacks.toml` para `packages/api` y `packages/dashboard`.
- Añadir un script de `entrypoint` más robusto que verifique la DB antes de ejecutar migraciones.
