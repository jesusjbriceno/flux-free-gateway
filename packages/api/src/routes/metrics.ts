import { Elysia } from 'elysia';
import { metrics } from '../lib/metrics.ts';
import { getRecentErrors, getErrorStats } from '../lib/error-tracker.ts';

/**
 * Rutas de observabilidad:
 * - GET /metrics — Prometheus text exposition format
 * - GET /errors/recent — Últimos errores registrados (autenticación requerida en producción)
 * - GET /errors/stats — Estadísticas de errores
 */
export const metricsRoutes = new Elysia()
  .get('/metrics', ({ set }) => {
    (set.headers as any)['Content-Type'] = 'text/plain; version=0.0.4; charset=utf-8';

    // Métricas de proceso
    const mem = process.memoryUsage();
    metrics.set('process_resident_memory_bytes', {}, mem.rss);
    metrics.set('process_heap_used_bytes', {}, mem.heapUsed);
    metrics.set('process_heap_total_bytes', {}, mem.heapTotal);
    metrics.set('process_uptime_seconds', {}, Math.floor(process.uptime()));

    return metrics.serialize();
  })
  .get('/errors/recent', async ({ query }) => {
    const limit = Number(query?.limit) || 50;
    return await getRecentErrors(limit);
  })
  .get('/errors/stats', async () => {
    return await getErrorStats(24);
  });
