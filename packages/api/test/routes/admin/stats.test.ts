/// <reference types="bun-types" />
import { test, expect, describe, mock, beforeEach } from 'bun:test';
import { Elysia } from 'elysia';

// Mock DB
mock.module('../../../src/db', () => ({
  default: {
    aIModel: { count: mock(() => Promise.resolve(5)) },
    application: { count: mock(() => Promise.resolve(3)) },
    user: { count: mock(() => Promise.resolve(8)) },
  },
}));

import { statsRoutes } from '../../../src/routes/admin/stats.ts';

describe('Admin Stats Routes', () => {
  const app = new Elysia().use(statsRoutes);

  test('GET /stats - should return aggregated counts', async () => {
    const response = await app.handle(new Request('http://localhost/stats'));
    expect(response.status).toBe(200);
    const data: any = await response.json();
    expect(data.models).toBe(5);
    expect(data.apps).toBe(3);
    expect(data.users).toBe(8);
    expect(data.requests24h).toBe(0);
  });
});
