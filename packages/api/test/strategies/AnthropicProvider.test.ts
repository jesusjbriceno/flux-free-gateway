/// <reference types="bun-types" />
import { test, expect, mock } from 'bun:test';
import { AnthropicProvider } from '../../src/strategies/AnthropicProvider.ts';

// Mock the modules before importing or using classes that use them
mock.module('ai', () => ({
  generateText: async () => ({
    text: 'Hello [Anthropic Response]',
    usage: {
      inputTokens: 10,
      outputTokens: 20,
      totalTokens: 30
    }
  })
}));

mock.module('@ai-sdk/anthropic', () => ({
  createAnthropic: () => () => 'mock-model'
}));

test('AnthropicProvider - should return standardized response', async () => {
  const provider = new AnthropicProvider('fake-key');
  const response = await provider.chat([{ role: 'user', content: 'Hello' }], { modelId: 'claude-3' });
  
  expect(provider.name).toBe('Anthropic');
  expect(response.content).toContain('[Anthropic Response]');
  expect(response.usage?.totalTokens).toBe(30);
});

test('AnthropicProvider - should handle options correctly', async () => {
  const provider = new AnthropicProvider('fake-key');
  await provider.chat([{ role: 'user', content: 'Test' }], { modelId: 'claude-2.1' });
  expect(provider.provider).toBe('anthropic');
});
