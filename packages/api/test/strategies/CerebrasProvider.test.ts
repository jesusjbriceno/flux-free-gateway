import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

// Mock the modules before importing or using classes that use them
mock.module('ai', { namedExports: {
  generateText: async () => ({
    text: 'Hello [Cerebras Response]',
    usage: {
      inputTokens: 15,
      outputTokens: 25,
      totalTokens: 40
    }
  })
}});

mock.module('@ai-sdk/cerebras', { namedExports: {
  createCerebras: () => () => 'mock-cerebras-model'
}});

const { CerebrasProvider } = await import('../../src/strategies/CerebrasProvider.js');

test('CerebrasProvider - should return standardized response', async () => {
  const provider = new CerebrasProvider('fake-key');
  const response = await provider.chat([{ role: 'user', content: 'Hola' }], { modelId: 'llama3-70b' });
  
  assert.strictEqual(provider.name, 'Cerebras');
  assert.ok(response.content.includes('[Cerebras Response]'));
  assert.strictEqual(response.usage?.total_tokens, 40); 
});

test('CerebrasProvider - should handle options correctly', async () => {
  const provider = new CerebrasProvider('fake-key');
  await provider.chat([{ role: 'user', content: 'Test' }], { modelId: 'llama3-8b' });
  assert.strictEqual(provider.provider, 'cerebras');
});
