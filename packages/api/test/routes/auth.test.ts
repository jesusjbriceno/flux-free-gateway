import { test, describe, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { Hono } from 'hono';

// Mock DB
let mockUsers: any[] = [];
let mockApps: any[] = [];

mock.module('../../src/db', {
  defaultExport: {
    user: {
      findUnique: mock.fn((args: any) => {
        return Promise.resolve(mockUsers.find(u => u.email === args.where.email) || null);
      }),
      create: mock.fn((args: any) => {
        const user = { id: `u-${Date.now()}`, ...args.data };
        mockUsers.push(user);
        return Promise.resolve(user);
      }),
    },
    application: {
      findUnique: mock.fn((args: any) => {
        return Promise.resolve(mockApps.find(a => a.client_id === args.where.client_id) || null);
      }),
    },
  },
});

// Mock secrets for JWT signing
mock.module('../../src/lib/secrets', {
  namedExports: {
    getSecret: mock.fn(() => 'test-jwt-secret-for-auth-route-tests-1234'),
  }
});

const { authRoutes } = await import('../../src/routes/auth.ts');

describe('Auth Routes', () => {
  beforeEach(() => {
    mockUsers = [
      { id: 'u1', email: 'admin@gmail.com', name: 'Admin', role: 'ADMIN', lang_preference: 'ES' },
    ];
    mockApps = [
      { id: 'app1', name: 'TestApp', client_id: 'cid-123', client_secret: 'secret-abc', status: 'ACTIVE' },
      { id: 'app2', name: 'InactiveApp', client_id: 'cid-inactive', client_secret: 'secret-xyz', status: 'INACTIVE' },
    ];
  });

  // --- POST /auth/app tests ---

  describe('POST /auth/app', () => {
    const createApp = () => new Hono().route('/', authRoutes);

    test('should return JWT for valid app credentials', async () => {
      const app = createApp();
      const response = await app.fetch(
        new Request('http://localhost/auth/app', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ client_id: 'cid-123', client_secret: 'secret-abc' }),
        })
      );
      assert.strictEqual(response.status, 200);
      const data: any = await response.json();
      assert.ok(data.token);
      assert.strictEqual(typeof data.token, 'string');
      assert.strictEqual(data.expires_in, 3600);
    });

    test('should reject invalid client_secret', async () => {
      const app = createApp();
      const response = await app.fetch(
        new Request('http://localhost/auth/app', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ client_id: 'cid-123', client_secret: 'wrong-secret' }),
        })
      );
      assert.strictEqual(response.status, 401);
      const data: any = await response.json();
      assert.ok(data.error.includes('Invalid'));
    });

    test('should reject non-existent client_id', async () => {
      const app = createApp();
      const response = await app.fetch(
        new Request('http://localhost/auth/app', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ client_id: 'nonexistent', client_secret: 'anything' }),
        })
      );
      assert.strictEqual(response.status, 401);
    });

    test('should reject inactive application', async () => {
      const app = createApp();
      const response = await app.fetch(
        new Request('http://localhost/auth/app', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ client_id: 'cid-inactive', client_secret: 'secret-xyz' }),
        })
      );
      assert.strictEqual(response.status, 401);
    });

    test('should reject missing client_secret', async () => {
      const app = createApp();
      const response = await app.fetch(
        new Request('http://localhost/auth/app', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ client_id: 'cid-123' }),
        })
      );
      // Zod validation rejects missing client_secret → 400
      assert.ok(response.status >= 400);
    });

    test('timing-safe comparison: same-length wrong secret should be rejected', async () => {
      const app = createApp();
      const response = await app.fetch(
        new Request('http://localhost/auth/app', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ client_id: 'cid-123', client_secret: 'secret-xyz' }),
        })
      );
      assert.strictEqual(response.status, 401);
    });
  });

  // --- GET /auth/google tests ---
  describe('GET /auth/google', () => {
    test('should redirect to Google OAuth when configured', async () => {
      const origClientId = process.env.GOOGLE_CLIENT_ID;
      process.env.GOOGLE_CLIENT_ID = 'test-client-id.apps.googleusercontent.com';
      
      const app = new Hono().route('/', authRoutes);
      const response = await app.fetch(
        new Request('http://localhost/auth/google')
      );
      
      // Should be a redirect (302)
      assert.strictEqual(response.status, 302);
      const location = response.headers.get('location');
      assert.ok(location?.includes('accounts.google.com'));
      assert.ok(location?.includes('test-client-id'));
      
      // Restore
      if (origClientId) process.env.GOOGLE_CLIENT_ID = origClientId;
      else delete process.env.GOOGLE_CLIENT_ID;
    });

    test('should throw error when Google Client ID not configured', async () => {
      const origClientId = process.env.GOOGLE_CLIENT_ID;
      process.env.GOOGLE_CLIENT_ID = 'REPLACE_WITH_YOUR_CLIENT_ID';
      
      const app = new Hono().route('/', authRoutes);
      const response = await app.fetch(
        new Request('http://localhost/auth/google')
      );
      
      assert.strictEqual(response.status, 500);
      
      if (origClientId) process.env.GOOGLE_CLIENT_ID = origClientId;
      else delete process.env.GOOGLE_CLIENT_ID;
    });
  });
});
