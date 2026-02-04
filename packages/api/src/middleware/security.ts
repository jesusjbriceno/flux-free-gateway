import { Elysia, Context } from 'elysia';

export const securityMiddleware = (app: Elysia) =>
  app
    .onError(({ code, error, set }: { code: any, error: Error, set: any }) => {
      console.error(`[Error] ${code}: ${error.message}`);
      
      const statusMap: Record<string, number> = {
        NOT_FOUND: 404,
        VALIDATION: 400,
        INTERNAL_SERVER_ERROR: 500,
        PARSE: 400,
        INVALID_COOKIE_SIGNATURE: 401
      };

      set.status = statusMap[code] || 500;
      
      return {
        error: error.message || 'Internal Server Error',
        code: set.status
      };
    })
    .derive(({ headers }: Context) => {
      // Basic protection headers (Simulated)
      return {
        isBot: headers['user-agent']?.includes('bot')
      };
    });
