import { Elysia, t } from 'elysia';
import { ModelManager } from '../core/ModelManager.js';
import { Message } from '../strategies/BaseProvider.js';

const modelManager = ModelManager.getInstance();
await modelManager.syncModels();

export const chatRoutes = new Elysia()
  .post('/chat', async ({ body }) => {
    const { message, messages: bodyMessages } = body as { message?: string, messages?: Message[] };
    
    let messages: Message[] = [];
    if (bodyMessages && bodyMessages.length > 0) {
      messages = bodyMessages;
    } else if (message) {
      messages = [{ role: 'user', content: message }];
    } else {
      throw new Error('No message or messages provided');
    }

    const { model, provider } = await modelManager.getRotatedModel();
    const response = await provider.chat(messages, { modelId: model.name });
    
    return {
      ...response,
      model_used: model.name,
      provider: model.provider
    };
  }, {
    body: t.Object({
      message: t.Optional(t.String()),
      messages: t.Optional(t.Array(t.Object({
        role: t.String(),
        content: t.String()
      })))
    })
  });
