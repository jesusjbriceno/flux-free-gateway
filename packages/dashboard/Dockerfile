FROM oven/bun:latest
WORKDIR /app
COPY . .
RUN bun install
EXPOSE 4321
CMD ["bun", "run", "--filter", "@aura/dashboard", "dev"]
