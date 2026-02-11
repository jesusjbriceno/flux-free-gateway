import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { ModelManager } from '../core/ModelManager.js';
import type { Message } from '../strategies/BaseProvider.js';

const modelManager = ModelManager.getInstance();
await modelManager.syncModels();

export const chatRoutes = new Hono();

const chatSchema = z.object({
  message: z.string().optional(),
  messages: z
    .array(z.object({ role: z.string(), content: z.string() }))
    .optional(),
});

chatRoutes.post('/chat', zValidator('json', chatSchema), async (c) => {
  const { message, messages: bodyMessages } = c.req.valid('json');

  let messages: Message[] = [];
  if (bodyMessages && bodyMessages.length > 0) {
    messages = bodyMessages as Message[];
  } else if (message) {
    messages = [{ role: 'user', content: message }];
  } else {
    return c.json({ error: 'No message or messages provided' }, 400);
  }

  const { model, provider } = await modelManager.getRotatedModel();
  const response = await provider.chat(messages, { modelId: model.name });

  return c.json({
    ...response,
    model_used: model.name,
    provider: model.provider,
  });
});