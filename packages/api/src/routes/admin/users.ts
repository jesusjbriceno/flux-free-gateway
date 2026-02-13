import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import prisma from '../../db.js';
import { ensureRedis } from '../../lib/redis.js';

const userLanguageSchema = z.object({
  lang: z.string(),
});

const createUserSchema = z.object({
  email: z.string(),
  name: z.string(),
  lang_preference: z.string(),
});

export const usersRoutes = new Hono()
  .get('/users', async (c) => {
    const users = await prisma.user.findMany({
      orderBy: { created_at: 'desc' },
    });
    return c.json(users);
  })
  .patch('/me/language', zValidator('json', userLanguageSchema), async (c) => {
    const body = c.req.valid('json');
    const user = c.get('user' as never) as any;

    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { lang_preference: body.lang as any },
    });

    const redis = await ensureRedis();
    await redis.set(`user:lang:${updatedUser.id}`, body.lang);

    return c.json({
      success: true,
      lang: updatedUser.lang_preference,
    });
  })
  .patch('/users/:id', async (c) => {
    const { id } = c.req.param();
    const body = await c.req.json();

    // V-009: Optimistic locking
    const whereClause: any = { id };
    if (body.updated_at) {
      whereClause.updated_at = new Date(body.updated_at);
    }

    try {
      const user = await prisma.user.update({
        where: whereClause,
        data: {
          name: body.name,
          lang_preference: body.lang_preference,
        },
      });
      return c.json(user);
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
  .post('/users', zValidator('json', createUserSchema), async (c) => {
    const body = c.req.valid('json');
    if (!body.email.endsWith('@gmail.com')) {
      return c.json({ error: 'Solo se permiten correos de @gmail.com' }, 400);
    }

    const user = await prisma.user.create({
      data: {
        email: body.email,
        name: body.name,
        role: 'ADMIN',
        lang_preference: body.lang_preference,
      } as any,
    });
    return c.json(user);
  })
  .delete('/users/:id', async (c) => {
    const { id } = c.req.param();
    const user = await prisma.user.delete({
      where: { id },
    });
    return c.json(user);
  });
