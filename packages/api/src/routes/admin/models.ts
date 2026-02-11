import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import prisma from '../../db.js';
import { ModelStatus } from '../../generated/prisma/client.js';
import { ModelManager } from '../../core/ModelManager.js';

const modelManager = ModelManager.getInstance();

const createModelSchema = z.object({
  name: z.string(),
  provider: z.string(),
  providerKey: z.string(),
  priority: z.number(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'ERROR']),
  config: z.any().optional(),
});

const updateModelSchema = z.object({
  name: z.string().optional(),
  provider: z.string().optional(),
  providerKey: z.string().optional(),
  priority: z.number().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'ERROR']).optional(),
  config: z.any().optional(),
  updatedAt: z.string().optional(),
});

const validateJson = <T extends z.ZodTypeAny>(schema: T) =>
  zValidator('json', schema, (result, c) => {
    if (!result.success) {
      return c.json({ error: 'Validation error', issues: result.error.issues }, 422);
    }
  });

export const modelsRoutes = new Hono()
  .get('/models', async (c) => {
    const models = await prisma.aIModel.findMany({
      orderBy: { priority: 'desc' },
    });
    return c.json(models);
  })
  .post('/models', validateJson(createModelSchema), async (c) => {
    const body = c.req.valid('json');
    if (
      body.status === ModelStatus.ACTIVE &&
      (body.providerKey.includes('placeholder') || body.providerKey === '')
    ) {
      return c.json({ error: 'Cannot activate model with placeholder or empty provider key' }, 400);
    }
    const model = await prisma.aIModel.create({
      data: {
        name: body.name,
        provider: body.provider,
        providerKey: body.providerKey,
        priority: body.priority,
        status: body.status,
        config: body.config,
      },
    });
    await modelManager.syncModels();
    return c.json(model);
  })
  .patch('/models/:id', validateJson(updateModelSchema), async (c) => {
    const { id } = c.req.param();
    const body = c.req.valid('json');

    if (body.status === ModelStatus.ACTIVE) {
      const current = await prisma.aIModel.findUnique({ where: { id } });
      const newKey = body.providerKey ?? current?.providerKey;

      if (!newKey || newKey.includes('placeholder') || newKey === '') {
        return c.json({ error: 'Cannot activate model with placeholder or empty provider key' }, 400);
      }
    }

    // V-009: Optimistic locking — si envian updatedAt, verificar concurrencia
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
        },
      });
      await modelManager.syncModels();
      return c.json(model);
    } catch (err: any) {
      if (err.code === 'P2025') {
        return c.json(
          { error: 'Conflict: the record was modified by another request. Please refresh and retry.' },
          409
        );
      }
      throw err;
    }
  })
  .delete('/models/:id', async (c) => {
    const { id } = c.req.param();
    const model = await prisma.aIModel.delete({
      where: { id },
    });
    await modelManager.syncModels();
    return c.json(model);
  });
