import { OpenRouter } from '@openrouter/sdk';
import { ModelProvider, InteractionOptions, ModelResponse, Message } from './BaseProvider.js';

export class OpenRouterProvider extends ModelProvider {
  name = 'OpenRouter';
  provider = 'openrouter';

  constructor(apiKey: string, config?: any) {
    super(apiKey, config);
    this.initCircuitBreaker();
  }

  protected async doChat(messages: Message[], options: InteractionOptions): Promise<ModelResponse> {
    const client = new OpenRouter({
      apiKey: this.apiKey,
    });

    const result = client.callModel({
      model: options.modelId,
      input: messages.map(m => ({
        role: m.role as any,
        content: m.content
      })),
    });

    const response = await result.getResponse();
    const text = await result.getText();

    return {
      content: text,
      usage: {
        prompt_tokens: response.usage?.inputTokens ?? 0,
        completion_tokens: response.usage?.outputTokens ?? 0,
        total_tokens: (response.usage?.inputTokens ?? 0) + (response.usage?.outputTokens ?? 0),
      },
    };
  }
}
