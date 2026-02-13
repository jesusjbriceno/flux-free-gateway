import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { generateText } from 'ai';
import { ModelProvider, InteractionOptions, ModelResponse, Message } from './BaseProvider.js';

export class GeminiProvider extends ModelProvider {
  name = 'Google Gemini';
  provider = 'google';

  constructor(apiKey: string, config?: any) {
    super(apiKey, config);
    this.initCircuitBreaker();
  }

  protected async doChat(messages: Message[], options: InteractionOptions): Promise<ModelResponse> {
    const ai = createGoogleGenerativeAI({
      apiKey: this.apiKey,
      baseURL: this.config.baseURL,
    });

    const { text, usage } = await generateText({
      model: ai(options.modelId || 'gemini-3-flash'),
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
