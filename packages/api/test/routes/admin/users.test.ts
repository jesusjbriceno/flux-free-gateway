import { test, describe, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { Hono } from 'hono';

// Mock DB
let mockUsers: any[] = [];
mock.module('../../../src/db', {
  defaultExport: {
    user: {
      findMany: mock.fn(() => Promise.resolve(mockUsers)),
      create: mock.fn((args: any) => {
        const newUser = { id: Math.random().toString(), ...args.data };
        mockUsers.push(newUser);
        return Promise.resolve(newUser);
      }),
      update: mock.fn((args: any) => {
        const index = mockUsers.findIndex(u => u.id === args.where.id);
        if (index !== -1) {
          mockUsers[index] = { ...mockUsers[index], ...args.data };
          return Promise.resolve(mockUsers[index]);
        }
        return Promise.resolve(null);
      }),
      delete: mock.fn((args: any) => {
          const index = mockUsers.findIndex(u => u.id === args.where.id);
          if (index !== -1) {
            const deleted = mockUsers.splice(index, 1);
            return Promise.resolve(deleted[0]);
          }
          return Promise.resolve(null);
      })
    }
  }
});

// Mock Redis
mock.module('../../../src/lib/redis', {
    namedExports: {
        ensureRedis: mock.fn(() => Promise.resolve({
            set: mock.fn(() => Promise.resolve())
        }))
    }
});

const { usersRoutes } = await import('../../../src/routes/admin/users.ts');

describe('Admin Users Routes', () => {
  const app = new Hono().route('/', usersRoutes);

  beforeEach(() => {
    mockUsers = [
      { id: '1', email: 'test@gmail.com', name: 'Test User', role: 'ADMIN', lang_preference: 'ES' }
    ];
  });

  test('GET /users - should return all users', async () => {
    const response = await app.fetch(new Request('http://localhost/users'));
    const data: any = await response.json();
    assert.strictEqual(data.length, 1);
    assert.strictEqual(data[0].email, 'test@gmail.com');
  });

  test('POST /users - should create a new user with @gmail.com', async () => {
    const response = await app.fetch(
      new Request('http://localhost/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'new@gmail.com', name: 'New User', lang_preference: 'EN' })
      })
    );
    const data: any = await response.json();
    assert.strictEqual(data.email, 'new@gmail.com');
    assert.strictEqual(mockUsers.length, 2);
  });

  test('POST /users - should reject non-gmail.com email', async () => {
    const response = await app.fetch(
      new Request('http://localhost/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'bad@outlook.com', name: 'Bad User', lang_preference: 'EN' })
      })
    );
    assert.strictEqual(response.status, 400);
    const data: any = await response.json();
    assert.ok(data.error.includes('gmail.com'));
  });

  test('PATCH /me/language - should update user language', async () => {
    // Create app with user context injected before the routes
    const appWithAuth = new Hono();
    appWithAuth.use('*', async (c, next) => {
      c.set('user' as never, { id: '1' } as never);
      await next();
    });
    appWithAuth.route('/', usersRoutes);

    const response = await appWithAuth.fetch(
      new Request('http://localhost/me/language', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang: 'EN' })
      })
    );
    const data: any = await response.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(mockUsers[0].lang_preference, 'EN');
  });

  test('DELETE /users/:id - should delete a user', async () => {
     const response = await app.fetch(
       new Request('http://localhost/users/1', { method: 'DELETE' })
     );
     assert.strictEqual(response.status, 200);
     assert.strictEqual(mockUsers.length, 0);
  });
});
