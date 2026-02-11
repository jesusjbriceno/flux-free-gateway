# STAGE 1: Base
FROM oven/bun:1-alpine AS base
WORKDIR /usr/src/app

# STAGE 2: Dependencias (Deps - All)
FROM base AS deps
# 1. Copiamos los archivos de configuración del monorepo raíz
# Usamos wildcard bun.lock* para soportar bun.lock o bun.lockb
COPY package.json bun.lock* tsconfig.json tsconfig.base.json ./

# 2. Copiamos los package.json de TODOS los workspaces
# Esto es CRUCIAL para que Bun entienda el grafo de dependencias completo
COPY packages/api/package.json ./packages/api/package.json
COPY packages/dashboard/package.json ./packages/dashboard/package.json
COPY packages/shared/package.json ./packages/shared/package.json

# 3. Instalamos TODAS las dependencias.
# CRÍTICO: NO usar --production aquí. Astro necesita devDependencies (Vite, Tailwind) para compilar.
# Quitamos --frozen-lockfile para evitar errores de checksum entre plataformas,
# Bun generará un lockfile fresco compatible con Alpine.
RUN bun install

# STAGE 3: Build
FROM base AS build
WORKDIR /usr/src/app

# Copiamos node_modules completos de la etapa anterior
COPY --from=deps /usr/src/app/node_modules ./node_modules
COPY --from=deps /usr/src/app/packages ./packages

# Copiamos el código fuente completo
COPY . .

# Argumentos de build
ARG PUBLIC_API_URL
ENV PUBLIC_API_URL=$PUBLIC_API_URL

# Construimos el Dashboard
WORKDIR /usr/src/app/packages/dashboard
RUN bun run build

# STAGE 4: Runner (Producción)
FROM oven/bun:1-alpine AS release
WORKDIR /usr/src/app

# Copiamos los artefactos construidos
COPY --from=build /usr/src/app/packages/dashboard/dist ./dist

# Copiamos los node_modules de la etapa de build.
# Nota: Incluye devDependencies. Aunque aumenta el tamaño de la imagen, es la forma
# más segura de evitar errores de "módulo no encontrado" en runtime con Bun en monorepos complejos.
COPY --from=build /usr/src/app/node_modules ./node_modules
COPY --from=build /usr/src/app/packages/dashboard/package.json ./package.json

# Entorno
ENV HOST=0.0.0.0
ENV PORT=4321
EXPOSE 4321

# Ejecutar el servidor SSR de Astro
CMD ["bun", "./dist/server/entry.mjs"]
