import { Hono } from 'hono';
import { statsRoutes } from './stats.js';
import { modelsRoutes } from './models.js';
import { appsRoutes } from './apps.js';
import { usersRoutes } from './users.js';

export const adminRoutes = new Hono();

// Montar sub-routers de admin
adminRoutes.route('/', statsRoutes);
adminRoutes.route('/', modelsRoutes);
adminRoutes.route('/', appsRoutes);
adminRoutes.route('/', usersRoutes);