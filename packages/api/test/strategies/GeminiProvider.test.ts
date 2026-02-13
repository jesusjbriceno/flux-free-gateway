import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

// Mock the modules
mock.module('ai', { namedExports: {
  generateText: async () => ({
    text: 'Hello [Gemini Response]',
    usage: {
      inputTokens: 20,
      outputTokens: 30,
      totalTokens: 50
    }
  })
}});

mock.module('@ai-sdk/google', { namedExports: {
  createGoogleGenerativeAI: () => () => 'mock-gemini-model'
}});

const { GeminiProvider } = await import('../../src/strategies/GeminiProvider.js');

test('GeminiProvider - should return standardized response', async () => {
  const provider = new GeminiProvider('fake-key');
  const response = await provider.chat([{ role: 'user', content: 'Hello' }], { modelId: 'gemini-3-flash' });
  
  assert.strictEqual(provider.name, 'Google Gemini');
  assert.ok(response.content.includes('[Gemini Response]'));
  assert.strictEqual(response.usage?.total_tokens, 50); 
});

test('GeminiProvider - should work correctly', async () => {
  const provider = new GeminiProvider('fake-key');
  assert.strictEqual(provider.provider, 'google');
});
