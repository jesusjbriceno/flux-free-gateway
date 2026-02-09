/// <reference types="bun-types" />
/**
 * Test de concurrencia para ModelManager (V-014)
 *
 * Verifica que llamadas concurrentes a syncModels() y getRotatedModel()
 * no producen race conditions ni estados corruptos.
 */
import { describe, test, expect, mock, beforeEach } from 'bun:test';
import { ModelStatus } from '../../src/generated/prisma/client';

const mockActiveModels = [
  { id: '1', name: 'Model A', provider: 'openai', providerKey: 'k1', status: ModelStatus.ACTIVE, priority: 10, config: {} },
  { id: '2', name: 'Model B', provider: 'anthropic', providerKey: 'k2', status: ModelStatus.ACTIVE, priority: 5, config: {} },
  { id: '3', name: 'Model C', provider: 'groq', providerKey: 'k3', status: ModelStatus.ACTIVE, priority: 1, config: {} },
];

mock.module('../../src/db', () => ({
  default: {
    aIModel: {
      findMany: mock(() => Promise.resolve([...mockActiveModels])),
    },
  },
}));

let redisStore: Record<string, string> = {};
let incrCounter = 0;

mock.module('redis', () => ({
  createClient: () => ({
    connect: mock(() => Promise.resolve()),
    get: mock((key: string) => Promise.resolve(redisStore[key] ?? null)),
    set: mock((key: string, value: string) => {
      redisStore[key] = value;
      return Promise.resolve();
    }),
    incr: mock((key: string) => {
      // Atómica: simula el incr de Redis
      incrCounter++;
      redisStore[key] = String(incrCounter);
      return Promise.resolve(incrCounter);
    }),
    isOpen: false,
  }),
}));

import { ModelManager } from '../../src/core/ModelManager';

describe('ModelManager — Concurrencia', () => {
  beforeEach(() => {
    redisStore = {};
    incrCounter = 0;
  });

  test('múltiples getRotatedModel() concurrentes devuelven modelos válidos', async () => {
    const manager = ModelManager.getInstance();
    await manager.syncModels();

    // Lanzar 50 rotaciones concurrentes
    const concurrency = 50;
    const promises = Array.from({ length: concurrency }, () => manager.getRotatedModel());
    const results = await Promise.all(promises);

    // Todas deben devolver un modelo válido
    for (const { model, provider } of results) {
      expect(model).toBeDefined();
      expect(model.id).toBeDefined();
      expect(provider).toBeDefined();
    }

    // Debe haber usado al menos 2 modelos (round-robin distribuye)
    const usedIds = new Set(results.map(r => r.model.id));
    expect(usedIds.size).toBeGreaterThanOrEqual(2);
  });

  test('syncModels() concurrente no causa estado corrupto', async () => {
    const manager = ModelManager.getInstance();

    // Lanzar 10 syncs concurrentes
    const syncs = Array.from({ length: 10 }, () => manager.syncModels());
    await Promise.all(syncs);

    // Después de todos los syncs, la rotación sigue funcionando
    const { model, provider } = await manager.getRotatedModel();
    expect(model).toBeDefined();
    expect(provider).toBeDefined();
  });

  test('sync + rotación intercalados', async () => {
    const manager = ModelManager.getInstance();
    await manager.syncModels();

    // Intercalar syncs y rotaciones
    const operations = [];
    for (let i = 0; i < 20; i++) {
      if (i % 5 === 0) {
        operations.push(manager.syncModels());
      } else {
        operations.push(manager.getRotatedModel());
      }
    }

    const results = await Promise.all(operations);

    // Las rotaciones (no-syncs) deben devolver modelos válidos
    const rotations = results.filter(r => r && typeof r === 'object' && 'model' in r);
    expect(rotations.length).toBe(16); // 20 total - 4 syncs (i=0,5,10,15)
    for (const { model } of rotations as any[]) {
      expect(model.id).toBeDefined();
      expect(mockActiveModels.map(m => m.id)).toContain(model.id);
    }
  });

  test('rotación round-robin distribuye equitativamente', async () => {
    const manager = ModelManager.getInstance();
    await manager.syncModels();

    // Descubrir cuántos modelos hay activos
    const first = await manager.getRotatedModel();
    const totalModels = new Set<string>();
    totalModels.add(first.model.id);

    // Suficientes rotaciones para descubrir todos los modelos
    for (let i = 0; i < 10; i++) {
      const r = await manager.getRotatedModel();
      totalModels.add(r.model.id);
    }
    const numModels = totalModels.size;
    expect(numModels).toBeGreaterThanOrEqual(2);

    // Ahora hacer numModels * 10 rotaciones limpias para verificar distribución
    const rounds = numModels * 10;
    const results = [];
    for (let i = 0; i < rounds; i++) {
      results.push(await manager.getRotatedModel());
    }

    const counts: Record<string, number> = {};
    for (const { model } of results) {
      counts[model.id] = (counts[model.id] || 0) + 1;
    }

    // Cada modelo debería recibir exactamente la misma cantidad (round-robin perfecto)
    const expected = rounds / numModels;
    for (const [id, count] of Object.entries(counts)) {
      expect(count).toBe(expected);
    }
  });
});
