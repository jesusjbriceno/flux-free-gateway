/**
 * Integration Test Setup — helpers para tests con BD real
 *
 * Uso:
 *   import { setupTestDB, teardownTestDB, getTestPrisma, createTestApp } from './setup';
 *
 * Requiere docker-compose.test.yml corriendo: (puertos 5433 / 6380)
 *   docker compose -f docker-compose.test.yml up -d
 */

import { PrismaClient } from '../../src/generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
import { Hono } from 'hono';
import * as jose from 'jose';

const TEST_DATABASE_URL =
  process.env.DATABASE_URL ??
  'postgresql://test_user:test_pass@localhost:5433/aura_test_db?schema=public';
const TEST_JWT_SECRET = process.env.JWT_SECRET ?? 'test-jwt-secret-for-integration-tests-only';

let prisma: PrismaClient;

/**
 * Inicializa Prisma contra la BD de test y ejecuta las migraciones.
 * Llámalo en un `beforeAll()`.
 */
export async function setupTestDB(): Promise<PrismaClient> {
  const adapter = new PrismaPg({ connectionString: TEST_DATABASE_URL });
  prisma = new PrismaClient({ adapter });

  // Verificar conectividad
  try {
    await prisma.$queryRawUnsafe('SELECT 1');
  } catch (err) {
    throw new Error(
      `No se pudo conectar a la BD de test en ${TEST_DATABASE_URL}. ` +
        `¿Está docker-compose.test.yml levantado?\n` +
        `Ejecuta: docker compose -f docker-compose.test.yml up -d\n` +
        `Error original: ${err}`
    );
  }

  return prisma;
}

/**
 * Limpia todos los registros de todas las tablas (truncate).
 * Útil en `beforeEach()` para aislar tests.
 */
export async function cleanDB(): Promise<void> {
  // Orden inverso a dependencias (ninguna FK en este schema, pero por convención)
  await prisma.aIModel.deleteMany();
  await prisma.application.deleteMany();
  await prisma.user.deleteMany();
}

/**
 * Cierra la conexión Prisma.
 * Llámalo en un `afterAll()`.
 */
export async function teardownTestDB(): Promise<void> {
  if (prisma) {
    await cleanDB();
    await prisma.$disconnect();
  }
}

/**
 * Devuelve la instancia de Prisma de test.
 */
export function getTestPrisma(): PrismaClient {
  if (!prisma) throw new Error('Llama a setupTestDB() primero.');
  return prisma;
}

/**
 * Genera un JWT de test con el rol y email dados.
 */
export async function generateTestJWT(payload: {
  email: string;
  role: string;
  name?: string;
}): Promise<string> {
  const secret = new TextEncoder().encode(TEST_JWT_SECRET);
  return new jose.SignJWT(payload as Record<string, unknown>)
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('1h')
    .sign(secret);
}

/**
 * Crea un helper para hacer requests autenticadas a una app Hono.
 */
export function createAuthRequest(app: Hono, token: string) {
  return {
    get: (path: string) =>
      app.fetch(
        new Request(`http://localhost${path}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
      ),

    post: (path: string, body: any) =>
      app.fetch(
        new Request(`http://localhost${path}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(body),
        })
      ),

    patch: (path: string, body: any) =>
      app.fetch(
        new Request(`http://localhost${path}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(body),
        })
      ),

    delete: (path: string) =>
      app.fetch(
        new Request(`http://localhost${path}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        })
      ),
  };
}
