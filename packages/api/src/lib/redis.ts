import { createClient } from 'redis';

let redisClient: any = null;

export function getRedisClient() {
  if (!redisClient) {
    const url = process.env.REDIS_URL ?? '';
    const useTls = url.startsWith('rediss://');
    redisClient = createClient({
      url,
      ...(useTls && { socket: { tls: true, rejectUnauthorized: false } }),
    });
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
