import { ModelProvider, InteractionOptions, ModelResponse } from './BaseProvider';

export class AnthropicProvider extends ModelProvider {
  name = 'Anthropic';
  provider = 'anthropic';

  async chat(message: string, options: InteractionOptions): Promise<ModelResponse> {
    // Implementation for Anthropic API call
    console.log(`Calling Anthropic with model ${options.modelId}`);
    return {
      content: `[Anthropic Response] Standardized output for: ${message}`,
      usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 }
    };
  }
}
