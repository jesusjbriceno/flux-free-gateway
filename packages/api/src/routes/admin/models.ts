import { Elysia, t } from 'elysia';
import prisma from '../../db';
import { ModelStatus } from '@prisma/client';
import { ModelManager } from '../../core/ModelManager.ts';

const modelManager = ModelManager.getInstance();

export const modelsRoutes = new Elysia()
  .get('/models', async () => {
    return await prisma.aIModel.findMany({
      orderBy: { priority: 'desc' }
    });
  })
  .post('/models', async ({ body, set }) => {
    const data = body as any;
    if (data.status === ModelStatus.ACTIVE && (data.providerKey.includes('placeholder') || data.providerKey === '')) {
      set.status = 400;
      return { error: 'Cannot activate model with placeholder or empty provider key' };
    }
    const model = await prisma.aIModel.create({
      data
    });
    await modelManager.syncModels();
    return model;
  }, {
    body: t.Object({
      name: t.String(),
      provider: t.String(),
      providerKey: t.String(),
      priority: t.Number(),
      status: t.Enum(ModelStatus),
      config: t.Optional(t.Any())
    })
  })
  .patch('/models/:id', async ({ params: { id }, body, set }) => {
    const data = body as any;
    
    if (data.status === ModelStatus.ACTIVE) {
      const current = await prisma.aIModel.findUnique({ where: { id } });
      const newKey = data.providerKey !== undefined ? data.providerKey : current?.providerKey;
      
      if (!newKey || newKey.includes('placeholder') || newKey === '') {
        set.status = 400;
        return { error: 'Cannot activate model with placeholder or empty provider key' };
      }
    }

    const model = await prisma.aIModel.update({
      where: { id },
      data
    });
    await modelManager.syncModels();
    return model;
  })
  .delete('/models/:id', async ({ params: { id } }) => {
    const model = await prisma.aIModel.delete({
      where: { id }
    });
    await modelManager.syncModels();
    return model;
  });
