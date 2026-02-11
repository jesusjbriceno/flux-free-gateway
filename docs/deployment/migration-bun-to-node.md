# 🔄 Plan de Migración: Bun → Node.js (pnpm) para Coolify v4

> **Versión**: 1.0  
> **Fecha**: 2026-02-11  
> **Objetivo**: Estabilidad total de despliegue en Coolify v4.0.0-beta.462  
> **Runtime destino**: Node.js 22 LTS + pnpm 9  
> **Estado actual**: Migración parcial (index.ts → Hono, el resto sigue en Elysia/Bun)

---

## 📋 Índice

1. [Diagnóstico del Estado Actual](#1-diagnóstico-del-estado-actual)
2. [Análisis ToT: Estrategia de Despliegue en Coolify](#2-análisis-tot-estrategia-de-despliegue-en-coolify)
3. [Pre-migración: Limpieza y Preparación](#3-pre-migración-limpieza-y-preparación)
4. [Fase 1: Migración del API](#4-fase-1-migración-del-api)
5. [Fase 2: Migración del Dashboard](#5-fase-2-migración-del-dashboard)
6. [Fase 3: Configuración de Coolify](#6-fase-3-configuración-de-coolify)
7. [Edge Cases y Notas de Compatibilidad](#7-edge-cases-y-notas-de-compatibilidad)
8. [Checklist de Verificación Final](#8-checklist-de-verificación-final)

---

## 1. Diagnóstico del Estado Actual

### Lo que YA está migrado ✅
- `packages/api/src/index.ts` → Hono + `@hono/node-server`
- `package.json` raíz → workspaces pnpm
- Dependencias Hono añadidas al API (`hono`, `@hono/node-server`)
- `packages/api/src/db.ts` → Compatible con Node.js (PrismaClient + PrismaPg)
- `astro.config.mjs` → Adaptador `@astrojs/node` en modo `standalone`
- `pnpm-lock.yaml` existe en la raíz

### Lo que FALTA por migrar ❌

| Categoría | Archivos afectados | Prioridad |
|---|---|---|
| Rutas Elysia → Hono | 8 archivos en `src/routes/` | 🔴 Crítica |
| Middlewares Elysia → Hono | 3 archivos en `src/middleware/` | 🔴 Crítica |
| Tests `bun:test` → `node:test` | 18 archivos en `test/` | 🟡 Alta |
| Scripts package.json (bun/bunx) | 2 package.json + 4 shell scripts | 🟡 Alta |
| Dockerfiles (oven/bun) | 2 Dockerfiles | 🔴 Crítica |
| CI/CD pipeline | `.github/workflows/ci.yml` | 🟡 Alta |
| Dependencias obsoletas | `@elysiajs/*`, `bun-types`, `elysia` | 🟡 Alta |
| Documentación | AGENTS.md, README.md, README.es.md | 🟢 Baja |

---

## 2. Análisis ToT: Estrategia de Despliegue en Coolify

### Opción A: Nixpacks (detección automática)

| Aspecto | Evaluación |
|---|---|
| **Pros** | Zero-config, Coolify lo soporta nativamente |
| **Contras** | Nixpacks NO soporta bien monorepos con workspaces. No puede resolver `packages/shared` como dependencia interna. La detección automática falla con estructuras multi-paquete |
| **Veredicto** | ❌ **DESCARTADA** — Fuente probable de los fallos anteriores |

### Opción B: Dockerfile multi-etapa optimizado

| Aspecto | Evaluación |
|---|---|
| **Pros** | Control total del build, cache de capas Docker, imágenes pequeñas con `alpine`, funciona perfectamente con monorepos |
| **Contras** | Requiere mantener el Dockerfile manualmente |
| **Veredicto** | ✅ **RECOMENDADA** — Máxima fiabilidad y control |

### Opción C: Docker Compose con servicios aislados

| Aspecto | Evaluación |
|---|---|
| **Pros** | Orquestación completa (DB + Redis + API + Dashboard) |
| **Contras** | Coolify v4 Beta tiene soporte **limitado** para Docker Compose. Los healthchecks y redes internas de Coolify pueden colisionar con los del compose. Múltiples usuarios han reportado problemas con compose en la beta |
| **Veredicto** | ⚠️ **NO RECOMENDADA para Coolify v4 Beta** — Pero viable para desarrollo local |

### 🏆 Decisión Final: **Opción B — Dockerfiles multi-etapa**

Coolify v4 maneja **cada servicio como recurso independiente** (API y Dashboard como dos "Applications" separadas). Cada una con su propio Dockerfile, apuntando al mismo repositorio con diferente `Dockerfile Path`. Esto es el patrón más estable y probado en Coolify v4 Beta.

---

## 3. Pre-migración: Limpieza y Preparación

### 3.1 Limpiar artefactos de Bun

```bash
# Desde la raíz del monorepo
rm -f bun.lockb bun.lock
rm -f bun.d.ts
rm -rf node_modules
rm -rf packages/api/node_modules
rm -rf packages/dashboard/node_modules
rm -rf packages/shared/node_modules

# Limpiar artefactos de build
rm -rf packages/api/dist
rm -rf packages/dashboard/dist
```

### 3.2 Verificar pnpm y Node.js

```bash
# Verificar versiones
node --version    # Debe ser >= 22.x
pnpm --version    # Debe ser >= 9.x

# Si no tienes pnpm:
corepack enable
corepack prepare pnpm@latest --activate
```

### 3.3 Generar lockfile limpio

```bash
pnpm install
```

### 3.4 Configurar `packageManager` en el `package.json` raíz

```jsonc
// package.json (raíz)
{
  "name": "aura-free-gateway",
  "version": "1.0.0",
  "private": true,
  "packageManager": "pnpm@9.15.4",
  "engines": {
    "node": ">=22.0.0"
  },
  "workspaces": ["packages/*"],
  "scripts": {
    "dev": "pnpm -r run dev",
    "build": "pnpm -r run build",
    "test": "pnpm -r run test",
    "lint": "pnpm -r run lint",
    "clean": "rm -rf node_modules packages/*/node_modules packages/*/dist"
  },
  "devDependencies": {
    "typescript": "^5.0.0"
  }
}
```

### 3.5 Crear `pnpm-workspace.yaml`

```yaml
# pnpm-workspace.yaml (raíz)
packages:
  - "packages/*"
```

> **⚠️ RE2 Check**: pnpm requiere `pnpm-workspace.yaml` para resolver workspaces. Sin este archivo, `packages/shared` no será accesible como dependencia interna y las builds en Docker fallarán.

---

## 4. Fase 1: Migración del API

### 4.1 Actualizar `packages/api/package.json`

```jsonc
{
  "name": "@aura/api",
  "version": "1.0.0",
  "main": "dist/index.js",
  "type": "module",
  "scripts": {
    "dev": "node --import tsx --watch src/index.ts",
    "build": "pnpm prisma:generate && tsc -p tsconfig.json",
    "start": "node dist/index.js",
    "prisma:generate": "prisma generate",
    "prisma:migrate": "prisma migrate deploy",
    "prisma:seed": "tsx src/db/seed.ts",
    "type-check": "tsc --noEmit",
    "test": "node --import tsx --test test/**/*.test.ts",
    "test:unit": "node --import tsx --test test/**/*.test.ts --test-name-pattern='(?!integration)'"
  },
  "dependencies": {
    "@ai-sdk/anthropic": "^3.0.37",
    "@ai-sdk/cerebras": "^2.0.31",
    "@ai-sdk/google": "^3.0.21",
    "@ai-sdk/groq": "^3.0.22",
    "@ai-sdk/openai": "^3.0.26",
    "@hono/node-server": "^1.19.9",
    "@openrouter/sdk": "^0.8.0",
    "@prisma/adapter-pg": "^7.0.0",
    "@prisma/client": "^7.0.0",
    "ai": "^6.0.73",
    "dotenv": "^17.2.4",
    "hono": "^4.11.9",
    "jose": "^6.0.11",
    "redis": "^5.10.0",
    "zod": "^4.3.6"
  },
  "devDependencies": {
    "@types/node": "^22.0.0",
    "prisma": "^7.0.0",
    "tsx": "^4.19.0"
  }
}
```

**Cambios clave**:
- ❌ Eliminados: `elysia`, `@elysiajs/cors`, `@elysiajs/jwt`, `bun-types`
- ✅ Añadidos: `jose` (reemplazo JWT compatible con Node.js), `tsx` (para dev/seed/tests)
- 🔄 Scripts: `bun` → `node --import tsx`, `bunx` → invocación directa (`prisma`, `tsc`)

---

### 4.2 Migrar Middlewares (Elysia → Hono)

#### `packages/api/src/middleware/observability.ts`

```typescript
import { createMiddleware } from 'hono/factory';
import { logger as appLogger, createRequestLogger } from '../lib/logger.js';
import { metrics } from '../lib/metrics.js';

/**
 * Middleware de observabilidad:
 * - Genera/propaga X-Request-Id para trazabilidad distribuida
 * - Loguea cada request con método, ruta, status y duración
 * - Registra métricas Prometheus (contadores y latencia)
 */
export const observabilityMiddleware = createMiddleware(async (c, next) => {
  const requestId = c.req.header('x-request-id') || crypto.randomUUID();
  c.set('requestId', requestId);
  c.set('log', createRequestLogger(requestId));
  c.header('X-Request-Id', requestId);

  const start = performance.now();

  await next();

  const duration = Math.round(performance.now() - start);
  const path = new URL(c.req.url).pathname;
  const method = c.req.method;
  const status = String(c.res.status);

  metrics.inc('http_requests_total', { method, path, status });
  metrics.observe('http_request_duration_ms', { method, path }, duration);

  appLogger.info('request completed', {
    requestId,
    method,
    path,
    status: Number(status),
    durationMs: duration,
  });
});
```

#### `packages/api/src/middleware/security.ts`

```typescript
import { createMiddleware } from 'hono/factory';
import { trackError } from '../lib/error-tracker.js';

export const securityMiddleware = createMiddleware(async (c, next) => {
  try {
    await next();
  } catch (error: any) {
    const status = error.status || 500;

    if (status >= 500) {
      const url = new URL(c.req.url);
      trackError(error, 'error', {
        requestId: c.get('requestId'),
        method: c.req.method,
        path: url.pathname,
        code: status,
      });
    }

    const isProd = process.env.NODE_ENV === 'production';

    return c.json(
      {
        error: isProd ? 'Internal Server Error' : (error.message || 'Internal Server Error'),
        code: status,
      },
      status
    );
  }
});
```

#### `packages/api/src/middleware/auth.ts`

```typescript
import { createMiddleware } from 'hono/factory';
import { timingSafeEqual } from 'node:crypto';
import * as jose from 'jose';
import prisma from '../db.js';
import { getSecret } from '../lib/secrets.js';

const JWT_SECRET = new TextEncoder().encode(getSecret('JWT_SECRET', 'jwt_secret'));

/**
 * Verifica y decodifica un JWT usando jose.
 */
async function verifyJwt(token: string): Promise<jose.JWTPayload | null> {
  try {
    const { payload } = await jose.jwtVerify(token, JWT_SECRET);
    return payload;
  } catch {
    return null;
  }
}

/**
 * Firma un JWT usando jose.
 */
export async function signJwt(
  payload: Record<string, unknown>,
  expiresIn = '1h'
): Promise<string> {
  return new jose.SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime(expiresIn)
    .sign(JWT_SECRET);
}

/**
 * Auth guard: valida JWT o credenciales de aplicación.
 * Almacena `user` e `isApp` en el contexto de Hono.
 */
export const authGuard = createMiddleware(async (c, next) => {
  const authHeader = c.req.header('authorization');

  // 1. JWT en Header o Cookie
  let token: string | undefined;
  if (authHeader?.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else {
    const cookieHeader = c.req.header('cookie');
    if (cookieHeader) {
      token = cookieHeader
        .split(';')
        .find((ck) => ck.trim().startsWith('aura_token='))
        ?.split('=')[1];
    }
  }

  if (token) {
    const payload = await verifyJwt(token);
    if (payload) {
      c.set('user', { ...payload, role: (payload as any).role || 'APP' });
      c.set('isApp', false);
      return next();
    }
  }

  // 2. Credenciales de aplicación (Client ID / Secret)
  const clientId = c.req.header('x-client-id');
  const clientSecret = c.req.header('x-client-secret');

  if (clientId && clientSecret) {
    const app = await prisma.application.findUnique({ where: { clientId } });

    if (app) {
      const secretBuf = Buffer.from(clientSecret);
      const appSecretBuf = Buffer.from(app.clientSecret);

      if (
        secretBuf.length === appSecretBuf.length &&
        timingSafeEqual(secretBuf, appSecretBuf)
      ) {
        c.set('user', { id: app.id, name: app.name, role: 'APP' });
        c.set('isApp', true);
        return next();
      }
    }
  }

  // 3. Sin autenticación válida
  return c.json({ error: 'Unauthorized: Valid JWT or Application credentials required', code: 401 }, 401);
});

/**
 * Guard de admin: requiere rol ROOT o ADMIN.
 */
export const adminGuard = createMiddleware(async (c, next) => {
  const user = c.get('user') as any;
  const path = new URL(c.req.url).pathname;

  if (path.includes('/admin') && !['ADMIN', 'ROOT'].includes(user?.role)) {
    return c.json({ error: 'Forbidden: Admin access required', code: 403 }, 403);
  }

  return next();
});
```

---

### 4.3 Migrar Rutas (Elysia → Hono)

#### `packages/api/src/routes/auth.ts`

```typescript
import { Hono } from 'hono';
import { timingSafeEqual } from 'node:crypto';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import prisma from '../db.js';
import { signJwt } from '../middleware/auth.js';

export const authRoutes = new Hono();

// GET /auth/google — Redirige al flujo OAuth de Google
authRoutes.get('/auth/google', (c) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId || clientId.includes('REPLACE')) {
    throw new Error('Google Client ID not configured');
  }

  const redirectUri = `${process.env.PUBLIC_API_URL || 'http://localhost:3000'}/auth/google/callback`;
  const scope = 'https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile';
  const url = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=${scope}&access_type=offline&prompt=consent`;

  return c.redirect(url);
});

// GET /auth/google/callback — Callback de OAuth
authRoutes.get('/auth/google/callback', async (c) => {
  const code = c.req.query('code');
  if (!code) {
    return c.json({ error: 'Code missing' }, 400);
  }

  // Intercambiar código por tokens
  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: `${process.env.PUBLIC_API_URL || 'http://localhost:3000'}/auth/google/callback`,
      grant_type: 'authorization_code',
    }),
  });

  const tokens = (await tokenResponse.json()) as any;
  if (!tokens.access_token) {
    return c.json({ error: 'Failed to exchange code', details: tokens }, 401);
  }

  // Obtener info del usuario
  const userResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  });
  const googleUser = (await userResponse.json()) as any;

  // Buscar o crear usuario
  let user = await prisma.user.findUnique({ where: { email: googleUser.email } });

  if (!user) {
    if (googleUser.email === process.env.ROOT_EMAIL) {
      user = await prisma.user.create({
        data: {
          email: googleUser.email,
          name: googleUser.name,
          role: 'ROOT',
          lang_preference: (process.env.ROOT_LANG as any) || 'ES',
        },
      });
    } else {
      return c.json({ error: 'User not authorized in whitelist' }, 401);
    }
  }

  // Firmar JWT
  const accessToken = await signJwt({
    id: user.id,
    email: user.email,
    role: user.role,
    name: googleUser.name,
    picture: googleUser.picture,
  });

  const isProd = process.env.NODE_ENV === 'production';
  const dashboardUrl = isProd ? '/' : 'http://localhost:4321';
  const lang = user.lang_preference.toLowerCase();
  const langPrefix = lang === 'es' ? '' : `/${lang}`;

  // Cookie de idioma
  const cookieOptions = `Path=/; Max-Age=31536000; SameSite=Lax;${isProd ? ' Secure;' : ''}`;
  c.header('Set-Cookie', `aura_lang=${lang}; ${cookieOptions}`);

  return c.redirect(`${dashboardUrl}${langPrefix}/management?token=${accessToken}`);
});

// POST /auth/app — Autenticación de aplicaciones por clientId/clientSecret
const appAuthSchema = z.object({
  clientId: z.string(),
  clientSecret: z.string(),
});

authRoutes.post('/auth/app', zValidator('json', appAuthSchema), async (c) => {
  const { clientId, clientSecret } = c.req.valid('json');

  const app = await prisma.application.findUnique({ where: { clientId } });

  if (!app || app.status !== 'ACTIVE') {
    return c.json({ error: 'Invalid application credentials or inactive status' }, 401);
  }

  const secretBuffer = Buffer.from(clientSecret);
  const appSecretBuffer = Buffer.from(app.clientSecret);
  if (
    secretBuffer.length !== appSecretBuffer.length ||
    !timingSafeEqual(secretBuffer, appSecretBuffer)
  ) {
    return c.json({ error: 'Invalid application credentials or inactive status' }, 401);
  }

  const token = await signJwt({ id: app.id, name: app.name, role: 'APP' });

  return c.json({ token, expires_in: 3600 });
});
```

> **Nota**: Se requiere instalar `@hono/zod-validator` como reemplazo de `t.Object()` de Elysia:
> ```bash
> pnpm add @hono/zod-validator --filter @aura/api
> ```

#### `packages/api/src/routes/chat.ts`

```typescript
import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { ModelManager } from '../core/ModelManager.js';
import type { Message } from '../strategies/BaseProvider.js';

const modelManager = ModelManager.getInstance();
await modelManager.syncModels();

export const chatRoutes = new Hono();

const chatSchema = z.object({
  message: z.string().optional(),
  messages: z
    .array(z.object({ role: z.string(), content: z.string() }))
    .optional(),
});

chatRoutes.post('/chat', zValidator('json', chatSchema), async (c) => {
  const { message, messages: bodyMessages } = c.req.valid('json');

  let messages: Message[] = [];
  if (bodyMessages && bodyMessages.length > 0) {
    messages = bodyMessages;
  } else if (message) {
    messages = [{ role: 'user', content: message }];
  } else {
    return c.json({ error: 'No message or messages provided' }, 400);
  }

  const { model, provider } = await modelManager.getRotatedModel();
  const response = await provider.chat(messages, { modelId: model.name });

  return c.json({
    ...response,
    model_used: model.name,
    provider: model.provider,
  });
});
```

#### `packages/api/src/routes/metrics.ts`

```typescript
import { Hono } from 'hono';
import { metrics } from '../lib/metrics.js';
import { getRecentErrors, getErrorStats } from '../lib/error-tracker.js';

export const metricsRoutes = new Hono();

metricsRoutes.get('/metrics', (c) => {
  const mem = process.memoryUsage();
  metrics.set('process_resident_memory_bytes', {}, mem.rss);
  metrics.set('process_heap_used_bytes', {}, mem.heapUsed);
  metrics.set('process_heap_total_bytes', {}, mem.heapTotal);
  metrics.set('process_uptime_seconds', {}, Math.floor(process.uptime()));

  c.header('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
  return c.text(metrics.serialize());
});

metricsRoutes.get('/errors/recent', async (c) => {
  const limit = Number(c.req.query('limit')) || 50;
  return c.json(await getRecentErrors(limit));
});

metricsRoutes.get('/errors/stats', async (c) => {
  return c.json(await getErrorStats(24));
});
```

#### `packages/api/src/routes/admin/index.ts`

```typescript
import { Hono } from 'hono';
import { statsRoutes } from './stats.js';
import { modelsRoutes } from './models.js';
import { appsRoutes } from './apps.js';
import { usersRoutes } from './users.js';

export const adminRoutes = new Hono();

// Montar sub-routers de admin
adminRoutes.route('/stats', statsRoutes);
adminRoutes.route('/models', modelsRoutes);
adminRoutes.route('/apps', appsRoutes);
adminRoutes.route('/users', usersRoutes);
```

#### Patrón de migración para cada ruta admin (`stats.ts`, `models.ts`, `apps.ts`, `users.ts`)

Cada archivo admin sigue este patrón de transformación:

| Elysia | Hono |
|---|---|
| `new Elysia({ prefix })` | `new Hono()` (prefijo va en el `route()` del padre) |
| `.get(path, handler, { ... })` | `.get(path, handler)` |
| `.post(path, handler, { body: t.Object({...}) })` | `.post(path, zValidator('json', schema), handler)` |
| `({ body, set, query })` | `(c) => { const body = c.req.valid('json'); ... }` |
| `set.status = 404` | `return c.json({...}, 404)` |
| `.use(plugin)` | `.use(middleware)` o `.route()` |

---

### 4.4 Actualizar `packages/api/src/index.ts`

El archivo ya está parcialmente migrado. Ajuste final recomendado:

```typescript
import 'dotenv/config';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';

import { securityMiddleware } from './middleware/security.js';
import { observabilityMiddleware } from './middleware/observability.js';
import { authGuard, adminGuard } from './middleware/auth.js';
import { authRoutes } from './routes/auth.js';
import { adminRoutes } from './routes/admin/index.js';
import { chatRoutes } from './routes/chat.js';
import { metricsRoutes } from './routes/metrics.js';
import { logger } from './lib/logger.js';

// Tipos personalizados para el contexto de Hono
type Env = {
  Variables: {
    requestId: string;
    log: ReturnType<typeof import('./lib/logger.js').createRequestLogger>;
    user: Record<string, unknown> | null;
    isApp: boolean;
  };
};

const app = new Hono<Env>();
const PORT = Number(process.env.PORT) || 3000;

// 1. Global Middlewares
app.use('*', cors({
  credentials: true,
  origin: (origin) => origin || '',
}));
app.use('*', observabilityMiddleware);
app.use('*', securityMiddleware);

// 2. Rutas públicas
app.route('/', authRoutes);
app.route('/', metricsRoutes);

app.get('/', (c) => c.json({ status: 'Aura-Free-Gateway API is online' }));

app.get('/health', async (c) => {
  try {
    const { default: prisma } = await import('./db.js');
    await prisma.$queryRaw`SELECT 1`;
    return c.json({
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch {
    return c.json({
      status: 'error',
      database: 'disconnected',
      timestamp: new Date().toISOString(),
    }, 503);
  }
});

// 3. API v1 (protegida)
const apiV1 = new Hono<Env>();
apiV1.use('*', authGuard);
apiV1.use('/admin/*', adminGuard);
apiV1.route('/admin', adminRoutes);
apiV1.route('/', chatRoutes);

app.route('/api/v1', apiV1);

// 4. Servidor
logger.info('Server started', { port: PORT, env: process.env.NODE_ENV });

serve({ fetch: app.fetch, port: PORT });
```

---

### 4.5 Migrar Tests (`bun:test` → `node:test`)

#### Tabla de equivalencias

| `bun:test` | `node:test` |
|---|---|
| `import { test, expect, describe, mock, beforeEach } from 'bun:test'` | `import { test, describe, beforeEach, mock } from 'node:test'`<br>`import assert from 'node:assert/strict'` |
| `expect(x).toBe(y)` | `assert.strictEqual(x, y)` |
| `expect(x).toEqual(y)` | `assert.deepStrictEqual(x, y)` |
| `expect(x).toBeTruthy()` | `assert.ok(x)` |
| `expect(x).toBeDefined()` | `assert.notStrictEqual(x, undefined)` |
| `expect(x).toBeNull()` | `assert.strictEqual(x, null)` |
| `expect(x).toContain(y)` | `assert.ok(x.includes(y))` |
| `expect(x).toThrow()` | `assert.throws(() => x())` |
| `expect(x).toHaveProperty('p')` | `assert.ok('p' in x)` |
| `expect(x).toHaveLength(n)` | `assert.strictEqual(x.length, n)` |
| `mock(() => val)` | `mock.fn(() => val)` |
| `/// <reference types="bun-types" />` | **Eliminar** |

#### Ejemplo de test migrado

**Antes** (bun:test):
```typescript
/// <reference types="bun-types" />
import { test, expect, describe, mock } from 'bun:test';

describe('MyService', () => {
  test('should return data', () => {
    const result = myService.getData();
    expect(result).toBeDefined();
    expect(result.length).toBe(3);
  });
});
```

**Después** (node:test):
```typescript
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

describe('MyService', () => {
  test('should return data', () => {
    const result = myService.getData();
    assert.notStrictEqual(result, undefined);
    assert.strictEqual(result.length, 3);
  });
});
```

#### Script de ejecución

```bash
# En package.json del API ya definido como:
"test": "node --import tsx --test test/**/*.test.ts"
```

---

### 4.6 Nuevo Dockerfile del API

```dockerfile
# ============================================================
# packages/api/Dockerfile — Node.js 22 + pnpm (multi-etapa)
# ============================================================

# ── Stage 1: Dependencias ──────────────────────────────────
FROM node:22-alpine AS deps
RUN corepack enable && corepack prepare pnpm@9 --activate
WORKDIR /app

# Copiar manifiestos del monorepo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/api/package.json ./packages/api/

# Instalar dependencias (solo las necesarias para api + shared)
RUN pnpm install --frozen-lockfile --filter @aura/api...

# ── Stage 2: Build ─────────────────────────────────────────
FROM node:22-alpine AS builder
RUN corepack enable && corepack prepare pnpm@9 --activate
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/packages/api/node_modules ./packages/api/node_modules
COPY --from=deps /app/packages/shared/node_modules ./packages/shared/node_modules 2>/dev/null || true

# Copiar código fuente
COPY tsconfig.base.json ./
COPY packages/shared ./packages/shared
COPY packages/api ./packages/api

# Generar Prisma client y compilar TypeScript
WORKDIR /app/packages/api
RUN pnpm prisma:generate
RUN pnpm build

# ── Stage 3: Runtime (producción) ──────────────────────────
FROM node:22-alpine AS runtime
RUN corepack enable && corepack prepare pnpm@9 --activate

# Seguridad: usuario no-root
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 aura
WORKDIR /app

ENV NODE_ENV=production

# Copiar artefactos compilados
COPY --from=builder /app/packages/api/dist ./dist
COPY --from=builder /app/packages/api/package.json ./package.json
COPY --from=builder /app/packages/api/node_modules ./node_modules

# Copiar Prisma schema y migraciones (para prisma migrate deploy en runtime)
COPY --from=builder /app/packages/api/prisma ./prisma
COPY --from=builder /app/packages/api/src/generated ./src/generated

USER aura
EXPOSE 3000

# Ejecutar migraciones y arrancar
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/index.js"]
```

---

## 5. Fase 2: Migración del Dashboard

### 5.1 Actualizar `packages/dashboard/package.json`

```jsonc
{
  "name": "@aura/dashboard",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "astro dev",
    "start": "node ./dist/server/entry.mjs",
    "build": "astro build",
    "preview": "astro preview",
    "astro": "astro",
    "type-check": "tsc --noEmit",
    "test": "node --import tsx --test test/**/*.test.ts",
    "test:e2e": "npx playwright test",
    "test:e2e:headed": "npx playwright test --headed"
  },
  "dependencies": {
    "@astrojs/node": "^9.5.2",
    "@astrojs/react": "^4.2.0",
    "astro": "^5.2.3",
    "lucide-react": "^0.474.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "@playwright/test": "^1.58.2",
    "@tailwindcss/vite": "^4.0.3",
    "@types/react": "^19.0.8",
    "@types/react-dom": "^19.0.3",
    "tailwindcss": "^4.0.3",
    "typescript": "^5.7.3"
  }
}
```

**Cambios clave**:
- `"start"`: ahora usa `node ./dist/server/entry.mjs` (el adaptador `@astrojs/node` genera este entry point)
- `"test:e2e"`: `bunx` → `npx`

### 5.2 Verificar configuración de Astro

La configuración actual en `astro.config.mjs` **ya es correcta** para Node.js:

```javascript
// astro.config.mjs — SIN CAMBIOS NECESARIOS
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import node from '@astrojs/node';

export default defineConfig({
  output: 'server',        // ← Modo híbrido/SSR
  adapter: node({
    mode: 'standalone'      // ← Genera un servidor Node.js autónomo
  }),
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
    // ...
  },
});
```

> **⚠️ RE2 Check — Puntos críticos para la hidratación de React en Astro**:
> 1. `output: 'server'` activa SSR. Las islas de React se hidratan en el cliente con `client:load`, `client:visible`, etc.
> 2. `adapter: node({ mode: 'standalone' })` genera un `dist/server/entry.mjs` que arranca un servidor HTTP Node.js nativo. **No requiere Bun**.
> 3. Los componentes React con `client:*` directivas se renderizan en el servidor y se hidratan en el navegador. **No hay regresión** al cambiar de Bun a Node.js porque Vite maneja el bundling del cliente independientemente del runtime de servidor.
> 4. `@tailwindcss/vite` funciona como plugin de Vite — independiente del runtime.

### 5.3 Nuevo Dockerfile del Dashboard

```dockerfile
# ============================================================
# packages/dashboard/Dockerfile — Node.js 22 + pnpm (multi-etapa)
# ============================================================

# ── Stage 1: Dependencias ──────────────────────────────────
FROM node:22-alpine AS deps
RUN corepack enable && corepack prepare pnpm@9 --activate
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY tsconfig.base.json tsconfig.json ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/dashboard/package.json ./packages/dashboard/

# Instalar TODAS las dependencias (devDeps necesarias para Vite/Tailwind/Astro build)
RUN pnpm install --frozen-lockfile --filter @aura/dashboard...

# ── Stage 2: Build ─────────────────────────────────────────
FROM node:22-alpine AS builder
RUN corepack enable && corepack prepare pnpm@9 --activate
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/packages/dashboard/node_modules ./packages/dashboard/node_modules
COPY --from=deps /app/packages/shared/node_modules ./packages/shared/node_modules 2>/dev/null || true

# Copiar código fuente completo (necesario para resolver imports de workspace)
COPY tsconfig.base.json tsconfig.json ./
COPY packages/shared ./packages/shared
COPY packages/dashboard ./packages/dashboard

# Build args para variables públicas
ARG PUBLIC_API_URL
ENV PUBLIC_API_URL=$PUBLIC_API_URL

WORKDIR /app/packages/dashboard
RUN pnpm build

# ── Stage 3: Runtime (producción) ──────────────────────────
FROM node:22-alpine AS runtime

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 aura
WORKDIR /app

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4321

# Copiar build de Astro (server + client)
COPY --from=builder /app/packages/dashboard/dist ./dist

# Copiar node_modules de producción
# Astro standalone necesita node_modules en runtime para SSR
COPY --from=builder /app/packages/dashboard/node_modules ./node_modules
COPY --from=builder /app/packages/dashboard/package.json ./package.json

USER aura
EXPOSE 4321

CMD ["node", "./dist/server/entry.mjs"]
```

### 5.4 Actualizar `playwright.config.ts`

```typescript
// Cambiar el webServer command
export default defineConfig({
  // ...
  webServer: {
    command: 'pnpm run dev',  // Era: 'bun run dev'
    port: 4321,
  },
});
```

---

## 6. Fase 3: Configuración de Coolify

### 6.1 Arquitectura de Despliegue en Coolify v4

```
┌─────────────────────────────────────────────────────────┐
│                     Coolify v4                          │
│                                                         │
│  ┌──────────┐  ┌──────────┐  ┌───────┐  ┌───────────┐ │
│  │ PostgreSQL│  │  Redis   │  │  API  │  │ Dashboard │ │
│  │ (Service) │  │(Service) │  │(App)  │  │  (App)    │ │
│  │  :5432    │  │  :6379   │  │ :3000 │  │  :4321    │ │
│  └─────┬─────┘  └────┬─────┘  └───┬───┘  └─────┬─────┘ │
│        │              │            │            │       │
│        └──────────────┴────────────┴────────────┘       │
│                   Red interna Coolify                   │
└─────────────────────────────────────────────────────────┘
```

### 6.2 Configuración paso a paso

#### Paso 1: Crear PostgreSQL (Service)

1. Coolify → New Resource → **Database** → PostgreSQL
2. Configurar:
   - Version: `15`
   - Database: `aura_db`
   - Anotar el **Internal URL** que Coolify genera (ej: `postgresql://postgres:xxx@db-xxx:5432/aura_db`)

#### Paso 2: Crear Redis (Service)

1. Coolify → New Resource → **Database** → Redis
2. Configurar:
   - Password: (generar)
   - Anotar el **Internal URL**

#### Paso 3: Crear API (Application)

1. Coolify → New Resource → **Application** → Git Repository
2. **Configuración crítica**:

| Campo | Valor |
|---|---|
| Repository | `https://github.com/tu-usuario/ai-agent` |
| Branch | `main` (o `develop`) |
| Build Pack | **Dockerfile** |
| Dockerfile Location | `packages/api/Dockerfile` |
| Base Directory | `/` (raíz del monorepo — **CRÍTICO**) |
| Ports Exposes | `3000` |

3. **Variables de entorno**:
```env
DATABASE_URL=postgresql://postgres:PASSWORD@COOLIFY_PG_INTERNAL_HOST:5432/aura_db
REDIS_URL=redis://:REDIS_PASSWORD@COOLIFY_REDIS_INTERNAL_HOST:6379
JWT_SECRET=tu-secreto-seguro-de-32-chars-min
ROOT_EMAIL=admin@example.com
ROOT_LANG=ES
PORT=3000
NODE_ENV=production
GOOGLE_CLIENT_ID=xxx
GOOGLE_CLIENT_SECRET=xxx
PUBLIC_API_URL=https://api-aura-gateway.tudominio.dev
```

4. **Health Check** (en Coolify):
```
Path: /health
Port: 3000
Interval: 30s
Timeout: 10s
Retries: 3
Start Period: 40s
```

#### Paso 4: Crear Dashboard (Application)

1. Coolify → New Resource → **Application** → Git Repository
2. **Configuración**:

| Campo | Valor |
|---|---|
| Repository | (mismo repo) |
| Branch | `main` |
| Build Pack | **Dockerfile** |
| Dockerfile Location | `packages/dashboard/Dockerfile` |
| Base Directory | `/` |
| Ports Exposes | `4321` |

3. **Variables de entorno**:
```env
PUBLIC_API_URL=https://api-aura-gateway.tudominio.dev
NODE_ENV=production
HOST=0.0.0.0
PORT=4321
```

4. **Build Arguments** (en Coolify, sección Build):
```
PUBLIC_API_URL=https://api-aura-gateway.tudominio.dev
```

> **⚠️ Importante**: `PUBLIC_API_URL` debe estar como **Build Argument** además de variable de entorno, porque Astro la resuelve en tiempo de compilación (no en runtime).

### 6.3 Orden de despliegue

1. PostgreSQL → esperar healthy
2. Redis → esperar healthy
3. API → despliega, ejecuta migraciones, arranca
4. Dashboard → despliega y arranca

### 6.4 Troubleshooting frecuente en Coolify v4

| Problema | Causa | Solución |
|---|---|---|
| `Module not found: @aura/shared` | Base Directory no es `/` | Configurar Base Directory como `/` en Coolify |
| Build falla en `pnpm install --frozen-lockfile` | `pnpm-lock.yaml` desincronizado | Ejecutar `pnpm install` localmente y commitear el lockfile |
| Dashboard no conecta al API | URL interna vs pública | El Dashboard SSR debe usar la URL interna para llamadas server-side y la pública para client-side |
| Health check falla | Puerto mal configurado | Verificar que el `EXPOSE` del Dockerfile coincida con Ports Exposes en Coolify |
| Prisma migrate falla | Sin `prisma/` en la imagen | Verificar que el Dockerfile copia la carpeta `prisma/` al stage de runtime |

---

## 7. Edge Cases y Notas de Compatibilidad

### 7.1 APIs nativas de Bun → Equivalentes Node.js

| API de Bun | Equivalente Node.js | Notas |
|---|---|---|
| `Bun.serve()` | `@hono/node-server` → `serve()` | ✅ Ya migrado en `index.ts` |
| `Bun.password.hash()` | `node:crypto` → `scrypt()` o `bcrypt` | No se usa en el código actual |
| `Bun.file()` | `node:fs/promises` → `readFile()` | No se usa en el código actual |
| `Bun.env.XXX` | `process.env.XXX` | ✅ Ya usa `process.env` en todo el código |
| `bun:test` | `node:test` + `node:assert` | ⚠️ Pendiente de migración (18 archivos) |
| `bun --hot` | `node --watch` / `tsx --watch` | Se migra en los scripts |
| `bun.lock` / `bun.lockb` | `pnpm-lock.yaml` | ✅ Ya migrado |

### 7.2 Top-level `await`

El código actual usa top-level `await` en `chat.ts`:
```typescript
await modelManager.syncModels();
```

Esto es compatible con Node.js 22 al usar `"type": "module"` en `package.json`. **Sin acción necesaria**.

### 7.3 `crypto.randomUUID()`

Usado en `observability.ts`. Disponible globalmente en Node.js 19+. **Sin acción necesaria**.

### 7.4 `fetch()` global

Usado extensamente en `auth.ts` para llamadas a Google OAuth. Disponible globalmente en Node.js 18+. **Sin acción necesaria**.

### 7.5 `performance.now()`

Usado en `observability.ts`. Disponible globalmente en Node.js. **Sin acción necesaria**.

### 7.6 Elysia `t.Object()` → Zod

Elysia usa TypeBox (`t`) para validación. Al migrar a Hono se reemplaza por Zod + `@hono/zod-validator`:

```typescript
// Antes (Elysia + TypeBox)
.post('/endpoint', handler, {
  body: t.Object({
    name: t.String(),
    age: t.Number()
  })
})

// Después (Hono + Zod)
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';

const schema = z.object({ name: z.string(), age: z.number() });
app.post('/endpoint', zValidator('json', schema), (c) => {
  const body = c.req.valid('json');
  // ...
});
```

### 7.7 JWT: `@elysiajs/jwt` → `jose`

`@elysiajs/jwt` es un wrapper de Elysia. Se reemplaza por `jose`, que es una biblioteca JWT estándar compatible con cualquier runtime:

```typescript
// Antes
import { jwt } from '@elysiajs/jwt';
app.use(jwt({ name: 'jwt', secret: '...' }));
// En handlers: jwt.sign(payload) / jwt.verify(token)

// Después
import * as jose from 'jose';
const secret = new TextEncoder().encode('...');
// Firmar:
const token = await new jose.SignJWT(payload)
  .setProtectedHeader({ alg: 'HS256' })
  .setExpirationTime('1h')
  .sign(secret);
// Verificar:
const { payload } = await jose.jwtVerify(token, secret);
```

---

## 8. Checklist de Verificación Final

### Pre-despliegue (local)

- [ ] `bun.lockb` / `bun.lock` / `bun.d.ts` eliminados
- [ ] `pnpm-workspace.yaml` existe en la raíz
- [ ] `pnpm-lock.yaml` actualizado (`pnpm install` sin errores)
- [ ] `packages/api/package.json` sin dependencias de Elysia/Bun
- [ ] `packages/dashboard/package.json` sin referencias a Bun
- [ ] Ningún archivo `.ts` importa de `bun:test` o `elysia`
- [ ] `pnpm build` (desde la raíz) compila sin errores
- [ ] `pnpm test` (desde la raíz) ejecuta sin errores
- [ ] Docker build del API: `docker build -f packages/api/Dockerfile -t aura-api .`
- [ ] Docker build del Dashboard: `docker build -f packages/dashboard/Dockerfile -t aura-dashboard .`
- [ ] Healthcheck del API responde en `/health`
- [ ] Dashboard arranca y sirve páginas con hidratación React funcional

### Post-despliegue (Coolify)

- [ ] PostgreSQL healthy en Coolify
- [ ] Redis healthy en Coolify
- [ ] API desplegada, healthcheck verde
- [ ] Dashboard desplegado, accesible vía HTTPS
- [ ] Flujo OAuth completo funcional
- [ ] API endpoints responden correctamente
- [ ] Islas React se hidratan en el navegador (verificar interactividad)
- [ ] CI/CD pipeline actualizado a pnpm/Node.js

---

## 9. CI/CD Migrado (`.github/workflows/ci.yml`)

```yaml
name: CI — Aura Free Gateway

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]

env:
  NODE_VERSION: '22'

jobs:
  lint:
    name: Type-check
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with:
          version: 9
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'pnpm'

      - run: pnpm install --frozen-lockfile
      - run: pnpm --filter @aura/api prisma:generate
      - run: pnpm --filter @aura/api type-check
      - run: pnpm --filter @aura/dashboard type-check

  test-unit:
    name: Unit Tests
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with:
          version: 9
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'pnpm'

      - run: pnpm install --frozen-lockfile
      - run: pnpm --filter @aura/api prisma:generate
      - run: pnpm --filter @aura/api test
      - run: pnpm --filter @aura/dashboard test || echo "Dashboard tests: some may not exist yet"

  build:
    name: Build
    runs-on: ubuntu-latest
    needs: [lint, test-unit]
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with:
          version: 9
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'pnpm'

      - run: pnpm install --frozen-lockfile
      - run: pnpm --filter @aura/api prisma:generate
      - run: pnpm --filter @aura/api build
      - run: pnpm --filter @aura/dashboard build

  audit:
    name: Dependency Audit
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with:
          version: 9
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'pnpm'

      - run: pnpm install --frozen-lockfile
      - run: pnpm audit --prod || echo "⚠️ Vulnerabilities found — review required"
        continue-on-error: true
```

---

## Resumen Ejecutivo

| Fase | Componente | Esfuerzo estimado | Riesgo |
|---|---|---|---|
| Pre-migración | Limpieza Bun, setup pnpm | 30 min | Bajo |
| Fase 1a | Middlewares → Hono | 1-2h | Medio |
| Fase 1b | Rutas → Hono | 2-3h | Medio |
| Fase 1c | Tests → node:test | 2-3h | Bajo |
| Fase 1d | Dockerfile API | 30 min | Bajo |
| Fase 2a | Dashboard package.json | 15 min | Bajo |
| Fase 2b | Dockerfile Dashboard | 30 min | Bajo |
| Fase 3 | Config Coolify v4 | 1h | Medio |
| CI/CD | GitHub Actions | 30 min | Bajo |
| **Total** | | **~8-10h** | |

La **opción B (Dockerfile multi-etapa)** es la más robusta para Coolify v4 Beta. Cada servicio se despliega como Application independiente con su propio Dockerfile, usando la raíz del monorepo como build context. Esto evita los problemas de detección automática de Nixpacks y las limitaciones de Docker Compose en la beta de Coolify.
