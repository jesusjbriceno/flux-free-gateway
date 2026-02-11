import { test, mock, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
const { ModelStatus } = await import('../../src/generated/prisma/client.ts');

// Mock modules BEFORE importing ModelManager
mock.module('../../src/db', {
  defaultExport: {
    aIModel: {
      findMany: mock.fn(() => Promise.resolve([
        { id: '1', name: 'Model A', provider: 'openai', providerKey: 'key1', status: ModelStatus.ACTIVE, priority: 1, config: {} },
        { id: '2', name: 'Model B', provider: 'anthropic', providerKey: 'key2', status: ModelStatus.ACTIVE, priority: 2, config: {} },
      ])),
    },
  },
});

let mockIncrValue = 0;
mock.module('redis', {
  namedExports: {
    createClient: () => ({
      connect: mock.fn(() => Promise.resolve()),
      get: mock.fn((key: string) => {
        const mockModels = [
          { id: '1', name: 'Model A', provider: 'openai', providerKey: 'key1', status: ModelStatus.ACTIVE, priority: 1, config: {} },
          { id: '2', name: 'Model B', provider: 'anthropic', providerKey: 'key2', status: ModelStatus.ACTIVE, priority: 2, config: {} },
        ];
        if (key === 'active_models') return Promise.resolve(JSON.stringify(mockModels));
        return Promise.resolve(null);
      }),
      set: mock.fn(() => Promise.resolve()),
      incr: mock.fn(() => Promise.resolve(++mockIncrValue)),
      isOpen: false,
    }),
  }
});

const { ModelManager } = await import('../../src/core/ModelManager.ts');

describe('ModelManager Rotation', () => {
  beforeEach(() => {
    mockIncrValue = 0;
  });

  test('should rotate models using Round Robin', async () => {
    const manager = ModelManager.getInstance();
    
    const res1 = await manager.getRotatedModel();
    const res2 = await manager.getRotatedModel();
    const res3 = await manager.getRotatedModel();

    assert.strictEqual(res1.model.id, '2');
    assert.strictEqual(res2.model.id, '1');
    assert.strictEqual(res3.model.id, '2');
  });

  test('should trigger sync and update cache', async () => {
    const manager = ModelManager.getInstance();
    await manager.triggerReset();
    
    const res = await manager.getRotatedModel();
    assert.ok(res.model);
  });
});
