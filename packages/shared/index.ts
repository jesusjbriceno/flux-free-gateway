import { z } from 'zod';

export const UserSchema = z.object({
  email: z.string().email(),
  name: z.string().optional(),
  role: z.enum(['ROOT', 'ADMIN', 'APP']).default('APP'),
  lang_preference: z.enum(['ES', 'EN', 'IT', 'FR', 'PT', 'DE']).default('ES'),
});

export const ModelSchema = z.object({
  name: z.string().min(1),
  provider: z.string().min(1),
  provider_key: z.string().min(1),
  priority: z.number().int().min(0),
  status: z.enum(['ACTIVE', 'INACTIVE', 'ERROR']).default('ACTIVE'),
  config: z.any().optional(),
});

export const ApplicationSchema = z.object({
  name: z.string().min(1),
  client_id: z.string().optional(),
  client_secret: z.string().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'ERROR']).default('ACTIVE'),
});

export const ChatRequestSchema = z.object({
  message: z.string(),
  modelId: z.string().optional(),
});
