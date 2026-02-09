#!/usr/bin/env bash
# scripts/setup-test-db.sh
# Levanta contenedores de test y ejecuta migraciones Prisma.
# Uso: bash scripts/setup-test-db.sh

set -euo pipefail

cd "$(dirname "$0")/.."

echo "🐳 Levantando contenedores de test..."
docker compose -f docker-compose.test.yml up -d --wait

echo "⏳ Esperando a que PostgreSQL esté listo..."
until docker exec aura-postgres-test pg_isready -U test_user -d aura_test_db > /dev/null 2>&1; do
  sleep 1
done
echo "✅ PostgreSQL listo."

echo "📦 Ejecutando migraciones Prisma contra BD de test..."
cd packages/api
DATABASE_URL="postgresql://test_user:test_pass@localhost:5433/aura_test_db?schema=public" \
  bunx prisma migrate deploy 2>/dev/null || \
DATABASE_URL="postgresql://test_user:test_pass@localhost:5433/aura_test_db?schema=public" \
  bunx prisma db push --force-reset

echo "✅ BD de test lista. Puedes ejecutar:"
echo "   cd packages/api && bun test test/integration"
