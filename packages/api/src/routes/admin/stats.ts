import { Hono } from 'hono';
import prisma from '../../db.js';

export const statsRoutes = new Hono()
  .get('/stats', async (c) => {
    const [models, apps, users] = await Promise.all([
      prisma.aIModel.count(),
      prisma.application.count(),
      prisma.user.count(),
    ]);
    return c.json({
      models,
      apps,
      users,
      requests_24h: 0,
    });
  });
