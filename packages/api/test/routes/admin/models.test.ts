import { test, describe, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { Hono } from 'hono';
const { ModelStatus } = await import('../../../src/generated/prisma/client.ts');

// Mock DB — used by both the routes AND the real ModelManager internally
let mockModels: any[] = [];
mock.module('../../../src/db', {
  defaultExport: {
    aIModel: {
      findMany: mock.fn(() => Promise.resolve([...mockModels])),
      findUnique: mock.fn((args: any) => {
        return Promise.resolve(mockModels.find(m => m.id === args.where.id) || null);
      }),
      create: mock.fn((args: any) => {
        const newModel = { id: `m-${Date.now()}`, ...args.data, created_at: new Date(), updated_at: new Date() };
        mockModels.push(newModel);
        return Promise.resolve(newModel);
      }),
      update: mock.fn((args: any) => {
        const index = mockModels.findIndex(m => m.id === args.where.id);
        if (index !== -1) {
          mockModels[index] = { ...mockModels[index], ...args.data };
          return Promise.resolve(mockModels[index]);
        }
        return Promise.resolve(null);
      }),
      delete: mock.fn((args: any) => {
        const index = mockModels.findIndex(m => m.id === args.where.id);
        if (index !== -1) {
          const deleted = mockModels.splice(index, 1);
          return Promise.resolve(deleted[0]);
        }
        return Promise.resolve(null);
      }),
    },
  },
});

// Mock Redis — ModelManager.syncModels() uses redis internally
mock.module('redis', {
  namedExports: {
    createClient: () => ({
      connect: mock.fn(() => Promise.resolve()),
      get: mock.fn(() => Promise.resolve(null)),
      set: mock.fn(() => Promise.resolve()),
      incr: mock.fn(() => Promise.resolve(1)),
      isOpen: false,
    }),
  },
});

const { modelsRoutes } = await import('../../../src/routes/admin/models.ts');

describe('Admin Models Routes', () => {
  const app = new Hono().route('/', modelsRoutes);

  beforeEach(() => {
    mockModels = [
      {
        id: 'm1',
        name: 'gpt-4o',
        provider: 'openai',
        provider_key: 'sk-real-key-123',
        status: ModelStatus.ACTIVE,
        priority: 10,
        config: {},
      },
      {
        id: 'm2',
        name: 'claude-3',
        provider: 'anthropic',
        provider_key: 'sk-ant-key-456',
        status: ModelStatus.INACTIVE,
        priority: 5,
        config: {},
      },
    ];
  });

  test('GET /models - should return all models', async () => {
    const response = await app.fetch(new Request('http://localhost/models'));
    assert.strictEqual(response.status, 200);
    const data: any = await response.json();
    assert.strictEqual(data.length, 2);
    assert.strictEqual(data[0].name, 'gpt-4o');
  });

  test('POST /models - should create a new model', async () => {
    const response = await app.fetch(
      new Request('http://localhost/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'llama-3',
          provider: 'groq',
          provider_key: 'gsk-real-key',
          priority: 3,
          status: 'ACTIVE',
        }),
      })
    );
    assert.strictEqual(response.status, 200);
    const data: any = await response.json();
    assert.strictEqual(data.name, 'llama-3');
    assert.strictEqual(data.provider, 'groq');
  });

  test('POST /models - should reject ACTIVE model with placeholder key', async () => {
    const response = await app.fetch(
      new Request('http://localhost/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'bad-model',
          provider: 'openai',
          provider_key: 'placeholder-key',
          priority: 1,
          status: 'ACTIVE',
        }),
      })
    );
    assert.strictEqual(response.status, 400);
    const data: any = await response.json();
    assert.ok(data.error.includes('placeholder'));
  });

  test('POST /models - should reject ACTIVE model with empty key', async () => {
    const response = await app.fetch(
      new Request('http://localhost/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'bad-model',
          provider: 'openai',
          provider_key: '',
          priority: 1,
          status: 'ACTIVE',
        }),
      })
    );
    assert.strictEqual(response.status, 400);
  });

  test('PATCH /models/:id - should update a model', async () => {
    const response = await app.fetch(
      new Request('http://localhost/models/m1', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'gpt-4o-updated', priority: 20 }),
      })
    );
    assert.strictEqual(response.status, 200);
    const data: any = await response.json();
    assert.strictEqual(data.name, 'gpt-4o-updated');
    assert.strictEqual(data.priority, 20);
  });

  test('PATCH /models/:id - should not allow activation with placeholder key', async () => {
    mockModels[1].provider_key = 'placeholder-key';

    const response = await app.fetch(
      new Request('http://localhost/models/m2', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'ACTIVE' }),
      })
    );
    assert.strictEqual(response.status, 400);
    const data: any = await response.json();
    assert.ok(data.error.includes('placeholder'));
  });

  test('PATCH /models/:id - should validate body schema (rejects invalid types)', async () => {
    const response = await app.fetch(
      new Request('http://localhost/models/m1', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priority: 'not-a-number' }),
      })
    );
    assert.strictEqual(response.status, 422);
  });

  test('DELETE /models/:id - should delete a model', async () => {
    const response = await app.fetch(
      new Request('http://localhost/models/m1', { method: 'DELETE' })
    );
    assert.strictEqual(response.status, 200);
    assert.strictEqual(mockModels.length, 1);
  });

  test('POST /models - should not allow mass assignment of id/created_at', async () => {
    const response = await app.fetch(
      new Request('http://localhost/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'safe-model',
          provider: 'groq',
          provider_key: 'gsk-safe',
          priority: 1,
          status: 'INACTIVE',
          id: 'injected-id',
          created_at: '2020-01-01',
        }),
      })
    );
    const data: any = await response.json();
    assert.strictEqual(data.name, 'safe-model');
    assert.notStrictEqual(data.id, 'injected-id');
  });
});
