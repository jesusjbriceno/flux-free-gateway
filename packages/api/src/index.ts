import { Elysia } from 'elysia';
import { cors } from '@elysiajs/cors';
import { securityMiddleware } from './middleware/security';
import { authService } from './services/auth';
import { ModelManager } from './core/ModelManager';

const modelManager = new ModelManager();
await modelManager.syncModels();

const app = new Elysia()
  .use(cors())
  .use(securityMiddleware)
  .use(authService)
  .get('/', () => ({ status: 'Aura-Free-Gateway API is online' }))
  .group('/api/v1', (group) =>
    group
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
