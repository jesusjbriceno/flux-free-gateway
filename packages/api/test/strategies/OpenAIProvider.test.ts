/// <reference types="bun-types" />
import { test, expect, mock } from 'bun:test';
import { OpenAIProvider } from '../../src/strategies/OpenAIProvider.ts';

// Mock the modules
mock.module('ai', () => ({
  generateText: async () => ({
    text: 'Hello [OpenAI Response]',
    usage: {
      inputTokens: 8,
      outputTokens: 12,
      totalTokens: 20
    }
  })
}));

mock.module('@ai-sdk/openai', () => ({
  createOpenAI: () => () => 'mock-openai-model'
}));

test('OpenAIProvider - should return standardized response', async () => {
  const provider = new OpenAIProvider('fake-key');
  const response = await provider.chat([{ role: 'user', content: 'OpenAI test' }], { modelId: 'gpt-4o' });
  
  expect(provider.name).toBe('OpenAI');
  expect(response.content).toContain('[OpenAI Response]');
  expect(response.usage?.totalTokens).toBe(20); 
});

test('OpenAIProvider - should work correctly', async () => {
  const provider = new OpenAIProvider('fake-key');
  expect(provider.provider).toBe('openai');
});
