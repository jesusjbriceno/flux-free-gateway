# ============================================================
# packages/api/Dockerfile — Depuración y Construcción Robusta
# ============================================================

# ── Stage 1: Dependencias ──────────────────────────────────
FROM node:22-alpine AS deps
RUN apk add --no-cache libc6-compat openssl
RUN corepack enable && corepack prepare pnpm@9 --activate
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/api/package.json ./packages/api/

# Instalamos todo el workspace para asegurar que los links internos funcionen
RUN pnpm install --frozen-lockfile

# ── Stage 2: Build ─────────────────────────────────────────
FROM node:22-alpine AS builder
RUN apk add --no-cache libc6-compat openssl
RUN corepack enable && corepack prepare pnpm@9 --activate
WORKDIR /app

# DECLARACIÓN DE ARGS (Coolify los envía, nosotros los aceptamos)
ARG DATABASE_URL
ARG PUBLIC_API_URL
ARG REDIS_URL
ARG JWT_SECRET
ARG ROOT_EMAIL
ARG ROOT_LANG
ARG GOOGLE_CLIENT_ID
ARG GOOGLE_CLIENT_SECRET
ARG API_FQDN
ARG COOLIFY_URL
ARG COOLIFY_FQDN
ARG SERVICE_FQDN_API
# Añade aquí cualquier otra que veas en los logs de Coolify

# Pasamos a ENV para el build
ENV DATABASE_URL=$DATABASE_URL
ENV NODE_ENV=development 
# Usamos development para el build para asegurar que las devDeps estén presentes

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/packages/api/node_modules ./packages/api/node_modules
COPY --from=deps /app/packages/shared/node_modules ./packages/shared/node_modules

COPY . .

# --- PASO DE DEPURACIÓN CRÍTICO ---
# Vamos a listar archivos para verificar que el schema existe donde pnpm cree que está
RUN ls -R packages/api/prisma || echo "⚠️ Carpeta prisma no encontrada"

WORKDIR /app/packages/api

# Ejecutamos con verbosidad para ver el error real antes de que muera
RUN pnpm prisma generate && pnpm build

# ── Stage 3: Runtime ───────────────────────────────────────
FROM node:22-alpine AS runtime
RUN apk add --no-cache openssl
RUN corepack enable && corepack prepare pnpm@9 --activate && \
    addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 flux
WORKDIR /app

ENV NODE_ENV=production

COPY --from=builder /app/packages/api/dist ./dist
COPY --from=builder /app/packages/api/package.json ./package.json
COPY --from=builder /app/packages/api/node_modules ./node_modules
COPY --from=builder /app/packages/api/prisma ./prisma
# Importante: Si generas el cliente en una ruta custom, asegúrate de copiarla
COPY --from=builder /app/packages/api/src/generated ./src/generated 

USER flux
EXPOSE 3000

CMD ["sh", "-c", "npx prisma migrate deploy && node dist/index.js"]