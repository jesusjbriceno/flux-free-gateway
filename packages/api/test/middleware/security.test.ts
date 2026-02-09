/// <reference types="bun-types" />
import { test, expect, describe } from 'bun:test';
import { Elysia } from 'elysia';
import { securityMiddleware } from '../../src/middleware/security';

describe('Security Middleware', () => {
  const app = new Elysia()
    .use(securityMiddleware)
    .get('/test-bot', ({ isBot }: any) => ({ isBot }));

  test('should detect bot in user-agent', async () => {
    const response = await app.handle(
      new Request('http://localhost/test-bot', {
        headers: { 'user-agent': 'Googlebot' }
      })
    );
    const data: any = await response.json();
    expect(data.isBot).toBe(true);
  });

  test('should not detect bot in normal user-agent', async () => {
    const response = await app.handle(
      new Request('http://localhost/test-bot', {
        headers: { 'user-agent': 'Mozilla/5.0' }
      })
    );
    const data: any = await response.json();
    expect(data.isBot).toBe(false);
  });

  test('should handle NOT_FOUND error correctly', async () => {
    const response = await app.handle(
      new Request('http://localhost/non-existent-route')
    );
    expect(response.status).toBe(404);
    const data: any = await response.json();
    expect(data.code).toBe(404);
    expect(data.error).toBeDefined();
  });
});
