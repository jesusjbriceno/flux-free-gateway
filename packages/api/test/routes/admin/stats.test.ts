import { test, describe, mock } from 'node:test';
import assert from 'node:assert/strict';
import { Hono } from 'hono';

// Mock DB
mock.module('../../../src/db', {
  defaultExport: {
    aIModel: { count: mock.fn(() => Promise.resolve(5)) },
    application: { count: mock.fn(() => Promise.resolve(3)) },
    user: { count: mock.fn(() => Promise.resolve(8)) },
  },
});

const { statsRoutes } = await import('../../../src/routes/admin/stats.ts');

describe('Admin Stats Routes', () => {
  const app = new Hono().route('/', statsRoutes);

  test('GET /stats - should return aggregated counts', async () => {
    const response = await app.fetch(new Request('http://localhost/stats'));
    assert.strictEqual(response.status, 200);
    const data: any = await response.json();
    assert.strictEqual(data.models, 5);
    assert.strictEqual(data.apps, 3);
    assert.strictEqual(data.users, 8);
    assert.strictEqual(data.requests_24h, 0);
  });
});
