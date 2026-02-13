import { Hono } from 'hono';
import { timingSafeEqual } from 'node:crypto';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import prisma from '../db.js';
import { signJwt } from '../middleware/auth.js';
import { logger } from '../lib/logger.js';

export const authRoutes = new Hono();

// GET /auth/google — Redirige al flujo OAuth de Google
authRoutes.get('/auth/google', (c) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId || clientId.includes('REPLACE')) {
    throw new Error('Google Client ID not configured');
  }

  logger.info(`data Google OAuth redirect initiated`, { clientId: clientId.substring(0, 5) });
  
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
  
  logger.info(`data Google OAuth redirect initiated`, { 
    clientId: process.env.GOOGLE_CLIENT_ID?.substring(0, 5),
    secret: process.env.GOOGLE_CLIENT_SECRET?.substring(0, 5)
  });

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
  const dashboardUrl = process.env.PUBLIC_DASHBOARD_URL ?? 'http://localhost:4321';
  const lang = user.lang_preference.toLowerCase();
  const langPrefix = lang === 'es' ? '' : `/${lang}`;

  // Cookie de idioma
  const cookieOptions = `Path=/; Max-Age=31536000; SameSite=Lax;${isProd ? ' Secure;' : ''}`;
  c.header('Set-Cookie', `flux_lang=${lang}; ${cookieOptions}`);

  return c.redirect(`${dashboardUrl}${langPrefix}/management?token=${accessToken}`);
});

// POST /auth/app — Autenticación de aplicaciones por clientId/clientSecret
const appAuthSchema = z.object({
  client_id: z.string(),
  client_secret: z.string(),
});

authRoutes.post('/auth/app', zValidator('json', appAuthSchema), async (c) => {
  const { client_id, client_secret } = c.req.valid('json');

  const app = await prisma.application.findUnique({ where: { client_id } });

  if (!app || app.status !== 'ACTIVE') {
    return c.json({ error: 'Invalid application credentials or inactive status' }, 401);
  }

  const secretBuffer = Buffer.from(client_secret);
  const appSecretBuffer = Buffer.from(app.client_secret);
  if (
    secretBuffer.length !== appSecretBuffer.length ||
    !timingSafeEqual(secretBuffer, appSecretBuffer)
  ) {
    return c.json({ error: 'Invalid application credentials or inactive status' }, 401);
  }

  const token = await signJwt({ id: app.id, name: app.name, role: 'APP' });

  return c.json({ token, expires_in: 3600 });
});