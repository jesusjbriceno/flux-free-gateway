import { createMiddleware } from 'hono/factory';
import { logger as appLogger, createRequestLogger } from '../lib/logger.js';
import { metrics } from '../lib/metrics.js';

/**
 * Middleware de observabilidad:
 * - Genera/propaga X-Request-Id para trazabilidad distribuida
 * - Loguea cada request con método, ruta, status y duración
 * - Registra métricas Prometheus (contadores y latencia)
 */
export const observabilityMiddleware = createMiddleware(async (c, next) => {
  const requestId = c.req.header('x-request-id') || crypto.randomUUID();
  c.set('requestId', requestId);
  c.set('log', createRequestLogger(requestId));
  c.header('X-Request-Id', requestId);

  const start = performance.now();

  await next();

  const duration = Math.round(performance.now() - start);
  const path = new URL(c.req.url).pathname;
  const method = c.req.method;
  const status = String(c.res.status);

  metrics.inc('http_requests_total', { method, path, status });
  metrics.observe('http_request_duration_ms', { method, path }, duration);

  appLogger.info('request completed', {
    requestId,
    method,
    path,
    status: Number(status),
    durationMs: duration,
  });
});