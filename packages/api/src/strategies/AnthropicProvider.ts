import { createAnthropic } from '@ai-sdk/anthropic';
import { generateText } from 'ai';
import { ModelProvider, InteractionOptions, ModelResponse, Message } from './BaseProvider.js';

export class AnthropicProvider extends ModelProvider {
  name = 'Anthropic';
  provider = 'anthropic';

  constructor(apiKey: string, config?: any) {
    super(apiKey, config);
    this.initCircuitBreaker();
  }

  protected async doChat(messages: Message[], options: InteractionOptions): Promise<ModelResponse> {
    const ai = createAnthropic({
      apiKey: this.apiKey,
      baseURL: this.config.baseURL,
    });

    const { text, usage } = await generateText({
      model: ai(options.modelId),
      messages: messages.map(m => ({
        role: m.role as any,
        content: m.content
      })),
    });

    return {
      content: text,
      usage: {
        prompt_tokens: usage.inputTokens ?? 0,
        completion_tokens: usage.outputTokens ?? 0,
        total_tokens: usage.totalTokens ?? 0,
      },
    };
  }
}
