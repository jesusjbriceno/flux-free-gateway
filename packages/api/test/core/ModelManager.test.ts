/// <reference types="bun-types" />
import { expect, test, mock, describe, beforeEach } from "bun:test";
import { ModelStatus } from "../../src/generated/prisma/client";

// Mock modules BEFORE importing ModelManager
mock.module("../../src/db", () => ({
  default: {
    aIModel: {
      findMany: mock(() => Promise.resolve([
        { id: '1', name: 'Model A', provider: 'openai', providerKey: 'key1', status: ModelStatus.ACTIVE, priority: 1, config: {} },
        { id: '2', name: 'Model B', provider: 'anthropic', providerKey: 'key2', status: ModelStatus.ACTIVE, priority: 2, config: {} },
      ])),
    },
  },
}));

let mockIncrValue = 0;
mock.module("redis", () => ({
  createClient: () => ({
    connect: mock(() => Promise.resolve()),
    get: mock((key: string) => {
      const mockModels = [
        { id: '1', name: 'Model A', provider: 'openai', providerKey: 'key1', status: ModelStatus.ACTIVE, priority: 1, config: {} },
        { id: '2', name: 'Model B', provider: 'anthropic', providerKey: 'key2', status: ModelStatus.ACTIVE, priority: 2, config: {} },
      ];
      if (key === 'active_models') return Promise.resolve(JSON.stringify(mockModels));
      return Promise.resolve(null);
    }),
    set: mock(() => Promise.resolve()),
    incr: mock(() => Promise.resolve(++mockIncrValue)),
    isOpen: false, // Start false to trigger connect
  }),
}));

import { ModelManager } from "../../src/core/ModelManager";

describe("ModelManager Rotation", () => {
  beforeEach(() => {
    mockIncrValue = 0;
  });

  test("should rotate models using Round Robin", async () => {
    const manager = ModelManager.getInstance();
    
    const res1 = await manager.getRotatedModel();
    const res2 = await manager.getRotatedModel();
    const res3 = await manager.getRotatedModel();

    // 1 % 2 = 1 (Model B)
    // 2 % 2 = 0 (Model A)
    // 3 % 2 = 1 (Model B)
    
    expect(res1.model.id).toBe('2');
    expect(res2.model.id).toBe('1');
    expect(res3.model.id).toBe('2');
  });

  test("should trigger sync and update cache", async () => {
    const manager = ModelManager.getInstance();
    await manager.triggerReset();
    
    // Rotation should continue from where it was or zeroed
    const res = await manager.getRotatedModel();
    expect(res.model).toBeDefined();
  });
});
