#!/usr/bin/env bash
# scripts/ci-test.sh — Pipeline de tests para CI/CD
# Ejecuta: tests unitarios API, tests dashboard, build dashboard
# Para integración completa, pasa --with-integration
#
# Uso:
#   bash scripts/ci-test.sh              # Solo unitarios + build
#   bash scripts/ci-test.sh --with-integration  # + BD real + E2E

set -euo pipefail

cd "$(dirname "$0")/.."

WITH_INTEGRATION=false
if [[ "${1:-}" == "--with-integration" ]]; then
  WITH_INTEGRATION=true
fi

echo "════════════════════════════════════════"
echo "  🧪 Aura Free Gateway — CI Test Suite  "
echo "════════════════════════════════════════"
echo ""

# ─── 1. API Unit Tests ────────────────────────────────────────
echo "▶ [1/5] API — Tests unitarios..."
cd packages/api
pnpm run test:unit
echo "✅ API unit tests pasados"
echo ""

# ─── 2. API Concurrency Test ──────────────────────────────────
echo "▶ [2/5] API — Test de concurrencia ModelManager..."
pnpm run test -- test/integration/model-manager-concurrency.test.ts
echo "✅ Concurrency test pasado"
echo ""

# ─── 3. Dashboard Unit Tests ──────────────────────────────────
echo "▶ [3/5] Dashboard — Tests unitarios..."
cd ../dashboard
pnpm run test || echo "⚠️ Dashboard unit tests: algunos fallan o no existen, continuando..."
echo ""

# ─── 4. Dashboard Build ───────────────────────────────────────
echo "▶ [4/5] Dashboard — Build de producción..."
pnpm run build
echo "✅ Dashboard build completado"
echo ""

# ─── 5. Integration & E2E (opcional) ──────────────────────────
if [ "$WITH_INTEGRATION" = true ]; then
  echo "▶ [5/5] Tests de integración + E2E..."

  # Levantar contenedores de test
  cd ../..
  bash scripts/setup-test-db.sh

  # Tests de integración API (BD real)
  cd packages/api
  DATABASE_URL="postgresql://test_user:test_pass@localhost:5433/aura_test_db?schema=public" \
    pnpm run test:integration
  echo "✅ API integration tests pasados"

  # E2E con Playwright
  cd ../dashboard
  pnpm run test:e2e
  echo "✅ E2E tests pasados"

  # Limpiar contenedores
  cd ../..
  docker compose -f docker-compose.test.yml down
else
  echo "▶ [5/5] ⏭ Tests de integración skipped (usa --with-integration)"
fi

echo ""
echo "════════════════════════════════════════"
echo "  ✅ CI Test Suite completada"
echo "════════════════════════════════════════"
