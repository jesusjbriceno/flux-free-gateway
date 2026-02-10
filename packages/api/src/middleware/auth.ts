import { Elysia } from 'elysia';
import prisma from '../db.js';

export const authGuard = (app: Elysia) =>
  app.derive(async ({ headers, jwt }: any) => {
    const authHeader = headers['authorization'];
    
    // Check for JWT (User Auth) in Header or Cookie
    let token: string | undefined;
    if (authHeader?.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else {
      const cookieHeader = headers['cookie'];
      if (cookieHeader) {
        token = cookieHeader.split(';').find((c: string) => c.trim().startsWith('aura_token='))?.split('=')[1];
      }
    }

    if (token) {
      const payload = await jwt.verify(token);
      
      if (payload) {
        return {
          user: { ...payload, role: (payload as any).role || 'APP' },
          isApp: false
        };
      }
    }

    // Check for Application Credentials (ClientId/Secret)
    const clientId = headers['x-client-id'];
    const clientSecret = headers['x-client-secret'];

    if (clientId && clientSecret) {
      const app = await prisma.application.findUnique({
        where: { clientId }
      });

      if (app) {
        const secretBuffer = Buffer.from(clientSecret);
        const appSecretBuffer = Buffer.from(app.clientSecret);
        
        if (secretBuffer.length === appSecretBuffer.length && 
            require('crypto').timingSafeEqual(secretBuffer, appSecretBuffer)) {
          return {
            user: { id: app.id, name: app.name, role: 'APP' },
            isApp: true
          };
        }
      }
    }

    return {
      user: null,
      isApp: false
    };
  }).guard({
    beforeHandle: ({ user, set, path }: any) => {
      if (!user) {
        set.status = 401;
        return { error: 'Unauthorized: Valid JWT or Application credentials required', code: 401 };
      }

      // Admin routes protection (Only ROOT and ADMIN allowed)
      const isAdminRoute = path.includes('/admin');
      const hasAdminRole = user.role === 'ADMIN' || user.role === 'ROOT';

      if (isAdminRoute && !hasAdminRole) {
        set.status = 403;
        return { error: 'Forbidden: Admin access required', code: 403 };
      }
    }
  });
