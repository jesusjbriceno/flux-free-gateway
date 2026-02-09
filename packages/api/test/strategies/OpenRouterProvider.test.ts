/// <reference types="bun-types" />
import { test, expect, mock } from 'bun:test';
import { OpenRouterProvider } from '../../src/strategies/OpenRouterProvider.ts';

// Mock OpenRouter SDK
mock.module('@openrouter/sdk', () => ({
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
}));

test('OpenRouterProvider - should return standardized response', async () => {
  const provider = new OpenRouterProvider('fake-key');
  const response = await provider.chat([{ role: 'user', content: 'Hi' }], { modelId: 'meta-llama/llama-3-8b-instruct' });
  
  expect(provider.name).toBe('OpenRouter');
  expect(response.content).toContain('[OpenRouter Response]');
  expect(response.usage?.totalTokens).toBe(100);
});

test('OpenRouterProvider - should work correctly', async () => {
  const provider = new OpenRouterProvider('fake-key');
  expect(provider.provider).toBe('openrouter');
});
