import { createOpenAI } from '@ai-sdk/openai';
import { generateText } from 'ai';
import { ModelProvider, InteractionOptions, ModelResponse, Message } from './BaseProvider.js';

export class OpenAIProvider extends ModelProvider {
  name = 'OpenAI';
  provider = 'openai';

  constructor(apiKey: string, config?: any) {
    super(apiKey, config);
    this.initCircuitBreaker();
  }

  protected async doChat(messages: Message[], options: InteractionOptions): Promise<ModelResponse> {
    const ai = createOpenAI({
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
