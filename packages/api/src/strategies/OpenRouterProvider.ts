import { createOpenAI } from '@ai-sdk/openai';
import { generateText } from 'ai';
import { ModelProvider, InteractionOptions, ModelResponse } from './BaseProvider.ts';

export class OpenRouterProvider extends ModelProvider {
  name = 'OpenRouter';
  provider = 'openrouter';

  async chat(message: string, options: InteractionOptions): Promise<ModelResponse> {
    const ai = createOpenAI({
      apiKey: this.apiKey,
      baseURL: this.config.baseURL || 'https://openrouter.ai/api/v1',
    });

    const { text, usage } = await generateText({
      model: ai(options.modelId),
      prompt: message,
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
