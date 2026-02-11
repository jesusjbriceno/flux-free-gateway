import { test, describe, mock } from 'node:test';
import assert from 'node:assert/strict';
import { Hono } from 'hono';

// Mock DB
mock.module('../../src/db', {
  defaultExport: {
    application: {
      findUnique: mock.fn((args: any) => {
        if (args.where.clientId === 'valid-id') {
          return Promise.resolve({
            id: 'app-1',
            name: 'Test App',
            clientSecret: 'valid-secret'
          });
        }
        return Promise.resolve(null);
      })
    }
  }
});

// Mock secrets to provide a known JWT secret for testing
mock.module('../../src/lib/secrets', {
  namedExports: {
    getSecret: mock.fn(() => 'test-jwt-secret-for-unit-tests-1234567890'),
  }
});

// Import AFTER mocks
const { authGuard, adminGuard, signJwt } = await import('../../src/middleware/auth.ts');

describe('Auth Middleware', () => {
  const createTestApp = () => {
    return new Hono()
      .use('*', authGuard)
      .use('/api/v1/admin/*', adminGuard)
      .get('/api/v1/test', (c) => c.json({ user: c.get('user') }))
      .get('/api/v1/admin/test', (c) => c.json({ status: 'ok' }));
  };

  test('should allow valid JWT (ADMIN)', async () => {
    const token = await signJwt({ id: 'u1', role: 'ADMIN' });
    const app = createTestApp();
    const response = await app.fetch(
      new Request('http://localhost/api/v1/test', {
        headers: { 'authorization': `Bearer ${token}` }
      })
    );
    assert.strictEqual(response.status, 200);
    const data: any = await response.json();
    assert.strictEqual(data.user.id, 'u1');
    assert.strictEqual(data.user.role, 'ADMIN');
  });

  test('should allow valid App Credentials', async () => {
    const app = createTestApp();
    const response = await app.fetch(
      new Request('http://localhost/api/v1/test', {
        headers: { 
          'x-client-id': 'valid-id',
          'x-client-secret': 'valid-secret'
        }
      })
    );
    assert.strictEqual(response.status, 200);
    const data: any = await response.json();
    assert.strictEqual(data.user.role, 'APP');
  });

  test('should deny access without auth', async () => {
    const app = createTestApp();
    const response = await app.fetch(
      new Request('http://localhost/api/v1/test')
    );
    assert.strictEqual(response.status, 401);
  });

  test('should deny APP user from admin routes', async () => {
    const token = await signJwt({ id: 'u2', role: 'APP' });
    const app = createTestApp();
    const response = await app.fetch(
      new Request('http://localhost/api/v1/admin/test', {
        headers: { 'authorization': `Bearer ${token}` }
      })
    );
    assert.strictEqual(response.status, 403);
  });

  test('should allow ROOT user to admin routes', async () => {
    const token = await signJwt({ id: 'u3', role: 'ROOT' });
    const app = createTestApp();
    const response = await app.fetch(
      new Request('http://localhost/api/v1/admin/test', {
        headers: { 'authorization': `Bearer ${token}` }
      })
    );
    assert.strictEqual(response.status, 200);
  });
});
