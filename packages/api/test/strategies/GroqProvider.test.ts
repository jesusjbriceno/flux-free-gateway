/// <reference types="bun-types" />
import { test, expect, mock } from 'bun:test';
import { GroqProvider } from '../../src/strategies/GroqProvider.ts';

// Mock the modules
mock.module('ai', () => ({
  generateText: async () => ({
    text: 'Hello [Groq Response]',
    usage: {
      inputTokens: 12,
      outputTokens: 18,
      totalTokens: 30
    }
  })
}));

mock.module('@ai-sdk/groq', () => ({
  createGroq: () => () => 'mock-groq-model'
}));

test('GroqProvider - should return standardized response', async () => {
  const provider = new GroqProvider('fake-key');
  const response = await provider.chat([{ role: 'user', content: 'Groq test' }], { modelId: 'llama3-70b' });
  
  expect(provider.name).toBe('Groq');
  expect(response.content).toContain('[Groq Response]');
  expect(response.usage?.totalTokens).toBe(30);
});

test('GroqProvider - should work correctly', async () => {
  const provider = new GroqProvider('fake-key');
  expect(provider.provider).toBe('groq');
});
