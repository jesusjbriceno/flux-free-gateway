import { createCerebras } from '@ai-sdk/cerebras';
import { generateText } from 'ai';
import { ModelProvider, InteractionOptions, ModelResponse, Message } from './BaseProvider.ts';

export class CerebrasProvider extends ModelProvider {
  name = 'Cerebras';
  provider = 'cerebras';

  constructor(apiKey: string, config?: any) {
    super(apiKey, config);
    this.initCircuitBreaker();
  }

  protected async doChat(messages: Message[], options: InteractionOptions): Promise<ModelResponse> {
    const ai = createCerebras({
      apiKey: this.apiKey,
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
        promptTokens: usage.inputTokens ?? 0,
        completionTokens: usage.outputTokens ?? 0,
        totalTokens: usage.totalTokens ?? 0,
      },
    };
  }
}
