/**
 * Test de concurrencia para ModelManager (V-014)
 *
 * Verifica que llamadas concurrentes a syncModels() y getRotatedModel()
 * no producen race conditions ni estados corruptos.
 */
import { describe, test, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
const { ModelStatus } = await import('../../src/generated/prisma/client.ts');

const mockActiveModels = [
  { id: '1', name: 'Model A', provider: 'openai', providerKey: 'k1', status: ModelStatus.ACTIVE, priority: 10, config: {} },
  { id: '2', name: 'Model B', provider: 'anthropic', providerKey: 'k2', status: ModelStatus.ACTIVE, priority: 5, config: {} },
  { id: '3', name: 'Model C', provider: 'groq', providerKey: 'k3', status: ModelStatus.ACTIVE, priority: 1, config: {} },
];

mock.module('../../src/db', {
  defaultExport: {
    aIModel: {
      findMany: mock.fn(() => Promise.resolve([...mockActiveModels])),
    },
  },
});

let redisStore: Record<string, string> = {};
let incrCounter = 0;

mock.module('redis', {
  namedExports: {
    createClient: () => ({
      connect: mock.fn(() => Promise.resolve()),
      get: mock.fn((key: string) => Promise.resolve(redisStore[key] ?? null)),
      set: mock.fn((key: string, value: string) => {
        redisStore[key] = value;
        return Promise.resolve();
      }),
      incr: mock.fn((key: string) => {
        incrCounter++;
        redisStore[key] = String(incrCounter);
        return Promise.resolve(incrCounter);
      }),
      isOpen: false,
    }),
  }
});

const { ModelManager } = await import('../../src/core/ModelManager.ts');

describe('ModelManager — Concurrencia', () => {
  beforeEach(() => {
    redisStore = {};
    incrCounter = 0;
  });

  test('múltiples getRotatedModel() concurrentes devuelven modelos válidos', async () => {
    const manager = ModelManager.getInstance();
    await manager.syncModels();

    const concurrency = 50;
    const promises = Array.from({ length: concurrency }, () => manager.getRotatedModel());
    const results = await Promise.all(promises);

    for (const { model, provider } of results) {
      assert.ok(model);
      assert.ok(model.id);
      assert.ok(provider);
    }

    const usedIds = new Set(results.map(r => r.model.id));
    assert.ok(usedIds.size >= 2);
  });

  test('syncModels() concurrente no causa estado corrupto', async () => {
    const manager = ModelManager.getInstance();

    const syncs = Array.from({ length: 10 }, () => manager.syncModels());
    await Promise.all(syncs);

    const { model, provider } = await manager.getRotatedModel();
    assert.ok(model);
    assert.ok(provider);
  });

  test('sync + rotación intercalados', async () => {
    const manager = ModelManager.getInstance();
    await manager.syncModels();

    const operations = [];
    for (let i = 0; i < 20; i++) {
      if (i % 5 === 0) {
        operations.push(manager.syncModels());
      } else {
        operations.push(manager.getRotatedModel());
      }
    }

    const results = await Promise.all(operations);

    const rotations = results.filter(r => r && typeof r === 'object' && 'model' in r);
    assert.strictEqual(rotations.length, 16);
    for (const { model } of rotations as any[]) {
      assert.ok(model.id);
      assert.ok(mockActiveModels.map(m => m.id).includes(model.id));
    }
  });

  test('rotación round-robin distribuye equitativamente', async () => {
    const manager = ModelManager.getInstance();
    await manager.syncModels();

    const first = await manager.getRotatedModel();
    const totalModels = new Set<string>();
    totalModels.add(first.model.id);

    for (let i = 0; i < 10; i++) {
      const r = await manager.getRotatedModel();
      totalModels.add(r.model.id);
    }
    const numModels = totalModels.size;
    assert.ok(numModels >= 2);

    const rounds = numModels * 10;
    const results = [];
    for (let i = 0; i < rounds; i++) {
      results.push(await manager.getRotatedModel());
    }

    const counts: Record<string, number> = {};
    for (const { model } of results) {
      counts[model.id] = (counts[model.id] || 0) + 1;
    }

    const expected = rounds / numModels;
    for (const [, count] of Object.entries(counts)) {
      assert.strictEqual(count, expected);
    }
  });
});
