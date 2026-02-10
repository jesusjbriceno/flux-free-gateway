import { metrics } from './metrics.js';
import { logger } from './logger.js';

/**
 * Circuit Breaker para proveedores AI.
 * Protege contra llamadas a proveedores que fallan continuamente.
 *
 * Estados:
 *  - CLOSED: Normal — las llamadas pasan al proveedor.
 *  - OPEN: Cortocircuito — las llamadas fallan inmediatamente sin contactar al proveedor.
 *  - HALF_OPEN: Un intento de prueba se permite para verificar si el proveedor se recuperó.
 */

export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

export interface CircuitBreakerOptions {
  /** Número de fallos consecutivos antes de abrir el circuito */
  failureThreshold: number;
  /** Tiempo en ms que el circuito permanece abierto antes de pasar a HALF_OPEN */
  resetTimeoutMs: number;
  /** Nombre para métricas y logs */
  name: string;
}

const DEFAULT_OPTIONS: Omit<CircuitBreakerOptions, 'name'> = {
  failureThreshold: 3,
  resetTimeoutMs: 30_000, // 30 segundos
};

export class CircuitBreaker {
  private state: CircuitState = 'CLOSED';
  private failureCount = 0;
  private lastFailureTime = 0;
  private readonly options: CircuitBreakerOptions;

  constructor(options: Partial<CircuitBreakerOptions> & { name: string }) {
    this.options = { ...DEFAULT_OPTIONS, ...options };
  }

  get currentState(): CircuitState {
    if (this.state === 'OPEN') {
      // Comprobar si ha pasado el timeout de reset
      if (Date.now() - this.lastFailureTime >= this.options.resetTimeoutMs) {
        this.state = 'HALF_OPEN';
        logger.info(`Circuit breaker ${this.options.name}: OPEN → HALF_OPEN`);
      }
    }
    return this.state;
  }

  /** Ejecuta una función protegida por el circuit breaker */
  async execute<T>(fn: () => Promise<T>): Promise<T> {
    const state = this.currentState;

    if (state === 'OPEN') {
      metrics.inc('circuit_breaker_rejected_total', { provider: this.options.name });
      throw new CircuitOpenError(
        `Circuit breaker OPEN for ${this.options.name}. Retry after ${this.options.resetTimeoutMs}ms.`
      );
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  private onSuccess() {
    if (this.state === 'HALF_OPEN') {
      logger.info(`Circuit breaker ${this.options.name}: HALF_OPEN → CLOSED (recovered)`);
    }
    this.failureCount = 0;
    this.state = 'CLOSED';
    metrics.inc('circuit_breaker_success_total', { provider: this.options.name });
  }

  private onFailure() {
    this.failureCount++;
    this.lastFailureTime = Date.now();
    metrics.inc('circuit_breaker_failure_total', { provider: this.options.name });

    if (this.failureCount >= this.options.failureThreshold) {
      this.state = 'OPEN';
      logger.warn(`Circuit breaker ${this.options.name}: → OPEN after ${this.failureCount} failures`);
    }
  }

  /** Reset manual del circuit breaker */
  reset() {
    this.state = 'CLOSED';
    this.failureCount = 0;
    logger.info(`Circuit breaker ${this.options.name}: manually reset to CLOSED`);
  }
}

export class CircuitOpenError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CircuitOpenError';
  }
}
