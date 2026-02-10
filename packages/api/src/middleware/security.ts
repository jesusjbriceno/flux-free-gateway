import { Elysia, Context } from 'elysia';
import { trackError } from '../lib/error-tracker.js';

export const securityMiddleware = (app: Elysia) =>
  app
    .onError(({ code, error, set, request, requestId }: any) => {
      const statusMap: Record<string, number> = {
        'NOT_FOUND': 404,
        'VALIDATION': 400,
        'INTERNAL_SERVER_ERROR': 500,
        'PARSE': 400,
        'INVALID_COOKIE_SIGNATURE': 401
      };

      set.status = statusMap[code as string] || 500;

      // Trackear errores 5xx y errores inesperados
      if (set.status >= 500) {
        const url = request ? new URL(request.url) : null;
        trackError(error, 'error', {
          requestId,
          method: request?.method,
          path: url?.pathname,
          code,
        });
      }
      
      const isProd = process.env.NODE_ENV === 'production';
      
      return {
        error: isProd ? 'Internal Server Error' : (error.message || 'Internal Server Error'),
        code: set.status
      };
    })
    .derive(({ headers }: Context) => {
      // Basic protection headers (Simulated)
      return {
        isBot: headers['user-agent']?.includes('bot')
      };
    });
