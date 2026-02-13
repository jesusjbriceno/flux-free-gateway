import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

// Mock the modules before importing or using classes that use them
mock.module('ai', { namedExports: {
  generateText: async () => ({
    text: 'Hello [Anthropic Response]',
    usage: {
      inputTokens: 10,
      outputTokens: 20,
      totalTokens: 30
    }
  })
}});

mock.module('@ai-sdk/anthropic', { namedExports: {
  createAnthropic: () => () => 'mock-model'
}});

const { AnthropicProvider } = await import('../../src/strategies/AnthropicProvider.js');

test('AnthropicProvider - should return standardized response', async () => {
  const provider = new AnthropicProvider('fake-key');
  const response = await provider.chat([{ role: 'user', content: 'Hello' }], { modelId: 'claude-3' });
  
  assert.strictEqual(provider.name, 'Anthropic');
  assert.ok(response.content.includes('[Anthropic Response]'));
  assert.strictEqual(response.usage?.total_tokens, 30); 
});

test('AnthropicProvider - should handle options correctly', async () => {
  const provider = new AnthropicProvider('fake-key');
  await provider.chat([{ role: 'user', content: 'Test' }], { modelId: 'claude-2.1' });
  assert.strictEqual(provider.provider, 'anthropic');
});
