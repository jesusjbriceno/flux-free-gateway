/**
 * Tests de integración — Admin Routes con BD real
 *
 * Prerequisito: docker-compose.test.yml levantado + migraciones aplicadas.
 *   bash scripts/setup-test-db.sh
 *
 * Ejecución:
 *   cd packages/api && node --import tsx --experimental-test-module-mocks --test test/integration
 */
import { describe, test, mock, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { Hono } from 'hono';
const { PrismaClient, ModelStatus, Role } = await import('../../src/generated/prisma/client.ts');
import { PrismaPg } from '@prisma/adapter-pg';

// ─── Test DB Setup ──────────────────────────────────────────────────────────
const TEST_DB_URL =
  process.env.DATABASE_URL ??
  'postgresql://test_user:test_pass@localhost:5433/flux_test_db?schema=public';

let testPrisma: PrismaClient;

// Mock db module to use test Prisma client
const adapter = new PrismaPg({ connectionString: TEST_DB_URL });
testPrisma = new PrismaClient({ adapter });
mock.module('../../src/db', {
  defaultExport: testPrisma,
});

// Mock Redis for ModelManager (models routes call syncModels)
mock.module('redis', {
  namedExports: {
    createClient: () => ({
      connect: mock.fn(() => Promise.resolve()),
      get: mock.fn(() => Promise.resolve(null)),
      set: mock.fn(() => Promise.resolve()),
      incr: mock.fn(() => Promise.resolve(1)),
      isOpen: false,
    }),
  },
});

// Import routes AFTER mocks
const { usersRoutes } = await import('../../src/routes/admin/users.ts');
const { appsRoutes } = await import('../../src/routes/admin/apps.ts');
const { modelsRoutes } = await import('../../src/routes/admin/models.ts');
const { statsRoutes } = await import('../../src/routes/admin/stats.ts');

// ─── Apps ───────────────────────────────────────────────────────────────────
const usersApp = new Hono().route('/', usersRoutes);
const appsApp = new Hono().route('/', appsRoutes);
const modelsApp = new Hono().route('/', modelsRoutes);
const statsApp = new Hono().route('/', statsRoutes);

// ─── Lifecycle ──────────────────────────────────────────────────────────────
before(async () => {
  try {
    await testPrisma.$queryRawUnsafe('SELECT 1');
  } catch {
    console.error(
      '\n❌ No se pudo conectar a la BD de test.\n' +
      '   Ejecuta: bash scripts/setup-test-db.sh\n'
    );
    process.exit(1);
  }
});

beforeEach(async () => {
  // Limpiar tablas entre tests
  await testPrisma.aIModel.deleteMany();
  await testPrisma.application.deleteMany();
  await testPrisma.user.deleteMany();
});

after(async () => {
  await testPrisma.aIModel.deleteMany();
  await testPrisma.application.deleteMany();
  await testPrisma.user.deleteMany();
  await testPrisma.$disconnect();
});

// ═══════════════════════════════════════════════════════════════════════════
// USERS — CRUD con BD real
// ═══════════════════════════════════════════════════════════════════════════
describe('Integration: Users CRUD', () => {
  test('flujo completo: crear → listar → actualizar → eliminar', async () => {
    // CREAR
    const createRes = await usersApp.fetch(
      new Request('http://localhost/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'integration@gmail.com',
          name: 'Test User',
          lang_preference: 'ES',
        }),
      })
    );
    assert.strictEqual(createRes.status, 200);
    const created: any = await createRes.json();
    assert.ok(created.id);
    assert.strictEqual(created.email, 'integration@gmail.com');
    assert.strictEqual(created.role, Role.ADMIN);

    // LISTAR
    const listRes = await usersApp.fetch(new Request('http://localhost/users'));
    assert.strictEqual(listRes.status, 200);
    const list: any[] = await listRes.json();
    assert.strictEqual(list.length, 1);
    assert.strictEqual(list[0].id, created.id);

    // ELIMINAR
    const delRes = await usersApp.fetch(
      new Request(`http://localhost/users/${created.id}`, { method: 'DELETE' })
    );
    assert.strictEqual(delRes.status, 200);

    // Verificar que fue eliminado
    const afterDel: any[] = await (
      await usersApp.fetch(new Request('http://localhost/users'))
    ).json();
    assert.strictEqual(afterDel.length, 0);
  });

  test('rechaza emails no-gmail', async () => {
    const res = await usersApp.fetch(
      new Request('http://localhost/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'test@outlook.com',
          name: 'Bad Email',
          lang_preference: 'EN',
        }),
      })
    );
    assert.strictEqual(res.status, 400);
  });

  test('email único — no permite duplicados', async () => {
    // Crear primer usuario
    await usersApp.fetch(
      new Request('http://localhost/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'unique@gmail.com',
          name: 'First User',
          lang_preference: 'ES',
        }),
      })
    );

    // Intentar crear duplicado
    const res = await usersApp.fetch(
      new Request('http://localhost/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'unique@gmail.com',
          name: 'Duplicate',
          lang_preference: 'ES',
        }),
      })
    );
    // Prisma should throw a unique constraint error → 500 or similar
    assert.ok(res.status >= 400);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// APPLICATIONS — CRUD con BD real
// ═══════════════════════════════════════════════════════════════════════════
describe('Integration: Apps CRUD', () => {
  test('flujo completo: crear → listar → rotar secret → eliminar', async () => {
    // CREAR
    const createRes = await appsApp.fetch(
      new Request('http://localhost/apps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'IntegrationApp' }),
      })
    );
    assert.strictEqual(createRes.status, 200);
    const created: any = await createRes.json();
    assert.ok(created.client_id);
    assert.ok(created.client_secret);
    const originalSecret = created.client_secret;

    // LISTAR
    const list: any[] = await (
      await appsApp.fetch(new Request('http://localhost/apps'))
    ).json();
    assert.strictEqual(list.length, 1);

    // ROTAR SECRET
    const rotateRes = await appsApp.fetch(
      new Request(`http://localhost/apps/${created.id}/rotate-secret`, { method: 'POST' })
    );
    assert.strictEqual(rotateRes.status, 200);
    const rotated: any = await rotateRes.json();
    assert.notStrictEqual(rotated.client_secret, originalSecret);
    // 256-bit → base64url ≥ 43 chars
    assert.ok(rotated.client_secret.length >= 43);

    // ELIMINAR
    const delRes = await appsApp.fetch(
      new Request(`http://localhost/apps/${created.id}`, { method: 'DELETE' })
    );
    assert.strictEqual(delRes.status, 200);
  });

  test('actualizar nombre de aplicación', async () => {
    const created: any = await (
      await appsApp.fetch(
        new Request('http://localhost/apps', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: 'Original' }),
        })
      )
    ).json();

    const patchRes = await appsApp.fetch(
      new Request(`http://localhost/apps/${created.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Updated Name' }),
      })
    );
    assert.strictEqual(patchRes.status, 200);
    const updated: any = await patchRes.json();
    assert.strictEqual(updated.name, 'Updated Name');
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// AI MODELS — CRUD con BD real + validación placeholder key
// ═══════════════════════════════════════════════════════════════════════════
describe('Integration: Models CRUD', () => {
  test('crear modelo activo con clave válida', async () => {
    const res = await modelsApp.fetch(
      new Request('http://localhost/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'gpt-4o',
          provider: 'openai',
          provider_key: 'sk-real-key-for-testing',
          priority: 10,
          status: 'ACTIVE',
        }),
      })
    );
    assert.strictEqual(res.status, 200);
    const data: any = await res.json();
    assert.strictEqual(data.status, ModelStatus.ACTIVE);
    assert.strictEqual(data.provider, 'openai');
  });

  test('rechaza modelo activo con clave placeholder', async () => {
    const res = await modelsApp.fetch(
      new Request('http://localhost/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'bad-model',
          provider: 'openai',
          provider_key: 'placeholder-key-here',
          priority: 5,
          status: 'ACTIVE',
        }),
      })
    );
    assert.strictEqual(res.status, 400);
  });

  test('crear modelo inactivo → activar via PATCH', async () => {
    // Crear inactivo
    const created: any = await (
      await modelsApp.fetch(
        new Request('http://localhost/models', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'claude-3.5',
            provider: 'anthropic',
            provider_key: 'sk-ant-valid-key',
            priority: 5,
            status: 'INACTIVE',
          }),
        })
      )
    ).json();
    assert.strictEqual(created.status, ModelStatus.INACTIVE);

    // Activar
    const patchRes = await modelsApp.fetch(
      new Request(`http://localhost/models/${created.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'ACTIVE' }),
      })
    );
    assert.strictEqual(patchRes.status, 200);
    const activated: any = await patchRes.json();
    assert.strictEqual(activated.status, ModelStatus.ACTIVE);
  });

  test('no permite activar modelo con clave placeholder via PATCH', async () => {
    // Crear con placeholder, inactivo
    const created: any = await (
      await modelsApp.fetch(
        new Request('http://localhost/models', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'pending-model',
            provider: 'groq',
            provider_key: 'placeholder-will-change',
            priority: 1,
            status: 'INACTIVE',
          }),
        })
      )
    ).json();

    const patchRes = await modelsApp.fetch(
      new Request(`http://localhost/models/${created.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'ACTIVE' }),
      })
    );
    assert.strictEqual(patchRes.status, 400);
  });

  test('eliminar modelo existente', async () => {
    const created: any = await (
      await modelsApp.fetch(
        new Request('http://localhost/models', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'temp-model',
            provider: 'openai',
            provider_key: 'sk-temp',
            priority: 1,
            status: 'INACTIVE',
          }),
        })
      )
    ).json();

    const delRes = await modelsApp.fetch(
      new Request(`http://localhost/models/${created.id}`, { method: 'DELETE' })
    );
    assert.strictEqual(delRes.status, 200);

    const list: any[] = await (
      await modelsApp.fetch(new Request('http://localhost/models'))
    ).json();
    assert.strictEqual(list.length, 0);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// STATS — Contadores reales
// ═══════════════════════════════════════════════════════════════════════════
describe('Integration: Stats', () => {
  test('contadores reflejan datos reales', async () => {
    // Insertar datos de prueba
    await testPrisma.user.create({
      data: { email: 'stats1@gmail.com', name: 'S1', role: 'ADMIN', lang_preference: 'ES' },
    });
    await testPrisma.user.create({
      data: { email: 'stats2@gmail.com', name: 'S2', role: 'APP', lang_preference: 'EN' },
    });
    await testPrisma.application.create({
      data: { name: 'StatsApp' },
    });
    await testPrisma.aIModel.create({
      data: { name: 'stats-model', provider: 'openai', provider_key: 'k', priority: 1, status: 'ACTIVE' },
    });

    const res = await statsApp.fetch(new Request('http://localhost/stats'));
    assert.strictEqual(res.status, 200);
    const stats: any = await res.json();
    assert.strictEqual(stats.users, 2);
    assert.strictEqual(stats.apps, 1);
    assert.strictEqual(stats.models, 1);
    assert.strictEqual(stats.requests_24h, 0);
  });
});
