import { Elysia, t } from 'elysia';
import prisma from '../db';
import { ModelStatus } from '@prisma/client';

export const adminService = new Elysia({ prefix: '/admin' })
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
  })
  // Model Management
  .get('/models', async () => {
    return await prisma.aIModel.findMany({
      orderBy: { priority: 'desc' }
    });
  })
  .post('/models', async ({ body, set }) => {
    const data = body as any;
    if (data.status === ModelStatus.ACTIVE && (data.providerKey.includes('placeholder') || data.providerKey === '')) {
      set.status = 400;
      return { error: 'Cannot activate model with placeholder or empty provider key' };
    }
    return await prisma.aIModel.create({
      data
    });
  }, {
    body: t.Object({
      name: t.String(),
      provider: t.String(),
      providerKey: t.String(),
      priority: t.Number(),
      status: t.Enum(ModelStatus),
      config: t.Optional(t.Any())
    })
  })
  .patch('/models/:id', async ({ params: { id }, body, set }) => {
    const data = body as any;
    
    // If activating, check key
    if (data.status === ModelStatus.ACTIVE) {
      const current = await prisma.aIModel.findUnique({ where: { id } });
      const newKey = data.providerKey !== undefined ? data.providerKey : current?.providerKey;
      
      if (!newKey || newKey.includes('placeholder') || newKey === '') {
        set.status = 400;
        return { error: 'Cannot activate model with placeholder or empty provider key' };
      }
    }

    return await prisma.aIModel.update({
      where: { id },
      data
    });
  })
  .delete('/models/:id', async ({ params: { id } }) => {
    return await prisma.aIModel.delete({
      where: { id }
    });
  })

  // Application Management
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
  })

  // User/Whitelist Management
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
