/// <reference types="bun-types" />
import { test, expect, describe, mock, beforeEach } from 'bun:test';
import { Elysia } from 'elysia';
import { appsRoutes } from '../../../src/routes/admin/apps';

// Mock DB
let mockApps: any[] = [];
mock.module('../../../src/db', () => ({
  default: {
    application: {
      findMany: mock((args: any) => {
        let result = [...mockApps];
        if (args?.orderBy?.createdAt === 'desc') {
            // Keep simple mock
        }
        return Promise.resolve(result);
      }),
      create: mock((args: any) => {
        const newApp = { id: Math.random().toString(), ...args.data, createdAt: new Date() };
        mockApps.push(newApp);
        return Promise.resolve(newApp);
      }),
      update: mock((args: any) => {
        const index = mockApps.findIndex(a => a.id === args.where.id);
        if (index !== -1) {
          mockApps[index] = { ...mockApps[index], ...args.data };
          return Promise.resolve(mockApps[index]);
        }
        return Promise.resolve(null);
      }),
      delete: mock((args: any) => {
        const index = mockApps.findIndex(a => a.id === args.where.id);
        if (index !== -1) {
          const deleted = mockApps.splice(index, 1);
          return Promise.resolve(deleted[0]);
        }
        return Promise.resolve(null);
      })
    }
  }
}));

describe('Admin Apps Routes', () => {
  const app = new Elysia().use(appsRoutes);

  beforeEach(() => {
    mockApps = [
      { id: '1', name: 'App 1', clientId: 'cid1', clientSecret: 'cs1', status: 'ACTIVE' }
    ];
  });

  test('GET /apps - should return all applications', async () => {
    const response = await app.handle(new Request('http://localhost/apps'));
    const data: any = await response.json();
    expect(data.length).toBe(1);
    expect(data[0].name).toBe('App 1');
  });

  test('POST /apps - should create a new application', async () => {
    const response = await app.handle(
      new Request('http://localhost/apps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'App 2' })
      })
    );
    const data: any = await response.json();
    expect(data.name).toBe('App 2');
    expect(mockApps.length).toBe(2);
  });

  test('POST /apps - should not allow mass assignment of clientId/clientSecret', async () => {
    const response = await app.handle(
      new Request('http://localhost/apps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Hacked', clientId: 'injected', clientSecret: 'injected' })
      })
    );
    const data: any = await response.json();
    // clientId and clientSecret should NOT be in the created data
    expect(data.name).toBe('Hacked');
    expect(data.clientId).toBeUndefined();
    expect(data.clientSecret).toBeUndefined();
  });

  test('PATCH /apps/:id - should update an application', async () => {
    const response = await app.handle(
      new Request('http://localhost/apps/1', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'App 1 Updated' })
      })
    );
    const data: any = await response.json();
    expect(data.name).toBe('App 1 Updated');
  });

  test('POST /apps/:id/rotate-secret - should rotate secret with 256-bit entropy', async () => {
    const oldSecret = mockApps[0].clientSecret;
    const response = await app.handle(
      new Request('http://localhost/apps/1/rotate-secret', { method: 'POST' })
    );
    const data: any = await response.json();
    expect(data.clientSecret).not.toBe(oldSecret);
    // base64url of 32 bytes = 43 chars
    expect(data.clientSecret.length).toBeGreaterThanOrEqual(43);
  });

  test('DELETE /apps/:id - should delete an application', async () => {
    const response = await app.handle(
      new Request('http://localhost/apps/1', { method: 'DELETE' })
    );
    expect(response.status).toBe(200);
    expect(mockApps.length).toBe(0);
  });
});
