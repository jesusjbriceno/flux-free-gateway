import { createMiddleware } from 'hono/factory';
import { timingSafeEqual } from 'node:crypto';
import * as jose from 'jose';
import prisma from '../db.js';
import { getSecret } from '../lib/secrets.js';

let jwtSecretBytes: Uint8Array | null = null;

function getJwtSecretBytes(): Uint8Array {
  jwtSecretBytes ??= new TextEncoder().encode(getSecret('JWT_SECRET', 'jwt_secret'));
  return jwtSecretBytes;
}

/**
 * Verifica y decodifica un JWT usando jose.
 */
async function verifyJwt(token: string): Promise<jose.JWTPayload | null> {
  try {
    const { payload } = await jose.jwtVerify(token, getJwtSecretBytes());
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
    .sign(getJwtSecretBytes());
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
        .find((ck) => ck.trim().startsWith('flux_token='))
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
    const app = await prisma.application.findUnique({ where: { client_id: clientId } });

    if (app) {
      const secretBuf = Buffer.from(clientSecret);
      const appSecretBuf = Buffer.from(app.client_secret);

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
  const user = c.get('user');
  const path = new URL(c.req.url).pathname;

  if (path.includes('/admin') && !['ADMIN', 'ROOT'].includes(user?.role)) {
    return c.json({ error: 'Forbidden: Admin access required', code: 403 }, 403);
  }

  return next();
});