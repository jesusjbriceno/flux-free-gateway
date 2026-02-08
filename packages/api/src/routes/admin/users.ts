import { Elysia, t } from 'elysia';
import prisma from '../../db';
import { ensureRedis } from '../../lib/redis';

export const usersRoutes = new Elysia()
  .get('/users', async () => {
    return await prisma.user.findMany({
      orderBy: { createdAt: 'desc' }
    });
  })
  .patch('/me/language', async ({ body, user }) => {
    const { lang } = body;
    
    // Update DB
    const updatedUser = await prisma.user.update({
      where: { id: (user as any).id },
      data: { lang_preference: lang as any }
    });

    // Update Redis for fast access
    const redis = await ensureRedis();
    await redis.set(`user:lang:${updatedUser.id}`, lang);

    return { 
      success: true, 
      lang: updatedUser.lang_preference 
    };
  }, {
    body: t.Object({
      lang: t.String()
    })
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
