import { z } from 'zod';

export const UserSchema = z.object({
  email: z.string().email().refine((e) => e.endsWith('@gmail.com'), {
    message: 'Only @gmail.com accounts are allowed',
  }),
});

export const ModelSchema = z.object({
  name: z.string().min(1),
  provider: z.string().min(1),
  providerKey: z.string().min(1),
  priority: z.number().int().min(0),
});

export const ApplicationSchema = z.object({
  name: z.string().min(1),
});

export const ChatRequestSchema = z.object({
  message: z.string(),
  modelId: z.string().optional(),
});
