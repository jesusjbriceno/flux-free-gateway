import { Elysia } from 'elysia';
import { statsRoutes } from './stats';
import { modelsRoutes } from './models';
import { appsRoutes } from './apps';
import { usersRoutes } from './users';

export const adminRoutes = new Elysia({ prefix: '/admin' })
  .use(statsRoutes)
  .use(modelsRoutes)
  .use(appsRoutes)
  .use(usersRoutes);
