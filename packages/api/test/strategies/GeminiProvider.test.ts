/// <reference types="bun-types" />
import { test, expect, mock } from 'bun:test';
import { GeminiProvider } from '../../src/strategies/GeminiProvider.js';

// Mock the modules
mock.module('ai', () => ({
  generateText: async () => ({
    text: 'Hello [Gemini Response]',
    usage: {
      inputTokens: 20,
      outputTokens: 30,
      totalTokens: 50
    }
  })
}));

mock.module('@ai-sdk/google', () => ({
  createGoogleGenerativeAI: () => () => 'mock-gemini-model'
}));

test('GeminiProvider - should return standardized response', async () => {
  const provider = new GeminiProvider('fake-key');
  const response = await provider.chat([{ role: 'user', content: 'Hello' }], { modelId: 'gemini-3-flash' });
  
  expect(provider.name).toBe('Google Gemini');
  expect(response.content).toContain('[Gemini Response]');
  expect(response.usage?.totalTokens).toBe(50);
});

test('GeminiProvider - should work correctly', async () => {
  const provider = new GeminiProvider('fake-key');
  expect(provider.provider).toBe('google');
});
