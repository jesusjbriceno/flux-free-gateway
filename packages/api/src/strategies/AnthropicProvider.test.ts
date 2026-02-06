import test from 'node:test';
import assert from 'node:assert';
import { AnthropicProvider } from './AnthropicProvider.ts';

test('AnthropicProvider - should return standardized response', async () => {
  const provider = new AnthropicProvider();
  const response = await provider.chat('Hello', { modelId: 'claude-3' });
  
  assert.strictEqual(provider.name, 'Anthropic');
  assert.ok(response.content.includes('[Anthropic Response]'));
  assert.ok(response.content.includes('Hello'));
  assert.strictEqual(typeof response.usage.totalTokens, 'number');
});

test('AnthropicProvider - should handle options correctly', async () => {
  const provider = new AnthropicProvider();
  const response = await provider.chat('Test', { modelId: 'claude-2.1' });
  assert.strictEqual(provider.provider, 'anthropic');
});
