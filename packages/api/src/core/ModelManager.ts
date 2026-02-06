import prisma from '../db';
import { AIModel, ModelStatus } from '@prisma/client';
import { createClient } from 'redis';
import { 
  OpenAIProvider, 
  AnthropicProvider, 
  GeminiProvider, 
  GroqProvider, 
  CerebrasProvider, 
  OpenRouterProvider, 
  ModelProvider 
} from '../strategies';

const redis = createClient({ url: process.env.REDIS_URL });

export class ModelManager {
  private providers: Map<string, ModelProvider> = new Map();
  private redisClient: any;

  constructor() {
    this.initRedis();
  }

  private async initRedis() {
    await redis.connect();
    this.redisClient = redis;
  }

  async syncModels() {
    // Only sync ACTIVE models
    const activeModels = await prisma.aIModel.findMany({
      where: { status: ModelStatus.ACTIVE },
      orderBy: { priority: 'desc' }
    });

    // Clear and update Redis cache
    await this.redisClient.set('active_models', JSON.stringify(activeModels));
    
    // Refresh providers map
    this.providers.clear();
    for (const model of activeModels) {
      this.initProvider(model);
    }
  }

  private initProvider(model: AIModel) {
    if (model.provider === 'openai') {
      this.providers.set(model.id, new OpenAIProvider(model.providerKey, model.config));
    } else if (model.provider === 'anthropic') {
      this.providers.set(model.id, new AnthropicProvider(model.providerKey, model.config));
    } else if (model.provider === 'google') {
      this.providers.set(model.id, new GeminiProvider(model.providerKey, model.config));
    } else if (model.provider === 'groq') {
      this.providers.set(model.id, new GroqProvider(model.providerKey, model.config));
    } else if (model.provider === 'cerebras') {
      this.providers.set(model.id, new CerebrasProvider(model.providerKey, model.config));
    } else if (model.provider === 'openrouter') {
      this.providers.set(model.id, new OpenRouterProvider(model.providerKey, model.config));
    }
  }

  async getRotatedModel(): Promise<{ model: AIModel; provider: ModelProvider }> {
    const cached = await this.redisClient.get('active_models');
    const models: AIModel[] = cached ? JSON.parse(cached) : await prisma.aIModel.findMany({ 
      where: { status: ModelStatus.ACTIVE },
      orderBy: { priority: 'desc' }
    });

    if (models.length === 0) throw new Error('No active models available');

    // Advanced rotation logic: currently picking top priority
    // In a real scenario, this would rotate through active ones
    const selected = models[0]; 
    let provider = this.providers.get(selected.id);

    if (!provider) {
      // Lazy initialization if not in sync
      this.initProvider(selected);
      provider = this.providers.get(selected.id);
    }

    if (!provider) throw new Error(`Provider for ${selected.provider} not implementations`);

    return { model: selected, provider };
  }

  // Method to be called from Dashboard to force sync
  async triggerReset() {
    await this.syncModels();
  }
}
