import { Hono } from 'hono';
import { metrics } from '../lib/metrics.js';
import { getRecentErrors, getErrorStats } from '../lib/error-tracker.js';

export const metricsRoutes = new Hono();

metricsRoutes.get('/metrics', (c) => {
  const mem = process.memoryUsage();
  metrics.set('process_resident_memory_bytes', {}, mem.rss);
  metrics.set('process_heap_used_bytes', {}, mem.heapUsed);
  metrics.set('process_heap_total_bytes', {}, mem.heapTotal);
  metrics.set('process_uptime_seconds', {}, Math.floor(process.uptime()));

  let output: string = metrics.serialize();
  // output += `\n\t- DATABASE_URL="${process.env.DATABASE_URL?.substring(0, 15)}"\n`;
  // output += `\n\t- GOOGLE_CLIENT_ID: ${process.env.GOOGLE_CLIENT_ID}`;
  // output += `\n\t- GOOGLE_CLIENT_SECRET: ${process.env.GOOGLE_CLIENT_SECRET}`;

  c.header('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
  return c.text(output);
});

metricsRoutes.get('/errors/recent', async (c) => {
  const limit = Number(c.req.query('limit')) || 50;
  return c.json(await getRecentErrors(limit));
});

metricsRoutes.get('/errors/stats', async (c) => {
  return c.json(await getErrorStats(24));
});