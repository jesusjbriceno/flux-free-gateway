import { createClient } from 'redis';

let redisClient: any = null;

export function getRedisClient() {
  if (!redisClient) {
    redisClient = createClient({ url: process.env.REDIS_URL });
  }
  return redisClient;
}

export async function ensureRedis() {
  const redis = getRedisClient();
  if (!redis.isOpen) {
    await redis.connect();
  }
  return redis;
}
