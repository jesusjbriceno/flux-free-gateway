import { test, describe, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { Hono } from 'hono';

// Mock DB
let mockApps: any[] = [];
mock.module('../../../src/db', {
  defaultExport: {
    application: {
      findMany: mock.fn((args: any) => {
        let result = [...mockApps];
        return Promise.resolve(result);
      }),
      create: mock.fn((args: any) => {
        const newApp = { id: Math.random().toString(), ...args.data, created_at: new Date() };
        mockApps.push(newApp);
        return Promise.resolve(newApp);
      }),
      update: mock.fn((args: any) => {
        const index = mockApps.findIndex(a => a.id === args.where.id);
        if (index !== -1) {
          mockApps[index] = { ...mockApps[index], ...args.data };
          return Promise.resolve(mockApps[index]);
        }
        return Promise.resolve(null);
      }),
      delete: mock.fn((args: any) => {
        const index = mockApps.findIndex(a => a.id === args.where.id);
        if (index !== -1) {
          const deleted = mockApps.splice(index, 1);
          return Promise.resolve(deleted[0]);
        }
        return Promise.resolve(null);
      })
    }
  }
});

const { appsRoutes } = await import('../../../src/routes/admin/apps.ts');

describe('Admin Apps Routes', () => {
  const app = new Hono().route('/', appsRoutes);

  beforeEach(() => {
    mockApps = [
      { id: '1', name: 'App 1', client_id: 'cid1', client_secret: 'cs1', status: 'ACTIVE' }
    ];
  });

  test('GET /apps - should return all applications', async () => {
    const response = await app.fetch(new Request('http://localhost/apps'));
    const data: any = await response.json();
    assert.strictEqual(data.length, 1);
    assert.strictEqual(data[0].name, 'App 1');
  });

  test('POST /apps - should create a new application', async () => {
    const response = await app.fetch(
      new Request('http://localhost/apps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'App 2' })
      })
    );
    const data: any = await response.json();
    assert.strictEqual(data.name, 'App 2');
    assert.strictEqual(mockApps.length, 2);
  });

  test('POST /apps - should not allow mass assignment of clientId/clientSecret', async () => {
    const response = await app.fetch(
      new Request('http://localhost/apps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Hacked', client_id: 'injected', client_secret: 'injected' })
      })
    );
    const data: any = await response.json();
    assert.strictEqual(data.name, 'Hacked');
    assert.strictEqual(data.client_id, undefined);
    assert.strictEqual(data.client_secret, undefined);
  });

  test('PATCH /apps/:id - should update an application', async () => {
    const response = await app.fetch(
      new Request('http://localhost/apps/1', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'App 1 Updated' })
      })
    );
    const data: any = await response.json();
    assert.strictEqual(data.name, 'App 1 Updated');
  });

  test('POST /apps/:id/rotate-secret - should rotate secret with 256-bit entropy', async () => {
    const oldSecret = mockApps[0].client_secret;
    const response = await app.fetch(
      new Request('http://localhost/apps/1/rotate-secret', { method: 'POST' })
    );
    const data: any = await response.json();
    assert.notStrictEqual(data.client_secret, oldSecret);
    assert.ok(data.client_secret.length >= 43);
  });

  test('DELETE /apps/:id - should delete an application', async () => {
    const response = await app.fetch(
      new Request('http://localhost/apps/1', { method: 'DELETE' })
    );
    assert.strictEqual(response.status, 200);
    assert.strictEqual(mockApps.length, 0);
  });
});
