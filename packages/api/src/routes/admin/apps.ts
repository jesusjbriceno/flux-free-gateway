import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import prisma from '../../db.js';
import { randomBytes } from 'node:crypto';

const createAppSchema = z.object({
  name: z.string(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'ERROR']).optional(),
});

const updateAppSchema = z.object({
  name: z.string().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'ERROR']).optional(),
  updated_at: z.string().optional(),
});

export const appsRoutes = new Hono()
  .get('/apps', async (c) => {
    const apps = await prisma.application.findMany({
      orderBy: { created_at: 'desc' },
    });
    return c.json(apps);
  })
  .post('/apps', zValidator('json', createAppSchema), async (c) => {
    const body = c.req.valid('json');
    const app = await prisma.application.create({
      data: {
        name: body.name,
        status: body.status,
      },
    });
    return c.json(app);
  })
  .patch('/apps/:id', zValidator('json', updateAppSchema), async (c) => {
    const { id } = c.req.param();
    const body = c.req.valid('json');

    // V-009: Optimistic locking
    const whereClause: any = { id };
    if (body.updated_at) {
      whereClause.updated_at = new Date(body.updated_at);
    }

    try {
      const app = await prisma.application.update({
        where: whereClause,
        data: {
          name: body.name,
          status: body.status,
        },
      });
      return c.json(app);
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
  .post('/apps/:id/rotate-secret', async (c) => {
    const { id } = c.req.param();
    const newSecret = randomBytes(32).toString('base64url'); // 256 bits (V-005)
    const app = await prisma.application.update({
      where: { id },
      data: { client_secret: newSecret },
    });
    return c.json(app);
  })
  .delete('/apps/:id', async (c) => {
    const { id } = c.req.param();
    const app = await prisma.application.delete({
      where: { id },
    });
    return c.json(app);
  });
