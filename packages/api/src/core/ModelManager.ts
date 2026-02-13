import prisma from '../db.js';
import { AIModel, ModelStatus } from '../generated/prisma/client.js';
import { ensureRedis, getRedisClient } from '../lib/redis.js';
import { 
  OpenAIProvider, 
  AnthropicProvider, 
  GeminiProvider, 
  GroqProvider, 
  CerebrasProvider, 
  OpenRouterProvider, 
  ModelProvider 
} from '../strategies/index.js';

export class ModelManager {
  private static instance: ModelManager;
  private providers: Map<string, ModelProvider> = new Map();
  private syncLock: Promise<void> | null = null;

  private constructor() {}

  public static getInstance(): ModelManager {
    if (!ModelManager.instance) {
      ModelManager.instance = new ModelManager();
    }
    return ModelManager.instance;
  }

  private async ensureRedis() {
    const redis = getRedisClient();
    if (!redis.isOpen) {
      await redis.connect();
    }
  }

  async syncModels() {
    // V-014: Mutex — si ya hay un sync en curso, esperar a que termine
    if (this.syncLock) {
      await this.syncLock;
      return;
    }

    this.syncLock = this._doSync();
    try {
      await this.syncLock;
    } finally {
      this.syncLock = null;
    }
  }

  private async _doSync() {
    await this.ensureRedis();
    const redis = getRedisClient();
    console.log('🔄 Syncing models with database...');
    // Only sync ACTIVE models
    const activeModels = await prisma.aIModel.findMany({
      where: { status: ModelStatus.ACTIVE },
      orderBy: { priority: 'desc' }
    });

    console.log(`✅ Found ${activeModels.length} active models`);

    // Clear and update Redis cache
    await redis.set('active_models', JSON.stringify(activeModels));
    
    // Refresh providers map
    this.providers.clear();
    for (const model of activeModels) {
      this.initProvider(model);
    }
  }

  private static readonly PROVIDER_MAP: Record<string, any> = {
    openai: OpenAIProvider,
    anthropic: AnthropicProvider,
    google: GeminiProvider,
    groq: GroqProvider,
    cerebras: CerebrasProvider,
    openrouter: OpenRouterProvider
  };

  private initProvider(model: AIModel) {
    const ProviderClass = ModelManager.PROVIDER_MAP[model.provider];
    if (ProviderClass) {
      this.providers.set(model.id, new ProviderClass(model.provider_key, model.config));
    }
  }

  async getRotatedModel(): Promise<{ model: AIModel; provider: ModelProvider }> {
    await this.ensureRedis();
    const redis = getRedisClient();
    let cached = await redis.get('active_models');
    let models: AIModel[] = cached ? JSON.parse(cached) : [];

    if (models.length === 0) {
      console.log('⚠️ No models in cache or empty cache, force syncing...');
      await this.syncModels();
      cached = await redis.get('active_models');
      models = cached ? JSON.parse(cached) : [];
    }

    if (models.length === 0) {
      throw new Error('No active models available. Please add and activate models in the dashboard.');
    }

    // Atomic rotation index using Redis
    const rotationKey = 'model_rotation_index';
    const currentIndex = await redis.incr(rotationKey);
    
    // Select model using Round Robin (modulo)
    const selectedIndex = currentIndex % models.length;
    const selected = models[selectedIndex]; 

    console.log(`🔄 Rotation: Using model ${selectedIndex + 1}/${models.length} (${selected.name})`);

    let provider = this.providers.get(selected.id);

    if (!provider) {
      // Lazy initialization if not in sync
      this.initProvider(selected);
      provider = this.providers.get(selected.id);
    }

    if (!provider) throw new Error(`Provider for ${selected.provider} (${selected.id}) not initialized`);

    return { model: selected, provider };
  }

  // Method to be called from Dashboard to force sync
  async triggerReset() {
    await this.syncModels();
  }
}
