import { createMiddleware } from 'hono/factory';
import { trackError } from '../lib/error-tracker.js';

export const securityMiddleware = createMiddleware(async (c, next) => {
  const userAgent = c.req.header('user-agent') ?? '';
  c.set('isBot', userAgent.toLowerCase().includes('bot'));

  try {
    await next();
  } catch (error: any) {
    const status = error.status || 500;

    if (status >= 500) {
      const url = new URL(c.req.url);
      trackError(error, 'error', {
        requestId: c.get('requestId'),
        method: c.req.method,
        path: url.pathname,
        code: status,
      });
    }

    const isProd = process.env.NODE_ENV === 'production';

    return c.json(
      {
        error: isProd ? 'Internal Server Error' : (error.message || 'Internal Server Error'),
        code: status,
      },
      status
    );
  }
});