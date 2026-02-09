import { Elysia } from 'elysia';
import { cors } from '@elysiajs/cors';
import { securityMiddleware } from './middleware/security.ts';
import { observabilityMiddleware } from './middleware/observability.ts';
import { authGuard } from './middleware/auth.ts';
import { authRoutes } from './routes/auth.ts';
import { adminRoutes } from './routes/admin/index.ts';
import { chatRoutes } from './routes/chat.ts';
import { metricsRoutes } from './routes/metrics.ts';
import { logger } from './lib/logger.ts';

const app = new Elysia()
  .use(cors({
    credentials: true,
    origin: true // In production, this should be the specific dashboard URL
  }))
  .use(observabilityMiddleware)
  .use(securityMiddleware)
  .use(authRoutes)
  .use(metricsRoutes)
  .get('/', () => ({ status: 'Aura-Free-Gateway API is online' }))
  .get('/health', async () => {
    try {
      const { default: prisma } = await import('./db.ts');
      await prisma.$queryRaw`SELECT 1`;
      return { 
        status: 'ok', 
        database: 'connected',
        timestamp: new Date().toISOString() 
      };
    } catch (error) {
      return { 
        status: 'error', 
        database: 'disconnected',
        timestamp: new Date().toISOString() 
      };
    }
  })
  .group('/api/v1', (group) =>
    group
      .use(authGuard)
      .use(adminRoutes)
      .use(chatRoutes)
  )
  .listen(process.env.PORT || 3000);

logger.info('Server started', { 
  host: app.server?.hostname, 
  port: app.server?.port 
});
