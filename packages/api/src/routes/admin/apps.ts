import { Elysia } from 'elysia';
import prisma from '../../db';
import crypto from 'crypto';

export const appsRoutes = new Elysia()
  .get('/apps', async () => {
    return await prisma.application.findMany({
      orderBy: { createdAt: 'desc' }
    });
  })
  .post('/apps', async ({ body }) => {
    return await prisma.application.create({
      data: body as any
    });
  })
  .patch('/apps/:id', async ({ params: { id }, body }) => {
    return await prisma.application.update({
      where: { id },
      data: body as any
    });
  })
  .post('/apps/:id/rotate-secret', async ({ params: { id } }) => {
    const newSecret = crypto.randomUUID();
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
