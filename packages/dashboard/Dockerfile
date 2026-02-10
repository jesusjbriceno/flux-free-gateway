FROM oven/bun:latest as builder
WORKDIR /app

# 1. Copiamos TODOS los archivos de configuración raíz
COPY package.json bun.lock tsconfig.json tsconfig.base.json ./
COPY packages/shared ./packages/shared
COPY packages/dashboard ./packages/dashboard

# 2. Instalación y Build con contexto de producción
RUN bun install
ENV NODE_ENV=production
RUN bun run --cwd packages/dashboard build

FROM oven/bun:latest
WORKDIR /app

# 3. Copiamos dist y los node_modules necesarios para el runtime de Astro
COPY --from=builder /app/packages/dashboard/dist ./dist
COPY --from=builder /app/packages/dashboard/package.json .
COPY --from=builder /app/node_modules ./node_modules

EXPOSE 4321
CMD ["bun", "./dist/server/entry.mjs"]