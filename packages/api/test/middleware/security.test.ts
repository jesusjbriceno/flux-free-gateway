import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { Hono } from 'hono';
import { securityMiddleware } from '../../src/middleware/security.ts';

describe('Security Middleware', () => {
  const app = new Hono()
    .use('*', securityMiddleware)
    .get('/test-bot', (c) => c.json({ isBot: c.get('isBot') }));

  test('should detect bot in user-agent', async () => {
    const response = await app.fetch(
      new Request('http://localhost/test-bot', {
        headers: { 'user-agent': 'Googlebot' }
      })
    );
    const data: any = await response.json();
    assert.strictEqual(data.isBot, true);
  });

  test('should not detect bot in normal user-agent', async () => {
    const response = await app.fetch(
      new Request('http://localhost/test-bot', {
        headers: { 'user-agent': 'Mozilla/5.0' }
      })
    );
    const data: any = await response.json();
    assert.strictEqual(data.isBot, false);
  });

  test('should handle NOT_FOUND error correctly', async () => {
    const response = await app.fetch(
      new Request('http://localhost/non-existent-route')
    );
    assert.strictEqual(response.status, 404);
  });
});
