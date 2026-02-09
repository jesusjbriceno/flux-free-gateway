import { Elysia, t } from 'elysia';
import prisma from '../../db.ts';
import { ModelStatus } from '../../generated/prisma/client.ts';
import { ModelManager } from '../../core/ModelManager.ts';

const modelManager = ModelManager.getInstance();

export const modelsRoutes = new Elysia()
  .get('/models', async () => {
    return await prisma.aIModel.findMany({
      orderBy: { priority: 'desc' }
    });
  })
  .post('/models', async ({ body, set }) => {
    if (body.status === ModelStatus.ACTIVE && (body.providerKey.includes('placeholder') || body.providerKey === '')) {
      set.status = 400;
      return { error: 'Cannot activate model with placeholder or empty provider key' };
    }
    const model = await prisma.aIModel.create({
      data: {
        name: body.name,
        provider: body.provider,
        providerKey: body.providerKey,
        priority: body.priority,
        status: body.status,
        config: body.config,
      }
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
    if (body.status === ModelStatus.ACTIVE) {
      const current = await prisma.aIModel.findUnique({ where: { id } });
      const newKey = body.providerKey !== undefined ? body.providerKey : current?.providerKey;
      
      if (!newKey || newKey.includes('placeholder') || newKey === '') {
        set.status = 400;
        return { error: 'Cannot activate model with placeholder or empty provider key' };
      }
    }

    // V-009: Optimistic locking — si envían updatedAt, verificar concurrencia
    const whereClause: any = { id };
    if (body.updatedAt) {
      whereClause.updatedAt = new Date(body.updatedAt);
    }

    try {
      const model = await prisma.aIModel.update({
        where: whereClause,
        data: {
          name: body.name,
          provider: body.provider,
          providerKey: body.providerKey,
          priority: body.priority,
          status: body.status,
          config: body.config,
        }
      });
      await modelManager.syncModels();
      return model;
    } catch (err: any) {
      if (err.code === 'P2025') {
        set.status = 409;
        return { error: 'Conflict: the record was modified by another request. Please refresh and retry.' };
      }
      throw err;
    }
  }, {
    body: t.Object({
      name: t.Optional(t.String()),
      provider: t.Optional(t.String()),
      providerKey: t.Optional(t.String()),
      priority: t.Optional(t.Number()),
      status: t.Optional(t.Enum(ModelStatus)),
      config: t.Optional(t.Any()),
      updatedAt: t.Optional(t.String({ description: 'ISO 8601 timestamp for optimistic locking' })),
    })
  })
  .delete('/models/:id', async ({ params: { id } }) => {
    const model = await prisma.aIModel.delete({
      where: { id }
    });
    await modelManager.syncModels();
    return model;
  });
