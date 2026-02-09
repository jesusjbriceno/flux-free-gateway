/// <reference types="bun-types" />
import { test, expect, describe, mock, beforeEach } from 'bun:test';
import { Elysia } from 'elysia';
import { usersRoutes } from '../../../src/routes/admin/users';

// Mock DB
let mockUsers: any[] = [];
mock.module('../../../src/db', () => ({
  default: {
    user: {
      findMany: mock(() => Promise.resolve(mockUsers)),
      create: mock((args: any) => {
        const newUser = { id: Math.random().toString(), ...args.data };
        mockUsers.push(newUser);
        return Promise.resolve(newUser);
      }),
      update: mock((args: any) => {
        const index = mockUsers.findIndex(u => u.id === args.where.id);
        if (index !== -1) {
          mockUsers[index] = { ...mockUsers[index], ...args.data };
          return Promise.resolve(mockUsers[index]);
        }
        return Promise.resolve(null);
      }),
      delete: mock((args: any) => {
          const index = mockUsers.findIndex(u => u.id === args.where.id);
          if (index !== -1) {
            const deleted = mockUsers.splice(index, 1);
            return Promise.resolve(deleted[0]);
          }
          return Promise.resolve(null);
      })
    }
  }
}));

// Mock Redis
mock.module('../../../src/lib/redis', () => ({
    ensureRedis: mock(() => Promise.resolve({
        set: mock(() => Promise.resolve())
    }))
}));

describe('Admin Users Routes', () => {
  const app = new Elysia().use(usersRoutes);

  beforeEach(() => {
    mockUsers = [
      { id: '1', email: 'test@gmail.com', name: 'Test User', role: 'ADMIN', lang_preference: 'ES' }
    ];
  });

  test('GET /users - should return all users', async () => {
    const response = await app.handle(new Request('http://localhost/users'));
    const data: any = await response.json();
    expect(data.length).toBe(1);
    expect(data[0].email).toBe('test@gmail.com');
  });

  test('POST /users - should create a new user with @gmail.com', async () => {
    const response = await app.handle(
      new Request('http://localhost/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'new@gmail.com', name: 'New User', lang_preference: 'EN' })
      })
    );
    const data: any = await response.json();
    expect(data.email).toBe('new@gmail.com');
    expect(mockUsers.length).toBe(2);
  });

  test('POST /users - should reject non-gmail.com email', async () => {
    const response = await app.handle(
      new Request('http://localhost/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'bad@outlook.com', name: 'Bad User', lang_preference: 'EN' })
      })
    );
    expect(response.status).toBe(400);
    const data: any = await response.json();
    expect(data.error).toContain('gmail.com');
  });

  test('PATCH /me/language - should update user language', async () => {
    const appWithAuth = new Elysia()
        .derive(() => ({ user: { id: '1' } }))
        .use(usersRoutes);

    const response = await appWithAuth.handle(
      new Request('http://localhost/me/language', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang: 'EN' })
      })
    );
    const data: any = await response.json();
    expect(data.success).toBe(true);
    expect(mockUsers[0].lang_preference).toBe('EN');
  });

  test('DELETE /users/:id - should delete a user', async () => {
     const response = await app.handle(
       new Request('http://localhost/users/1', { method: 'DELETE' })
     );
     expect(response.status).toBe(200);
     expect(mockUsers.length).toBe(0);
  });
});
