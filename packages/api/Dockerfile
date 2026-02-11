# ============================================================
# packages/api/Dockerfile — Producción con pnpm deploy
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

ENV DATABASE_URL=$DATABASE_URL
ENV NODE_ENV=development

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/packages/api/node_modules ./packages/api/node_modules
COPY --from=deps /app/packages/shared/node_modules ./packages/shared/node_modules

COPY . .

WORKDIR /app/packages/api
RUN pnpm prisma generate && pnpm build

# Crear bundle standalone con pnpm deploy (resuelve symlinks de pnpm)
WORKDIR /app
RUN pnpm deploy --filter @flux/api --prod /deploy

# Copiar artefactos generados durante el build (no existen antes de pnpm deploy)
RUN cp -r /app/packages/api/dist /deploy/dist && \
    mkdir -p /deploy/src && \
    cp -r /app/packages/api/src/generated /deploy/src/generated

# ── Stage 3: Runtime ───────────────────────────────────────
FROM node:22-alpine AS runtime
RUN apk add --no-cache openssl
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 flux
WORKDIR /app

ENV NODE_ENV=production

COPY --from=builder /deploy ./

USER flux
EXPOSE 3000

CMD ["sh", "-c", "npx prisma migrate deploy && node dist/index.js"]