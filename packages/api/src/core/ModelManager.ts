import { PrismaClient, AIModel } from '@prisma/client';
import { OpenAIProvider, AnthropicProvider, ModelProvider } from '../strategies/ModelProvider';
import { createClient } from 'redis';

const prisma = new PrismaClient();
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
    const models = await prisma.aIModel.findMany({
      where: { status: 'ACTIVE' },
      orderBy: { priority: 'desc' }
    });

    // Cache in Redis
    await this.redisClient.set('active_models', JSON.stringify(models));
    
    // Initialize providers
    for (const model of models) {
      if (model.provider === 'openai' && !this.providers.has(model.id)) {
        this.providers.set(model.id, new OpenAIProvider(model.providerKey));
      } else if (model.provider === 'anthropic' && !this.providers.has(model.id)) {
        this.providers.set(model.id, new AnthropicProvider(model.providerKey));
      }
    }
  }

  async getRotatedModel(): Promise<{ model: AIModel; provider: ModelProvider }> {
    const cached = await this.redisClient.get('active_models');
    const models: AIModel[] = cached ? JSON.parse(cached) : await prisma.aIModel.findMany({ where: { status: 'ACTIVE' } });

    if (models.length === 0) throw new Error('No active models available');

    // Simple rotation: Pick based on priority and availability
    const selected = models[0]; // Logic for rotation can be advanced here
    const provider = this.providers.get(selected.id);

    if (!provider) {
        // Fallback initialization if not in map
        if (selected.provider === 'openai') {
            const p = new OpenAIProvider(selected.providerKey);
            this.providers.set(selected.id, p);
            return { model: selected, provider: p };
        }
        throw new Error('Provider not initialized');
    }

    return { model: selected, provider };
  }
}
