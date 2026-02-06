import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { generateText } from 'ai';
import { ModelProvider, InteractionOptions, ModelResponse } from './BaseProvider.ts';

export class GeminiProvider extends ModelProvider {
  name = 'Google Gemini';
  provider = 'google';

  async chat(message: string, options: InteractionOptions): Promise<ModelResponse> {
    const ai = createGoogleGenerativeAI({
      apiKey: this.apiKey,
      baseURL: this.config.baseURL,
    });

    const { text, usage } = await generateText({
      model: ai(options.modelId || 'gemini-3-flash-preview'),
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
