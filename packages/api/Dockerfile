# ============================================================
# packages/api/Dockerfile — Node.js 22 + pnpm (multi-etapa)
# ============================================================

# ── Stage 1: Dependencias ──────────────────────────────────
FROM node:22-alpine AS deps
RUN corepack enable && corepack prepare pnpm@9 --activate
WORKDIR /app

# Copiar manifiestos del monorepo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/api/package.json ./packages/api/

# Instalar dependencias (solo las necesarias para api + shared)
RUN pnpm install --frozen-lockfile --filter @flux/api...

# ── Stage 2: Build ─────────────────────────────────────────
FROM node:22-alpine AS builder
RUN corepack enable && corepack prepare pnpm@9 --activate
WORKDIR /app

# Declarar los ARG que Coolify envía (obligatorio para que RUN los vea)
ARG DATABASE_URL
ARG PUBLIC_API_URL
ARG DATABASE_URL
ARG REDIS_URL
ARG JWT_SECRET
ARG ROOT_EMAIL
ARG ROOT_LANG
ARG GOOGLE_CLIENT_ID
ARG GOOGLE_CLIENT_SECRET

# Si tienes más variables necesarias en build-time, añadelas aquí

# Convertirlas a ENV para que pnpm prisma:generate las detecte
ENV DATABASE_URL=$DATABASE_URL
ENV PUBLIC_API_URL=$PUBLIC_API_URL
ENV DATABASE_URL=$DATABASE_URL
ENV REDIS_URL=$REDIS_URL
ENV JWT_SECRET=$JWT_SECRET
ENV ROOT_EMAIL=$ROOT_EMAIL
ENV ROOT_LANG=$ROOT_LANG
ENV GOOGLE_CLIENT_ID=$GOOGLE_CLIENT_ID
ENV GOOGLE_CLIENT_SECRET=$GOOGLE_CLIENT_SECRET

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/packages/api/node_modules ./packages/api/node_modules

# Copiar código fuente
COPY tsconfig.base.json ./
COPY packages/shared ./packages/shared
COPY packages/api ./packages/api

# Generar Prisma client y compilar TypeScript
WORKDIR /app/packages/api
RUN pnpm prisma:generate && pnpm build

# ── Stage 3: Runtime (producción) ──────────────────────────
FROM node:22-alpine AS runtime
RUN corepack enable && corepack prepare pnpm@9 --activate && \
    addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 flux
WORKDIR /app

ENV NODE_ENV=production

# Copiar artefactos compilados
COPY --from=builder /app/packages/api/dist ./dist
COPY --from=builder /app/packages/api/package.json ./package.json
COPY --from=builder /app/packages/api/node_modules ./node_modules

# Copiar Prisma schema y migraciones (para prisma migrate deploy en runtime)
COPY --from=builder /app/packages/api/prisma ./prisma
COPY --from=builder /app/packages/api/src/generated ./src/generated

USER flux
EXPOSE 3000

# Ejecutar migraciones y arrancar
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/index.js"]