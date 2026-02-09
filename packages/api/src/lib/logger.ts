/**
 * Logger estructurado para Aura Free Gateway
 * Proporciona logs en formato JSON en producción y formato legible en desarrollo.
 * Incluye request-id para trazabilidad distribuida.
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'fatal';

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
  fatal: 50,
};

const MIN_LEVEL = LOG_LEVELS[(process.env.LOG_LEVEL as LogLevel) || 'info'] ?? LOG_LEVELS.info;
const IS_PROD = process.env.NODE_ENV === 'production';

interface LogEntry {
  level: LogLevel;
  msg: string;
  timestamp: string;
  requestId?: string;
  [key: string]: unknown;
}

function formatDev(entry: LogEntry): string {
  const { level, msg, timestamp, requestId, ...extra } = entry;
  const icon: Record<LogLevel, string> = {
    debug: '🐛',
    info: 'ℹ️',
    warn: '⚠️',
    error: '❌',
    fatal: '💀',
  };
  const rid = requestId ? ` [${requestId.slice(0, 8)}]` : '';
  const extraStr = Object.keys(extra).length > 0 ? ` ${JSON.stringify(extra)}` : '';
  return `${icon[level]} ${timestamp}${rid} ${msg}${extraStr}`;
}

function emit(entry: LogEntry) {
  if (LOG_LEVELS[entry.level] < MIN_LEVEL) return;

  const output = IS_PROD ? JSON.stringify(entry) : formatDev(entry);

  if (entry.level === 'error' || entry.level === 'fatal') {
    console.error(output);
  } else if (entry.level === 'warn') {
    console.warn(output);
  } else {
    console.log(output);
  }
}

function createLogFn(level: LogLevel) {
  return (msg: string, extra?: Record<string, unknown>) => {
    emit({
      level,
      msg,
      timestamp: new Date().toISOString(),
      ...extra,
    });
  };
}

/** Logger con request-id asociado para trazabilidad */
export function createRequestLogger(requestId: string) {
  function logFn(level: LogLevel) {
    return (msg: string, extra?: Record<string, unknown>) => {
      emit({
        level,
        msg,
        timestamp: new Date().toISOString(),
        requestId,
        ...extra,
      });
    };
  }

  return {
    debug: logFn('debug'),
    info: logFn('info'),
    warn: logFn('warn'),
    error: logFn('error'),
    fatal: logFn('fatal'),
  };
}

export const logger = {
  debug: createLogFn('debug'),
  info: createLogFn('info'),
  warn: createLogFn('warn'),
  error: createLogFn('error'),
  fatal: createLogFn('fatal'),
};
