FROM oven/bun:latest as builder
WORKDIR /app

# Copiar archivos raíz y paquetes
COPY package.json bun.lock tsconfig.base.json ./
COPY packages/shared ./packages/shared
COPY packages/dashboard ./packages/dashboard

RUN bun install
# Construir el dashboard (esto desactiva la barra de depuración)
RUN bun run --cwd packages/dashboard build

FROM oven/bun:latest
WORKDIR /app
COPY --from=builder /app/packages/dashboard/dist ./dist
COPY --from=builder /app/packages/dashboard/package.json .

# Asegúrate de tener el adaptador de Bun o Node en astro.config.mjs
CMD ["bun", "./dist/server/entry.mjs"] 