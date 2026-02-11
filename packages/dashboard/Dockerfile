# ---------- BUILD ----------
FROM oven/bun:latest as builder
WORKDIR /app

COPY package.json bun.lock tsconfig.json tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/dashboard/package.json ./packages/dashboard/

RUN bun install

COPY packages/shared ./packages/shared
COPY packages/dashboard ./packages/dashboard

ENV NODE_ENV=production
RUN bun run --cwd packages/dashboard build


# ---------- RUNTIME ----------
FROM oven/bun:latest
WORKDIR /app

ENV NODE_ENV=production

# Copiamos solo lo necesario para producción
COPY --from=builder /app/packages/dashboard/dist ./dist
COPY --from=builder /app/packages/dashboard/package.json ./package.json
COPY bun.lock ./

# Instalación limpia SOLO de dependencias del dashboard
RUN bun install --production

EXPOSE 4321

CMD ["bun", "dist/server/entry.mjs"]
