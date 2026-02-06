import { Elysia } from 'elysia';
import { cors } from '@elysiajs/cors';
import { securityMiddleware } from './middleware/security.ts';
import { authGuard } from './middleware/auth.ts';
import { authService } from './services/auth.ts';
import { adminService } from './services/admin.ts';
import { ModelManager } from './core/ModelManager.ts';

const modelManager = new ModelManager();
await modelManager.syncModels();

const app = new Elysia()
  .use(cors())
  .use(securityMiddleware)
  .use(authService)
  .get('/', () => ({ status: 'Aura-Free-Gateway API is online' }))
  .get('/health', async () => {
    try {
      // Basic check to see if DB is reachable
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
      .use(adminService)
      .post('/chat', async ({ body }) => {
        const { message } = body as { message: string };
        const { model, provider } = await modelManager.getRotatedModel();
        
        const response = await provider.chat(message, { modelId: model.name });
        
        return {
          ...response,
          model_used: model.name,
          provider: model.provider
        };
      })
  )
  .listen(process.env.PORT || 3000);

console.log(`🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`);
