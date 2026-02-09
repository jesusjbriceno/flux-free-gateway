import { Elysia } from 'elysia';
import prisma from '../../db.ts';

export const statsRoutes = new Elysia()
  .get('/stats', async () => {
    const [models, apps, users] = await Promise.all([
      prisma.aIModel.count(),
      prisma.application.count(),
      prisma.user.count()
    ]);
    return {
      models,
      apps,
      users,
      requests24h: 0 // Placeholder until we have request logging
    };
  });
