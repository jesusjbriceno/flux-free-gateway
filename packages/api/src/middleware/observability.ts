import { Elysia } from 'elysia';
import { logger, createRequestLogger } from '../lib/logger.js';
import { metrics } from '../lib/metrics.js';

/**
 * Middleware de observabilidad:
 * - Genera/propaga X-Request-Id para trazabilidad distribuida
 * - Loguea cada request con método, ruta, status y duración
 * - Registra métricas Prometheus (contadores y latencia)
 */
export const observabilityMiddleware = (app: Elysia) =>
  app
    .derive(({ headers, set }) => {
      const requestId = (headers['x-request-id'] as string) || crypto.randomUUID();
      // Propagar el request-id en la respuesta
      (set.headers as any)['X-Request-Id'] = requestId;

      return {
        requestId,
        log: createRequestLogger(requestId),
        _startTime: performance.now(),
      };
    })
    .onAfterResponse(({ request, set, requestId, _startTime }: any) => {
      const duration = Math.round(performance.now() - (_startTime ?? 0));
      const url = new URL(request.url);
      const status = String((set as any).status ?? 200);

      // Métricas Prometheus
      metrics.inc('http_requests_total', { method: request.method, path: url.pathname, status });
      metrics.observe('http_request_duration_ms', { method: request.method, path: url.pathname }, duration);

      logger.info('request completed', {
        requestId,
        method: request.method,
        path: url.pathname,
        status: Number(status),
        durationMs: duration,
      });
    });
