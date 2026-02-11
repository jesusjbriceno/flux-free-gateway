# ============================================================
# packages/dashboard/Dockerfile — Node.js 22 + pnpm deploy (multi-etapa)
# ============================================================

# ── Stage 1: Dependencias ──────────────────────────────────
FROM node:22-alpine AS deps
RUN corepack enable && corepack prepare pnpm@9 --activate
WORKDIR /app

# Copiar manifiestos del monorepo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY tsconfig.base.json tsconfig.json ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/dashboard/package.json ./packages/dashboard/

# Instalar TODAS las dependencias (devDeps necesarias para Vite/Tailwind/Astro build)
RUN pnpm install --frozen-lockfile --filter @flux/dashboard...

# ── Stage 2: Build ─────────────────────────────────────────
FROM node:22-alpine AS builder
RUN corepack enable && corepack prepare pnpm@9 --activate
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/packages/dashboard/node_modules ./packages/dashboard/node_modules

# Copiar node_modules de shared solo si existen (puede no tener dependencias propias)
RUN mkdir -p ./packages/shared/node_modules
COPY --from=deps /app/packages/shared/package.json ./packages/shared/package.json

# Copiar manifiestos del workspace (necesarios para pnpm deploy)
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# Copiar código fuente (necesario para resolver imports de workspace)
COPY tsconfig.base.json tsconfig.json ./
COPY packages/shared ./packages/shared
COPY packages/dashboard ./packages/dashboard

# Build args para variables públicas (Astro las resuelve en tiempo de compilación)
ARG PUBLIC_API_URL
ENV PUBLIC_API_URL=$PUBLIC_API_URL

ARG DATABASE_URL
ENV DATABASE_URL=$DATABASE_URL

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

WORKDIR /app/packages/dashboard
RUN pnpm build

# Crear bundle standalone con pnpm deploy (resuelve symlinks de pnpm)
WORKDIR /app
RUN pnpm deploy --filter @flux/dashboard --prod /deploy

# Copiar dist generado durante el build
RUN cp -r /app/packages/dashboard/dist /deploy/dist

# ── Stage 3: Runtime (producción) ──────────────────────────
FROM node:22-alpine AS runtime

# Seguridad: usuario no-root
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 flux
WORKDIR /app

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4321

COPY --from=builder /deploy ./

USER flux
EXPOSE 4321

CMD ["node", "./dist/server/entry.mjs"]
