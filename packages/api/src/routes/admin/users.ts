import { Elysia } from 'elysia';
import prisma from '../../db';

export const usersRoutes = new Elysia()
  .get('/users', async () => {
    return await prisma.user.findMany({
      orderBy: { createdAt: 'desc' }
    });
  })
  .patch('/users/:id', async ({ params: { id }, body }) => {
    return await prisma.user.update({
      where: { id },
      data: body as any
    });
  })
  .delete('/users/:id', async ({ params: { id } }) => {
    return await prisma.user.delete({
      where: { id }
    });
  });
