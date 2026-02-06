FROM oven/bun:latest

WORKDIR /app

# Copy root configurations
COPY package.json bun.lock ./
COPY tsconfig.json ./

# Copy packages
COPY packages/api ./packages/api
COPY packages/shared ./packages/shared

# Install dependencies including workspace packages
RUN bun install

WORKDIR /app/packages/api

# Generate Prisma client
RUN bun run prisma:generate

EXPOSE 3000

CMD ["bun", "run", "dev"]
