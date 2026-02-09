/// <reference types="bun-types" />
import { test, expect, describe, mock, beforeEach } from 'bun:test';
import { Elysia } from 'elysia';
import { jwt } from '@elysiajs/jwt';

// Mock DB
let mockUsers: any[] = [];
let mockApps: any[] = [];

mock.module('../../src/db', () => ({
  default: {
    user: {
      findUnique: mock((args: any) => {
        return Promise.resolve(mockUsers.find(u => u.email === args.where.email) || null);
      }),
      create: mock((args: any) => {
        const user = { id: `u-${Date.now()}`, ...args.data };
        mockUsers.push(user);
        return Promise.resolve(user);
      }),
    },
    application: {
      findUnique: mock((args: any) => {
        return Promise.resolve(mockApps.find(a => a.clientId === args.where.clientId) || null);
      }),
    },
  },
}));

import { authRoutes } from '../../src/routes/auth';

describe('Auth Routes', () => {
  beforeEach(() => {
    mockUsers = [
      { id: 'u1', email: 'admin@gmail.com', name: 'Admin', role: 'ADMIN', lang_preference: 'ES' },
    ];
    mockApps = [
      { id: 'app1', name: 'TestApp', clientId: 'cid-123', clientSecret: 'secret-abc', status: 'ACTIVE' },
      { id: 'app2', name: 'InactiveApp', clientId: 'cid-inactive', clientSecret: 'secret-xyz', status: 'INACTIVE' },
    ];
  });

  // --- POST /auth/app tests ---

  describe('POST /auth/app', () => {
    const createApp = () =>
      new Elysia()
        .use(authRoutes);

    test('should return JWT for valid app credentials', async () => {
      const app = createApp();
      const response = await app.handle(
        new Request('http://localhost/auth/app', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clientId: 'cid-123', clientSecret: 'secret-abc' }),
        })
      );
      expect(response.status).toBe(200);
      const data: any = await response.json();
      expect(data.token).toBeDefined();
      expect(typeof data.token).toBe('string');
      expect(data.expires_in).toBe(3600);
    });

    test('should reject invalid clientSecret', async () => {
      const app = createApp();
      const response = await app.handle(
        new Request('http://localhost/auth/app', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clientId: 'cid-123', clientSecret: 'wrong-secret' }),
        })
      );
      expect(response.status).toBe(401);
      const data: any = await response.json();
      expect(data.error).toContain('Invalid');
    });

    test('should reject non-existent clientId', async () => {
      const app = createApp();
      const response = await app.handle(
        new Request('http://localhost/auth/app', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clientId: 'nonexistent', clientSecret: 'anything' }),
        })
      );
      expect(response.status).toBe(401);
    });

    test('should reject inactive application', async () => {
      const app = createApp();
      const response = await app.handle(
        new Request('http://localhost/auth/app', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clientId: 'cid-inactive', clientSecret: 'secret-xyz' }),
        })
      );
      expect(response.status).toBe(401);
    });

    test('should reject request with missing body fields', async () => {
      const app = createApp();
      const response = await app.handle(
        new Request('http://localhost/auth/app', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clientId: 'cid-123' }),
        })
      );
      // Elysia's TypeBox validation should reject missing clientSecret
      expect(response.status).toBe(422);
    });

    test('timing-safe comparison: same-length wrong secret should be rejected', async () => {
      const app = createApp();
      // secret-abc has 10 chars, create a same-length wrong secret
      const response = await app.handle(
        new Request('http://localhost/auth/app', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clientId: 'cid-123', clientSecret: 'secret-xyz' }),
        })
      );
      expect(response.status).toBe(401);
    });
  });

  // --- GET /auth/google tests ---
  describe('GET /auth/google', () => {
    test('should redirect to Google OAuth when configured', async () => {
      const origClientId = process.env.GOOGLE_CLIENT_ID;
      process.env.GOOGLE_CLIENT_ID = 'test-client-id.apps.googleusercontent.com';
      
      const app = new Elysia().use(authRoutes);
      const response = await app.handle(
        new Request('http://localhost/auth/google')
      );
      
      // Should be a redirect (302)
      expect(response.status).toBe(302);
      const location = response.headers.get('location');
      expect(location).toContain('accounts.google.com');
      expect(location).toContain('test-client-id');
      
      // Restore
      if (origClientId) process.env.GOOGLE_CLIENT_ID = origClientId;
      else delete process.env.GOOGLE_CLIENT_ID;
    });

    test('should throw error when Google Client ID not configured', async () => {
      const origClientId = process.env.GOOGLE_CLIENT_ID;
      process.env.GOOGLE_CLIENT_ID = 'REPLACE_WITH_YOUR_CLIENT_ID';
      
      const app = new Elysia().use(authRoutes);
      const response = await app.handle(
        new Request('http://localhost/auth/google')
      );
      
      expect(response.status).toBe(500);
      
      if (origClientId) process.env.GOOGLE_CLIENT_ID = origClientId;
      else delete process.env.GOOGLE_CLIENT_ID;
    });
  });
});
