import { ensureRedis } from './redis.js';
import { logger } from './logger.js';

/**
 * Error Tracker centralizado para Aura Free Gateway.
 * Almacena errores recientes en Redis para consulta vía API.
 * Preparado para enviar a servicios externos (Sentry, BugSnag) en el futuro.
 */

export interface TrackedError {
  id: string;
  timestamp: string;
  message: string;
  stack?: string;
  context: {
    requestId?: string;
    method?: string;
    path?: string;
    provider?: string;
    userId?: string;
    [key: string]: unknown;
  };
  severity: 'warning' | 'error' | 'fatal';
}

const ERRORS_KEY = 'aura:errors:recent';
const MAX_STORED_ERRORS = 100;

/** Registra un error en Redis y lo loguea */
export async function trackError(
  error: Error | string,
  severity: TrackedError['severity'] = 'error',
  context: TrackedError['context'] = {}
): Promise<void> {
  const entry: TrackedError = {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    message: typeof error === 'string' ? error : error.message,
    stack: typeof error === 'string' ? undefined : error.stack,
    context,
    severity,
  };

  // Log siempre
  logger[severity === 'warning' ? 'warn' : severity](entry.message, {
    errorId: entry.id,
    ...context,
  });

  // Almacenar en Redis (best-effort, no fallar si Redis no está disponible)
  try {
    const redis = await ensureRedis();
    await redis.lPush(ERRORS_KEY, JSON.stringify(entry));
    await redis.lTrim(ERRORS_KEY, 0, MAX_STORED_ERRORS - 1);
  } catch {
    // Silenciar — no crear cascada de errores
  }

  // Hook para Sentry/BugSnag futuro:
  // if (process.env.SENTRY_DSN) { Sentry.captureException(error); }
}

/** Obtiene los últimos N errores almacenados */
export async function getRecentErrors(limit = 50): Promise<TrackedError[]> {
  try {
    const redis = await ensureRedis();
    const raw = await redis.lRange(ERRORS_KEY, 0, limit - 1);
    return raw.map((r: string) => JSON.parse(r));
  } catch {
    return [];
  }
}

/** Cuenta de errores por severidad en las últimas N horas */
export async function getErrorStats(hours = 24): Promise<Record<string, number>> {
  const errors = await getRecentErrors(MAX_STORED_ERRORS);
  const cutoff = Date.now() - hours * 60 * 60 * 1000;
  const stats = { warning: 0, error: 0, fatal: 0 };

  for (const err of errors) {
    if (new Date(err.timestamp).getTime() >= cutoff) {
      stats[err.severity]++;
    }
  }
  return stats;
}
