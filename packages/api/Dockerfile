# -------- BUILD --------
FROM oven/bun:latest as builder
WORKDIR /app

COPY package.json bun.lock ./
COPY tsconfig.base.json ./
COPY packages/shared ./packages/shared
COPY packages/api ./packages/api

RUN bun install

WORKDIR /app/packages/api

RUN bunx prisma generate
RUN bun run build


# -------- RUNTIME --------
FROM oven/bun:latest
WORKDIR /app

ENV NODE_ENV=production

COPY --from=builder /app/packages/api/dist ./dist
COPY --from=builder /app/packages/api/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules

EXPOSE 3000

CMD ["bun", "dist/index.js"]
