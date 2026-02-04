export interface InteractionOptions {
  modelId: string;
  stream?: boolean;
}

export interface ModelResponse {
  content: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export abstract class ModelProvider {
  abstract name: string;
  abstract provider: string;

  constructor(protected apiKey: string) {}

  abstract chat(message: string, options: InteractionOptions): Promise<ModelResponse>;
}
