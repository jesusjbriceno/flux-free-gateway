/// <reference types="bun-types" />
import { test, expect, mock } from 'bun:test';
import { CerebrasProvider } from '../../src/strategies/CerebrasProvider.js';

// Mock the modules before importing or using classes that use them
mock.module('ai', () => ({
  generateText: async () => ({
    text: 'Hello [Cerebras Response]',
    usage: {
      inputTokens: 15,
      outputTokens: 25,
      totalTokens: 40
    }
  })
}));

mock.module('@ai-sdk/cerebras', () => ({
  createCerebras: () => () => 'mock-cerebras-model'
}));

test('CerebrasProvider - should return standardized response', async () => {
  const provider = new CerebrasProvider('fake-key');
  const response = await provider.chat([{ role: 'user', content: 'Hola' }], { modelId: 'llama3-70b' });
  
  expect(provider.name).toBe('Cerebras');
  expect(response.content).toContain('[Cerebras Response]');
  expect(response.usage?.totalTokens).toBe(40);
});

test('CerebrasProvider - should handle options correctly', async () => {
  const provider = new CerebrasProvider('fake-key');
  await provider.chat([{ role: 'user', content: 'Test' }], { modelId: 'llama3-8b' });
  expect(provider.provider).toBe('cerebras');
});
