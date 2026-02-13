import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

// Mock the modules
mock.module('ai', { namedExports: {
  generateText: async () => ({
    text: 'Hello [OpenAI Response]',
    usage: {
      inputTokens: 8,
      outputTokens: 12,
      totalTokens: 20
    }
  })
}});

mock.module('@ai-sdk/openai', { namedExports: {
  createOpenAI: () => () => 'mock-openai-model'
}});

const { OpenAIProvider } = await import('../../src/strategies/OpenAIProvider.js');

test('OpenAIProvider - should return standardized response', async () => {
  const provider = new OpenAIProvider('fake-key');
  const response = await provider.chat([{ role: 'user', content: 'OpenAI test' }], { modelId: 'gpt-4o' });
  
  assert.strictEqual(provider.name, 'OpenAI');
  assert.ok(response.content.includes('[OpenAI Response]'));
  assert.strictEqual(response.usage?.total_tokens, 20); 
});

test('OpenAIProvider - should work correctly', async () => {
  const provider = new OpenAIProvider('fake-key');
  assert.strictEqual(provider.provider, 'openai');
});
