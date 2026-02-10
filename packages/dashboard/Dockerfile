FROM oven/bun:latest as builder
WORKDIR /app

# 1. Copiamos archivos de configuración base
COPY package.json bun.lock tsconfig.json tsconfig.base.json ./

# 2. Copiamos los package.json de los paquetes para que Bun enlace el workspace (CLAVE)
COPY packages/shared/package.json ./packages/shared/
COPY packages/dashboard/package.json ./packages/dashboard/

# 3. Instalamos dependencias (esto creará los node_modules correctos)
RUN bun install

# 4. Copiamos el resto del código
COPY packages/shared ./packages/shared
COPY packages/dashboard ./packages/dashboard

# 5. Construcción (Forzando producción)
ENV NODE_ENV=production
RUN bun run --cwd packages/dashboard build

FROM oven/bun:latest
WORKDIR /app

# 6. Copiamos dist y los módulos necesarios para correr
COPY --from=builder /app/packages/dashboard/dist ./dist
COPY --from=builder /app/packages/dashboard/package.json .
COPY --from=builder /app/node_modules ./node_modules

EXPOSE 4321
CMD ["bun", "./dist/server/entry.mjs"]