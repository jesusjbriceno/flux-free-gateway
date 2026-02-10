FROM oven/bun:latest as builder
WORKDIR /app

# Copiamos archivos de configuración de la raíz (CRÍTICO)
COPY package.json bun.lock tsconfig.json tsconfig.base.json ./
COPY packages/shared ./packages/shared
COPY packages/dashboard ./packages/dashboard

RUN bun install
# Forzamos producción para quitar la barra de Astro
ENV NODE_ENV=production
RUN bun run --cwd packages/dashboard build

FROM oven/bun:latest
WORKDIR /app
COPY --from=builder /app/packages/dashboard/dist ./dist
COPY --from=builder /app/packages/dashboard/package.json .
COPY --from=builder /app/node_modules ./node_modules

EXPOSE 4321
# Ahora entry.mjs sí existirá gracias al output: 'server'
CMD ["bun", "./dist/server/entry.mjs"]
