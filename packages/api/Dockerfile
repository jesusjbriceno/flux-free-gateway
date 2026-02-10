FROM oven/bun:latest
WORKDIR /app

# Copiar configuración raíz
COPY package.json bun.lock ./
COPY tsconfig.base.json ./

# Copiar paquetes
COPY packages/shared ./packages/shared
COPY packages/api ./packages/api

# Instalar dependencias
RUN bun install

WORKDIR /app/packages/api

# Generar el cliente de Prisma durante el build
RUN bunx prisma generate

EXPOSE 3000

# Ejecutar migraciones y luego iniciar la app
CMD ["sh", "-c", "bunx prisma migrate deploy && bun run src/index.ts"]