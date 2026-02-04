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

  abstract chat(message: string, options: InteractionOptions): Promise<ModelResponse>;
}

export class OpenAIProvider extends ModelProvider {
  name = 'OpenAI';
  provider = 'openai';

  constructor(private apiKey: string) {
    super();
  }

  async chat(message: string, options: InteractionOptions): Promise<ModelResponse> {
    // Implementation for OpenAI API call
    console.log(`Calling OpenAI with model ${options.modelId}`);
    return {
      content: `[OpenAI Response] Standardized output for: ${message}`,
      usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 }
    };
  }
}

export class AnthropicProvider extends ModelProvider {
  name = 'Anthropic';
  provider = 'anthropic';

  constructor(private apiKey: string) {
    super();
  }

  async chat(message: string, options: InteractionOptions): Promise<ModelResponse> {
    // Implementation for Anthropic API call
    console.log(`Calling Anthropic with model ${options.modelId}`);
    return {
      content: `[Anthropic Response] Standardized output for: ${message}`,
      usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 }
    };
  }
}
