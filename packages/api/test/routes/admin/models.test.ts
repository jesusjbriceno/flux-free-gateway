/// <reference types="bun-types" />
import { test, expect, describe, mock, beforeEach } from 'bun:test';
import { Elysia } from 'elysia';
import { ModelStatus } from '../../../src/generated/prisma/client';

// Mock DB — used by both the routes AND the real ModelManager internally
let mockModels: any[] = [];
mock.module('../../../src/db', () => ({
  default: {
    aIModel: {
      findMany: mock(() => Promise.resolve([...mockModels])),
      findUnique: mock((args: any) => {
        return Promise.resolve(mockModels.find(m => m.id === args.where.id) || null);
      }),
      create: mock((args: any) => {
        const newModel = { id: `m-${Date.now()}`, ...args.data, createdAt: new Date(), updatedAt: new Date() };
        mockModels.push(newModel);
        return Promise.resolve(newModel);
      }),
      update: mock((args: any) => {
        const index = mockModels.findIndex(m => m.id === args.where.id);
        if (index !== -1) {
          mockModels[index] = { ...mockModels[index], ...args.data };
          return Promise.resolve(mockModels[index]);
        }
        return Promise.resolve(null);
      }),
      delete: mock((args: any) => {
        const index = mockModels.findIndex(m => m.id === args.where.id);
        if (index !== -1) {
          const deleted = mockModels.splice(index, 1);
          return Promise.resolve(deleted[0]);
        }
        return Promise.resolve(null);
      }),
    },
  },
}));

// Mock Redis — ModelManager.syncModels() uses redis internally
mock.module('redis', () => ({
  createClient: () => ({
    connect: mock(() => Promise.resolve()),
    get: mock(() => Promise.resolve(null)),
    set: mock(() => Promise.resolve()),
    incr: mock(() => Promise.resolve(1)),
    isOpen: false,
  }),
}));

import { modelsRoutes } from '../../../src/routes/admin/models.ts';

describe('Admin Models Routes', () => {
  const app = new Elysia().use(modelsRoutes);

  beforeEach(() => {
    mockModels = [
      {
        id: 'm1',
        name: 'gpt-4o',
        provider: 'openai',
        providerKey: 'sk-real-key-123',
        status: ModelStatus.ACTIVE,
        priority: 10,
        config: {},
      },
      {
        id: 'm2',
        name: 'claude-3',
        provider: 'anthropic',
        providerKey: 'sk-ant-key-456',
        status: ModelStatus.INACTIVE,
        priority: 5,
        config: {},
      },
    ];
  });

  test('GET /models - should return all models', async () => {
    const response = await app.handle(new Request('http://localhost/models'));
    expect(response.status).toBe(200);
    const data: any = await response.json();
    expect(data.length).toBe(2);
    expect(data[0].name).toBe('gpt-4o');
  });

  test('POST /models - should create a new model', async () => {
    const response = await app.handle(
      new Request('http://localhost/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'llama-3',
          provider: 'groq',
          providerKey: 'gsk-real-key',
          priority: 3,
          status: 'ACTIVE',
        }),
      })
    );
    expect(response.status).toBe(200);
    const data: any = await response.json();
    expect(data.name).toBe('llama-3');
    expect(data.provider).toBe('groq');
  });

  test('POST /models - should reject ACTIVE model with placeholder key', async () => {
    const response = await app.handle(
      new Request('http://localhost/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'bad-model',
          provider: 'openai',
          providerKey: 'placeholder-key',
          priority: 1,
          status: 'ACTIVE',
        }),
      })
    );
    expect(response.status).toBe(400);
    const data: any = await response.json();
    expect(data.error).toContain('placeholder');
  });

  test('POST /models - should reject ACTIVE model with empty key', async () => {
    const response = await app.handle(
      new Request('http://localhost/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'bad-model',
          provider: 'openai',
          providerKey: '',
          priority: 1,
          status: 'ACTIVE',
        }),
      })
    );
    expect(response.status).toBe(400);
  });

  test('PATCH /models/:id - should update a model', async () => {
    const response = await app.handle(
      new Request('http://localhost/models/m1', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'gpt-4o-updated', priority: 20 }),
      })
    );
    expect(response.status).toBe(200);
    const data: any = await response.json();
    expect(data.name).toBe('gpt-4o-updated');
    expect(data.priority).toBe(20);
  });

  test('PATCH /models/:id - should not allow activation with placeholder key', async () => {
    mockModels[1].providerKey = 'placeholder-key';

    const response = await app.handle(
      new Request('http://localhost/models/m2', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'ACTIVE' }),
      })
    );
    expect(response.status).toBe(400);
    const data: any = await response.json();
    expect(data.error).toContain('placeholder');
  });

  test('PATCH /models/:id - should validate body schema (rejects invalid types)', async () => {
    const response = await app.handle(
      new Request('http://localhost/models/m1', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priority: 'not-a-number' }),
      })
    );
    expect(response.status).toBe(422);
  });

  test('DELETE /models/:id - should delete a model', async () => {
    const response = await app.handle(
      new Request('http://localhost/models/m1', { method: 'DELETE' })
    );
    expect(response.status).toBe(200);
    expect(mockModels.length).toBe(1);
  });

  test('POST /models - should not allow mass assignment of id/createdAt', async () => {
    const response = await app.handle(
      new Request('http://localhost/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'safe-model',
          provider: 'groq',
          providerKey: 'gsk-safe',
          priority: 1,
          status: 'INACTIVE',
          id: 'injected-id',
          createdAt: '2020-01-01',
        }),
      })
    );
    const data: any = await response.json();
    expect(data.name).toBe('safe-model');
    expect(data.id).not.toBe('injected-id');
  });
});
