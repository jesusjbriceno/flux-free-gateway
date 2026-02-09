/// <reference types="bun-types" />
import { test, expect, describe, mock, beforeEach } from 'bun:test';
import { Elysia } from 'elysia';
import { ModelStatus } from '../../src/generated/prisma/client';

const mockModels = [
  { id: 'm1', name: 'gpt-4o', provider: 'openai', providerKey: 'sk-key-1', status: ModelStatus.ACTIVE, priority: 10, config: {} },
  { id: 'm2', name: 'claude-3', provider: 'anthropic', providerKey: 'sk-ant-1', status: ModelStatus.ACTIVE, priority: 5, config: {} },
];

// Mock DB — syncModels() calls prisma.aIModel.findMany at import time
mock.module('../../src/db', () => ({
  default: {
    aIModel: {
      findMany: mock(() => Promise.resolve([...mockModels])),
    },
  },
}));

// Mock Redis — in-memory store so real ModelManager round-robin works
let redisStore: Record<string, string> = {};
mock.module('redis', () => ({
  createClient: () => ({
    connect: mock(() => Promise.resolve()),
    get: mock((key: string) => Promise.resolve(redisStore[key] ?? null)),
    set: mock((key: string, value: string) => {
      redisStore[key] = value;
      return Promise.resolve();
    }),
    incr: mock((key: string) => {
      const val = parseInt(redisStore[key] || '0') + 1;
      redisStore[key] = String(val);
      return Promise.resolve(val);
    }),
    isOpen: false,
  }),
}));

// NOTE: We do NOT mock '../../src/strategies' here because mock.module is
// process-global in Bun and would leak into strategy provider tests.
// Instead, we patch ModelManager.prototype.getRotatedModel after import
// to return a controlled mock provider.

const mockChat = mock(() =>
  Promise.resolve({ content: 'Mocked response', usage: { promptTokens: 10, completionTokens: 20, totalTokens: 30 } })
);

// Dynamic import — MUST use await import() because chat.ts has a top-level
// `await modelManager.syncModels()` that runs at import time.
// Static imports are hoisted above mock.module() calls, so the DB/Redis
// mocks wouldn't be in place yet.
const { chatRoutes } = await import('../../src/routes/chat.ts');
const { ModelManager } = await import('../../src/core/ModelManager.ts');

// Patch getRotatedModel on the singleton so all calls from the chat route
// return our mock provider instead of creating real AI SDK instances.
let rotationIndex = 0;
const originalGetRotatedModel = ModelManager.prototype.getRotatedModel;

describe('Chat Routes', () => {
  const app = new Elysia().use(chatRoutes);

  beforeEach(() => {
    mockChat.mockClear();
    rotationIndex = 0;

    // Override getRotatedModel on the prototype — the singleton inherits this
    ModelManager.prototype.getRotatedModel = mock(async () => {
      const idx = rotationIndex % mockModels.length;
      rotationIndex++;
      return {
        model: mockModels[idx] as any,
        provider: { chat: mockChat } as any,
      };
    });
  });

  test('POST /chat - should handle single message', async () => {
    const response = await app.handle(
      new Request('http://localhost/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Hola, ¿qué tal?' }),
      })
    );
    expect(response.status).toBe(200);
    const data: any = await response.json();
    expect(data.content).toBe('Mocked response');
    expect(data.model_used).toBeDefined();
    expect(data.provider).toBeDefined();
    expect(mockChat).toHaveBeenCalled();
  });

  test('POST /chat - should handle messages array', async () => {
    const response = await app.handle(
      new Request('http://localhost/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            { role: 'system', content: 'Eres un asistente útil' },
            { role: 'user', content: 'Hola' },
          ],
        }),
      })
    );
    expect(response.status).toBe(200);
    const data: any = await response.json();
    expect(data.content).toBe('Mocked response');
    // Verify the provider received the full messages array
    const chatArgs = mockChat.mock.calls[mockChat.mock.calls.length - 1];
    expect(chatArgs[0].length).toBe(2);
    expect(chatArgs[0][0].role).toBe('system');
  });

  test('POST /chat - should return model and provider info', async () => {
    const response = await app.handle(
      new Request('http://localhost/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Test' }),
      })
    );
    expect(response.status).toBe(200);
    const data: any = await response.json();
    // Should be one of our mock models
    expect(['gpt-4o', 'claude-3']).toContain(data.model_used);
    expect(['openai', 'anthropic']).toContain(data.provider);
  });

  test('POST /chat - should reject empty body', async () => {
    const response = await app.handle(
      new Request('http://localhost/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
    );
    // Either 400/422 (Elysia validation) or 500 (thrown error)
    expect(response.status).toBeGreaterThanOrEqual(400);
  });

  test('POST /chat - should propagate provider errors', async () => {
    ModelManager.prototype.getRotatedModel = mock(async () => ({
      model: mockModels[0] as any,
      provider: {
        chat: mock(() => Promise.reject(new Error('API rate limit exceeded'))),
      } as any,
    }));

    const response = await app.handle(
      new Request('http://localhost/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Should fail' }),
      })
    );
    expect(response.status).toBeGreaterThanOrEqual(400);
  });

  test('POST /chat - should include usage data when available', async () => {
    const response = await app.handle(
      new Request('http://localhost/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Usage test' }),
      })
    );
    expect(response.status).toBe(200);
    const data: any = await response.json();
    expect(data.usage).toBeDefined();
    expect(data.usage.totalTokens).toBe(30);
  });
});
