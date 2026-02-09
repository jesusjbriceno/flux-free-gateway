import { Elysia, t } from 'elysia';
import prisma from '../../db';
import { ensureRedis } from '../../lib/redis';

export const usersRoutes = new Elysia()
  .get('/users', async () => {
    return await prisma.user.findMany({
      orderBy: { createdAt: 'desc' }
    });
  })
  .patch('/me/language', async ({ body, user, set }: any) => {
    const { lang } = body;
    
    if (!user) {
      set.status = 401;
      return { error: 'Unauthorized' };
    }

    // Update DB
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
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
  .post('/users', async ({ body, set }) => {
    if (!body.email.endsWith('@gmail.com')) {
      set.status = 400;
      return { error: 'Solo se permiten correos de @gmail.com' };
    }

    return await prisma.user.create({
      data: {
        email: body.email,
        name: body.name,
        role: 'ADMIN',
        lang_preference: body.lang_preference
      } as any
    });
  }, {
    body: t.Object({
      email: t.String(),
      name: t.String(),
      lang_preference: t.String()
    })
  })
  .delete('/users/:id', async ({ params: { id } }) => {
    return await prisma.user.delete({
      where: { id }
    });
  });
