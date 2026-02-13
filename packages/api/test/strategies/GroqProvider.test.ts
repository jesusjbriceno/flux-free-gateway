import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

// Mock the modules
mock.module('ai', { namedExports: {
  generateText: async () => ({
    text: 'Hello [Groq Response]',
    usage: {
      inputTokens: 12,
      outputTokens: 18,
      totalTokens: 30
    }
  })
}});

mock.module('@ai-sdk/groq', { namedExports: {
  createGroq: () => () => 'mock-groq-model'
}});

const { GroqProvider } = await import('../../src/strategies/GroqProvider.js');

test('GroqProvider - should return standardized response', async () => {
  const provider = new GroqProvider('fake-key');
  const response = await provider.chat([{ role: 'user', content: 'Groq test' }], { modelId: 'llama3-70b' });
  
  assert.strictEqual(provider.name, 'Groq');
  assert.ok(response.content.includes('[Groq Response]'));
  assert.strictEqual(response.usage?.total_tokens, 30); 
});

test('GroqProvider - should work correctly', async () => {
  const provider = new GroqProvider('fake-key');
  assert.strictEqual(provider.provider, 'groq');
});
