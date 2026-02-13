import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

// Mock OpenRouter SDK
mock.module('@openrouter/sdk', { namedExports: {
  OpenRouter: class {
    callModel() {
      return {
        getResponse: async () => ({
          usage: {
            inputTokens: 50,
            outputTokens: 50
          }
        }),
        getText: async () => 'Hello [OpenRouter Response]'
      };
    }
  }
}});

const { OpenRouterProvider } = await import('../../src/strategies/OpenRouterProvider.js');

test('OpenRouterProvider - should return standardized response', async () => {
  const provider = new OpenRouterProvider('fake-key');
  const response = await provider.chat([{ role: 'user', content: 'Hi' }], { modelId: 'meta-llama/llama-3-8b-instruct' });
  
  assert.strictEqual(provider.name, 'OpenRouter');
  assert.ok(response.content.includes('[OpenRouter Response]'));
  assert.strictEqual(response.usage?.total_tokens, 100); 
});

test('OpenRouterProvider - should work correctly', async () => {
  const provider = new OpenRouterProvider('fake-key');
  assert.strictEqual(provider.provider, 'openrouter');
});
