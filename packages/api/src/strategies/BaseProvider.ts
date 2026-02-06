export class InteractionOptions {
  modelId: string = '';
  stream?: boolean;
}

export class ModelResponse {
  content: string = '';
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export abstract class ModelProvider {
  abstract name: string;
  abstract provider: string;

  protected apiKey: string;
  protected config: any;

  constructor(apiKey: string, config?: any) {
    this.apiKey = apiKey;
    this.config = config || {};
  }

  abstract chat(message: string, options: InteractionOptions): Promise<ModelResponse>;
}
