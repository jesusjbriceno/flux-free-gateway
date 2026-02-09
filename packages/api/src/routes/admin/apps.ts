import { Elysia, t } from 'elysia';
import prisma from '../../db.ts';
import { randomBytes } from 'crypto';
import { ModelStatus } from '../../generated/prisma/client.ts';

export const appsRoutes = new Elysia()
  .get('/apps', async () => {
    return await prisma.application.findMany({
      orderBy: { createdAt: 'desc' }
    });
  })
  .post('/apps', async ({ body }) => {
    return await prisma.application.create({
      data: {
        name: body.name,
        status: body.status,
      }
    });
  }, {
    body: t.Object({
      name: t.String(),
      status: t.Optional(t.Enum(ModelStatus)),
    })
  })
  .patch('/apps/:id', async ({ params: { id }, body, set }) => {
    // V-009: Optimistic locking
    const whereClause: any = { id };
    if (body.updatedAt) {
      whereClause.updatedAt = new Date(body.updatedAt);
    }

    try {
      return await prisma.application.update({
        where: whereClause,
        data: {
          name: body.name,
          status: body.status,
        }
      });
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
      status: t.Optional(t.Enum(ModelStatus)),
      updatedAt: t.Optional(t.String({ description: 'ISO 8601 timestamp for optimistic locking' })),
    })
  })
  .post('/apps/:id/rotate-secret', async ({ params: { id } }) => {
    const newSecret = randomBytes(32).toString('base64url'); // 256 bits (V-005)
    return await prisma.application.update({
      where: { id },
      data: { clientSecret: newSecret }
    });
  })
  .delete('/apps/:id', async ({ params: { id } }) => {
    return await prisma.application.delete({
      where: { id }
    });
  });
