import 'dotenv/config';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';

import { securityMiddleware } from './middleware/security.js';
import { observabilityMiddleware } from './middleware/observability.js';
import { authGuard, adminGuard } from './middleware/auth.js';
import { authRoutes } from './routes/auth.js';
import { adminRoutes } from './routes/admin/index.js';
import { chatRoutes } from './routes/chat.js';
import { metricsRoutes } from './routes/metrics.js';
import { logger } from './lib/logger.js';

// Tipos personalizados para el contexto de Hono
type Env = {
  Variables: {
    requestId: string;
    log: ReturnType<typeof import('./lib/logger.js').createRequestLogger>;
    user: Record<string, unknown> | null;
    isApp: boolean;
  };
};

const app = new Hono<Env>();
const PORT = Number(process.env.PORT) || 3000;

// 1. Global Middlewares
app.use('*', cors({
  credentials: true,
  origin: (origin) => origin || '',
}));
app.use('*', observabilityMiddleware);
app.use('*', securityMiddleware);

// 2. Rutas públicas
app.route('/', authRoutes);
app.route('/', metricsRoutes);

app.get('/', (c) => c.json({ status: 'Aura-Free-Gateway API is online' }));

app.get('/health', async (c) => {
  try {
    const { default: prisma } = await import('./db.js');
    await prisma.$queryRaw`SELECT 1`;
    return c.json({
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch {
    return c.json({
      status: 'error',
      database: 'disconnected',
      timestamp: new Date().toISOString(),
    }, 503);
  }
});

// 3. API v1 (protegida)
const apiV1 = new Hono<Env>();
apiV1.use('*', authGuard);
apiV1.use('/admin/*', adminGuard);
apiV1.route('/admin', adminRoutes);
apiV1.route('/', chatRoutes);

app.route('/api/v1', apiV1);

// 4. Servidor
logger.info('Server started', { port: PORT, env: process.env.NODE_ENV });

serve({ fetch: app.fetch, port: PORT });