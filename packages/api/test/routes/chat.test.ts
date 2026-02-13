import { test, describe, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { Hono } from 'hono';
const { ModelStatus } = await import('../../src/generated/prisma/client.ts');

const mockModels = [
  { id: 'm1', name: 'gpt-4o', provider: 'openai', provider_key: 'sk-key-1', status: ModelStatus.ACTIVE, priority: 10, config: {} },
  { id: 'm2', name: 'claude-3', provider: 'anthropic', provider_key: 'sk-ant-1', status: ModelStatus.ACTIVE, priority: 5, config: {} },
];

// Mock DB — syncModels() calls prisma.aIModel.findMany at import time
mock.module('../../src/db', {
  defaultExport: {
    aIModel: {
      findMany: mock.fn(() => Promise.resolve([...mockModels])),
    },
  },
});

// Mock Redis — in-memory store so real ModelManager round-robin works
let redisStore: Record<string, string> = {};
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
        const val = Number.parseInt(redisStore[key] || '0') + 1;
        redisStore[key] = String(val);
        return Promise.resolve(val);
      }),
      isOpen: false,
    }),
  }
});

const mockChat = mock.fn(() =>
  Promise.resolve({ content: 'Mocked response', usage: { prompt_tokens: 10, completion_tokens: 20, total_tokens: 30 } })
);

// Dynamic import — MUST use await import() because chat.ts has a top-level
// `await modelManager.syncModels()` that runs at import time.
const { chatRoutes } = await import('../../src/routes/chat.ts');
const { ModelManager } = await import('../../src/core/ModelManager.ts');

// Patch getRotatedModel on the singleton so all calls from the chat route
// return our mock provider instead of creating real AI SDK instances.
let rotationIndex = 0;

describe('Chat Routes', () => {
  const app = new Hono().route('/', chatRoutes);

  beforeEach(() => {
    mockChat.mock.resetCalls();
    rotationIndex = 0;

    // Override getRotatedModel on the prototype
    ModelManager.prototype.getRotatedModel = mock.fn(async () => {
      const idx = rotationIndex % mockModels.length;
      rotationIndex++;
      return {
        model: mockModels[idx] as any,
        provider: { chat: mockChat } as any,
      };
    });
  });

  test('POST /chat - should handle single message', async () => {
    const response = await app.fetch(
      new Request('http://localhost/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Hola, ¿qué tal?' }),
      })
    );
    assert.strictEqual(response.status, 200);
    const data: any = await response.json();
    assert.strictEqual(data.content, 'Mocked response');
    assert.ok(data.model_used);
    assert.ok(data.provider);
    assert.ok(mockChat.mock.calls.length > 0);
  });

  test('POST /chat - should handle messages array', async () => {
    const response = await app.fetch(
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
    assert.strictEqual(response.status, 200);
    const data: any = await response.json();
    assert.strictEqual(data.content, 'Mocked response');
    // Verify the provider received the full messages array
    const chatArgs = mockChat.mock.calls.at(-1);
    assert.strictEqual(chatArgs.arguments[0].length, 2);
    assert.strictEqual(chatArgs.arguments[0][0].role, 'system');
  });

  test('POST /chat - should return model and provider info', async () => {
    const response = await app.fetch(
      new Request('http://localhost/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Test' }),
      })
    );
    assert.strictEqual(response.status, 200);
    const data: any = await response.json();
    assert.ok(['gpt-4o', 'claude-3'].includes(data.model_used));
    assert.ok(['openai', 'anthropic'].includes(data.provider));
  });

  test('POST /chat - should reject empty body', async () => {
    const response = await app.fetch(
      new Request('http://localhost/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
    );
    assert.ok(response.status >= 400);
  });

  test('POST /chat - should propagate provider errors', async () => {
    ModelManager.prototype.getRotatedModel = mock.fn(async () => ({
      model: mockModels[0] as any,
      provider: {
        chat: mock.fn(() => Promise.reject(new Error('API rate limit exceeded'))),
      } as any,
    }));

    const response = await app.fetch(
      new Request('http://localhost/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Should fail' }),
      })
    );
    assert.ok(response.status >= 400);
  });

  test('POST /chat - should include usage data when available', async () => {
    const response = await app.fetch(
      new Request('http://localhost/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Usage test' }),
      })
    );
    assert.strictEqual(response.status, 200);
    const data: any = await response.json();
    assert.ok(data.usage);
    assert.strictEqual(data.usage.total_tokens, 30);
  });
});
