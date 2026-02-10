import { Elysia } from 'elysia';
import { cors } from '@elysiajs/cors';
import { securityMiddleware } from './middleware/security.js';
import { observabilityMiddleware } from './middleware/observability.js';
import { authGuard } from './middleware/auth.js';
import { authRoutes } from './routes/auth.js';
import { adminRoutes } from './routes/admin/index.js';
import { chatRoutes } from './routes/chat.js';
import { metricsRoutes } from './routes/metrics.js';
import { logger } from './lib/logger.js';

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
      const { default: prisma } = await import('./db.js');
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
  .listen({
    port: Number(process.env.PORT) || 3000,
    hostname: '0.0.0.0'
  });

logger.info('Server started', {
  host: app.server?.hostname,
  port: app.server?.port
});
