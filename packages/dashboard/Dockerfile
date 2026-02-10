FROM oven/bun:latest

WORKDIR /app

# Copy root configurations
COPY package.json bun.lock ./
COPY tsconfig.json tsconfig.base.json ./

# Copy packages
COPY packages/dashboard ./packages/dashboard
COPY packages/shared ./packages/shared

# Install dependencies
RUN bun install

WORKDIR /app/packages/dashboard

EXPOSE 4321

CMD ["bun", "run", "dev", "--host", "0.0.0.0"]
