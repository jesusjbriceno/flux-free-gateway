import { CircuitBreaker } from '../lib/circuit-breaker.js';
import { metrics } from '../lib/metrics.js';

export type ChatRole = 'system' | 'user' | 'assistant';

export interface Message {
  role: ChatRole;
  content: string;
}

export class InteractionOptions {
  modelId: string = '';
  stream?: boolean;
}

export class ModelResponse {
  content: string = '';
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export abstract class ModelProvider {
  abstract name: string;
  abstract provider: string;

  protected apiKey: string;
  protected config: any;
  protected circuitBreaker: CircuitBreaker;

  constructor(apiKey: string, config?: any) {
    this.apiKey = apiKey;
    this.config = config || {};
    // Se inicializa con nombre genérico; cada subclase lo sobreescribe al definir `provider`
    this.circuitBreaker = new CircuitBreaker({ name: 'unknown' });
  }

  /** Inicializa el circuit breaker con el nombre del proveedor. Llamar tras definir `provider`. */
  protected initCircuitBreaker() {
    this.circuitBreaker = new CircuitBreaker({ name: this.provider });
  }

  /** Llamada protegida por circuit breaker con métricas */
  async chat(messages: Message[], options: InteractionOptions): Promise<ModelResponse> {
    const start = performance.now();
    try {
      const response = await this.circuitBreaker.execute(() =>
        this.doChat(messages, options)
      );
      const duration = Math.round(performance.now() - start);
      metrics.inc('ai_provider_requests_total', { provider: this.provider, status: 'success' });
      metrics.observe('ai_provider_duration_ms', { provider: this.provider }, duration);
      if (response.usage) {
        metrics.inc('ai_provider_tokens_total', { provider: this.provider, type: 'input' }, response.usage.prompt_tokens);
        metrics.inc('ai_provider_tokens_total', { provider: this.provider, type: 'output' }, response.usage.completion_tokens);
      }
      return response;
    } catch (error) {
      metrics.inc('ai_provider_requests_total', { provider: this.provider, status: 'error' });
      throw error;
    }
  }

  /** Implementación real de la llamada al proveedor (sin circuit breaker) */
  protected abstract doChat(messages: Message[], options: InteractionOptions): Promise<ModelResponse>;
}
