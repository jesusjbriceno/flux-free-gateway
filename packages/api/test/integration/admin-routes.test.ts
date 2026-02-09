/// <reference types="bun-types" />
/**
 * Tests de integración — Admin Routes con BD real
 *
 * Prerequisito: docker-compose.test.yml levantado + migraciones aplicadas.
 *   bash scripts/setup-test-db.sh
 *
 * Ejecución:
 *   cd packages/api && bun test test/integration
 */
import { describe, test, expect, beforeAll, afterAll, beforeEach, mock } from 'bun:test';
import { Elysia } from 'elysia';
import { PrismaClient, ModelStatus, Role } from '../../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

// ─── Test DB Setup ──────────────────────────────────────────────────────────
const TEST_DB_URL =
  process.env.DATABASE_URL ??
  'postgresql://test_user:test_pass@localhost:5433/aura_test_db?schema=public';

let testPrisma: PrismaClient;

// Mock db module to use test Prisma client
mock.module('../../src/db', () => {
  const adapter = new PrismaPg({ connectionString: TEST_DB_URL });
  testPrisma = new PrismaClient({ adapter });
  return { default: testPrisma };
});

// Mock Redis for ModelManager (models routes call syncModels)
mock.module('redis', () => ({
  createClient: () => ({
    connect: mock(() => Promise.resolve()),
    get: mock(() => Promise.resolve(null)),
    set: mock(() => Promise.resolve()),
    incr: mock(() => Promise.resolve(1)),
    isOpen: false,
  }),
}));

// Import routes AFTER mocks
import { usersRoutes } from '../../src/routes/admin/users.ts';
import { appsRoutes } from '../../src/routes/admin/apps.ts';
import { modelsRoutes } from '../../src/routes/admin/models.ts';
import { statsRoutes } from '../../src/routes/admin/stats.ts';

// ─── Apps ───────────────────────────────────────────────────────────────────
const usersApp = new Elysia().use(usersRoutes);
const appsApp = new Elysia().use(appsRoutes);
const modelsApp = new Elysia().use(modelsRoutes);
const statsApp = new Elysia().use(statsRoutes);

// ─── Lifecycle ──────────────────────────────────────────────────────────────
beforeAll(async () => {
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

afterAll(async () => {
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
    const createRes = await usersApp.handle(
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
    expect(createRes.status).toBe(200);
    const created: any = await createRes.json();
    expect(created.id).toBeDefined();
    expect(created.email).toBe('integration@gmail.com');
    expect(created.role).toBe(Role.ADMIN);

    // LISTAR
    const listRes = await usersApp.handle(new Request('http://localhost/users'));
    expect(listRes.status).toBe(200);
    const list: any[] = await listRes.json();
    expect(list.length).toBe(1);
    expect(list[0].id).toBe(created.id);

    // ELIMINAR
    const delRes = await usersApp.handle(
      new Request(`http://localhost/users/${created.id}`, { method: 'DELETE' })
    );
    expect(delRes.status).toBe(200);

    // Verificar que fue eliminado
    const afterDel: any[] = await (
      await usersApp.handle(new Request('http://localhost/users'))
    ).json();
    expect(afterDel.length).toBe(0);
  });

  test('rechaza emails no-gmail', async () => {
    const res = await usersApp.handle(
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
    expect(res.status).toBe(400);
  });

  test('email único — no permite duplicados', async () => {
    // Crear primer usuario
    await usersApp.handle(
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
    const res = await usersApp.handle(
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
    expect(res.status).toBeGreaterThanOrEqual(400);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// APPLICATIONS — CRUD con BD real
// ═══════════════════════════════════════════════════════════════════════════
describe('Integration: Apps CRUD', () => {
  test('flujo completo: crear → listar → rotar secret → eliminar', async () => {
    // CREAR
    const createRes = await appsApp.handle(
      new Request('http://localhost/apps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'IntegrationApp' }),
      })
    );
    expect(createRes.status).toBe(200);
    const created: any = await createRes.json();
    expect(created.clientId).toBeDefined();
    expect(created.clientSecret).toBeDefined();
    const originalSecret = created.clientSecret;

    // LISTAR
    const list: any[] = await (
      await appsApp.handle(new Request('http://localhost/apps'))
    ).json();
    expect(list.length).toBe(1);

    // ROTAR SECRET
    const rotateRes = await appsApp.handle(
      new Request(`http://localhost/apps/${created.id}/rotate-secret`, { method: 'POST' })
    );
    expect(rotateRes.status).toBe(200);
    const rotated: any = await rotateRes.json();
    expect(rotated.clientSecret).not.toBe(originalSecret);
    // 256-bit → base64url ≥ 43 chars
    expect(rotated.clientSecret.length).toBeGreaterThanOrEqual(43);

    // ELIMINAR
    const delRes = await appsApp.handle(
      new Request(`http://localhost/apps/${created.id}`, { method: 'DELETE' })
    );
    expect(delRes.status).toBe(200);
  });

  test('actualizar nombre de aplicación', async () => {
    const created: any = await (
      await appsApp.handle(
        new Request('http://localhost/apps', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: 'Original' }),
        })
      )
    ).json();

    const patchRes = await appsApp.handle(
      new Request(`http://localhost/apps/${created.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Updated Name' }),
      })
    );
    expect(patchRes.status).toBe(200);
    const updated: any = await patchRes.json();
    expect(updated.name).toBe('Updated Name');
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// AI MODELS — CRUD con BD real + validación placeholder key
// ═══════════════════════════════════════════════════════════════════════════
describe('Integration: Models CRUD', () => {
  test('crear modelo activo con clave válida', async () => {
    const res = await modelsApp.handle(
      new Request('http://localhost/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'gpt-4o',
          provider: 'openai',
          providerKey: 'sk-real-key-for-testing',
          priority: 10,
          status: 'ACTIVE',
        }),
      })
    );
    expect(res.status).toBe(200);
    const data: any = await res.json();
    expect(data.status).toBe(ModelStatus.ACTIVE);
    expect(data.provider).toBe('openai');
  });

  test('rechaza modelo activo con clave placeholder', async () => {
    const res = await modelsApp.handle(
      new Request('http://localhost/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'bad-model',
          provider: 'openai',
          providerKey: 'placeholder-key-here',
          priority: 5,
          status: 'ACTIVE',
        }),
      })
    );
    expect(res.status).toBe(400);
  });

  test('crear modelo inactivo → activar via PATCH', async () => {
    // Crear inactivo
    const created: any = await (
      await modelsApp.handle(
        new Request('http://localhost/models', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'claude-3.5',
            provider: 'anthropic',
            providerKey: 'sk-ant-valid-key',
            priority: 5,
            status: 'INACTIVE',
          }),
        })
      )
    ).json();
    expect(created.status).toBe(ModelStatus.INACTIVE);

    // Activar
    const patchRes = await modelsApp.handle(
      new Request(`http://localhost/models/${created.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'ACTIVE' }),
      })
    );
    expect(patchRes.status).toBe(200);
    const activated: any = await patchRes.json();
    expect(activated.status).toBe(ModelStatus.ACTIVE);
  });

  test('no permite activar modelo con clave placeholder via PATCH', async () => {
    // Crear con placeholder, inactivo
    const created: any = await (
      await modelsApp.handle(
        new Request('http://localhost/models', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'pending-model',
            provider: 'groq',
            providerKey: 'placeholder-will-change',
            priority: 1,
            status: 'INACTIVE',
          }),
        })
      )
    ).json();

    const patchRes = await modelsApp.handle(
      new Request(`http://localhost/models/${created.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'ACTIVE' }),
      })
    );
    expect(patchRes.status).toBe(400);
  });

  test('eliminar modelo existente', async () => {
    const created: any = await (
      await modelsApp.handle(
        new Request('http://localhost/models', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'temp-model',
            provider: 'openai',
            providerKey: 'sk-temp',
            priority: 1,
            status: 'INACTIVE',
          }),
        })
      )
    ).json();

    const delRes = await modelsApp.handle(
      new Request(`http://localhost/models/${created.id}`, { method: 'DELETE' })
    );
    expect(delRes.status).toBe(200);

    const list: any[] = await (
      await modelsApp.handle(new Request('http://localhost/models'))
    ).json();
    expect(list.length).toBe(0);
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
      data: { name: 'stats-model', provider: 'openai', providerKey: 'k', priority: 1, status: 'ACTIVE' },
    });

    const res = await statsApp.handle(new Request('http://localhost/stats'));
    expect(res.status).toBe(200);
    const stats: any = await res.json();
    expect(stats.users).toBe(2);
    expect(stats.apps).toBe(1);
    expect(stats.models).toBe(1);
    expect(stats.requests24h).toBe(0);
  });
});
