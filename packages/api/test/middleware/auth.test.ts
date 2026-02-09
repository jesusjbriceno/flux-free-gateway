/// <reference types="bun-types" />
import { test, expect, describe, mock } from 'bun:test';
import { Elysia } from 'elysia';
import { authGuard } from '../../src/middleware/auth';

// Mock DB
mock.module('../../src/db', () => ({
  default: {
    application: {
      findUnique: mock((args: any) => {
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
}));

describe('Auth Middleware', () => {
  // Helper to create test app with mock jwt
  const createTestApp = (payload: any = null) => {
    return new Elysia()
      .derive(() => ({
        jwt: {
          verify: async (token: string) => {
            if (token === 'valid-token') return payload;
            return null;
          }
        }
      }))
      .use(authGuard)
      .get('/api/v1/test', ({ user }: any) => ({ user }))
      .get('/api/v1/admin/test', () => ({ status: 'ok' }));
  };

  test('should allow valid JWT (ADMIN)', async () => {
    const app = createTestApp({ id: 'u1', role: 'ADMIN' });
    const response = await app.handle(
      new Request('http://localhost/api/v1/test', {
        headers: { 'authorization': 'Bearer valid-token' }
      })
    );
    expect(response.status).toBe(200);
    const data: any = await response.json();
    expect(data.user.id).toBe('u1');
    expect(data.user.role).toBe('ADMIN');
  });

  test('should allow valid App Credentials', async () => {
    const app = createTestApp();
    const response = await app.handle(
      new Request('http://localhost/api/v1/test', {
        headers: { 
          'x-client-id': 'valid-id',
          'x-client-secret': 'valid-secret'
        }
      })
    );
    expect(response.status).toBe(200);
    const data: any = await response.json();
    expect(data.user.role).toBe('APP');
  });

  test('should deny access without auth', async () => {
    const app = createTestApp();
    const response = await app.handle(
      new Request('http://localhost/api/v1/test')
    );
    expect(response.status).toBe(401);
  });

  test('should deny APP user from admin routes', async () => {
    const app = createTestApp({ id: 'u2', role: 'APP' });
    const response = await app.handle(
      new Request('http://localhost/api/v1/admin/test', {
        headers: { 'authorization': 'Bearer valid-token' }
      })
    );
    expect(response.status).toBe(403);
  });

  test('should allow ROOT user to admin routes', async () => {
    const app = createTestApp({ id: 'u3', role: 'ROOT' });
    const response = await app.handle(
      new Request('http://localhost/api/v1/admin/test', {
        headers: { 'authorization': 'Bearer valid-token' }
      })
    );
    expect(response.status).toBe(200);
  });
});
