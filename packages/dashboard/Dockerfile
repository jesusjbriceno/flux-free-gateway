FROM oven/bun:latest as builder
WORKDIR /app

# 1. Copiamos configuraciones y locks
COPY package.json bun.lock tsconfig.json tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/dashboard/package.json ./packages/dashboard/

# 2. Instalación total (esto crea los enlaces simbólicos del monorepo)
RUN bun install

# 3. Copiamos el código y construimos
COPY packages/shared ./packages/shared
COPY packages/dashboard ./packages/dashboard
ENV NODE_ENV=production
RUN bun run --cwd packages/dashboard build

FROM oven/bun:latest
WORKDIR /app

# 4. Copiamos el build
COPY --from=builder /app/packages/dashboard/dist ./dist
COPY --from=builder /app/packages/dashboard/package.json .

# 5. COPIAMOS LOS MÓDULOS DE LA RAÍZ (Aquí es donde vive React)
COPY --from=builder /app/node_modules ./node_modules
# También copiamos los módulos del subpaquete por seguridad
COPY --from=builder /app/packages/dashboard/node_modules ./packages/dashboard/node_modules

EXPOSE 4321
CMD ["bun", "./dist/server/entry.mjs"]