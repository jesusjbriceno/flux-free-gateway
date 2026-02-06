import { createAnthropic } from '@ai-sdk/anthropic';
import { generateText } from 'ai';
import { ModelProvider, InteractionOptions, ModelResponse } from './BaseProvider.ts';

export class AnthropicProvider extends ModelProvider {
  name = 'Anthropic';
  provider = 'anthropic';

  async chat(message: string, options: InteractionOptions): Promise<ModelResponse> {
    const ai = createAnthropic({
      apiKey: this.apiKey,
      baseURL: this.config.baseURL,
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
