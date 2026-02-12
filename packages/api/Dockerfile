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
ENV DATABASE_URL=$DATABASE_URL

ARG PUBLIC_API_URL
ENV PUBLIC_API_URL=$PUBLIC_API_URL

ARG REDIS_URL
ENV REDIS_URL=$REDIS_URL

ARG JWT_SECRET
ENV JWT_SECRET=$JWT_SECRET

ARG ROOT_EMAIL
ENV ROOT_EMAIL=$ROOT_EMAIL

ARG ROOT_LANG
ENV ROOT_LANG=$ROOT_LANG

ARG GOOGLE_CLIENT_ID
ENV GOOGLE_CLIENT_ID=$GOOGLE_CLIENT_ID

ARG GOOGLE_CLIENT_SECRET
ENV GOOGLE_CLIENT_SECRET=$GOOGLE_CLIENT_SECRET

ARG API_FQDN
ENV API_FQDN=$API_FQDN

ARG COOLIFY_URL
ENV COOLIFY_URL=$COOLIFY_URL

ARG COOLIFY_FQDN
ENV COOLIFY_FQDN=$COOLIFY_FQDN

ARG SERVICE_FQDN_API
ENV SERVICE_FQDN_API=$SERVICE_FQDN_API

ENV NODE_ENV=production

# RUN echo "DATABASE_URL=${DATABASE_URL}" && \
#     echo "API_FQDN=${API_FQDN}" && \
#     echo "NODE_ENV=${NODE_ENV}"

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/packages/api/node_modules ./packages/api/node_modules
COPY --from=deps /app/packages/shared/node_modules ./packages/shared/node_modules

COPY . .

WORKDIR /app/packages/api
RUN pnpm build

# Crear bundle standalone con pnpm deploy (resuelve symlinks de pnpm)
WORKDIR /app
RUN pnpm deploy --filter @flux/api --prod /deploy

# Copiar artefactos del build al bundle
RUN cp -r /app/packages/api/dist /deploy/dist && \
    cp -r /app/packages/api/prisma /deploy/prisma && \
    cp /app/packages/api/prisma.config.ts /deploy/prisma.config.ts 2>/dev/null || true

# ── Stage 3: Runtime ───────────────────────────────────────
FROM node:22-alpine AS runtime
RUN apk add --no-cache openssl && \
    addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 flux
WORKDIR /app

ENV NODE_ENV=production

COPY --from=builder /deploy ./

USER flux
EXPOSE 3000

# CMD ["sh", "-c", "npx prisma migrate deploy && node dist/index.js"]
CMD ["sh", "-c", "node dist/index.js"]