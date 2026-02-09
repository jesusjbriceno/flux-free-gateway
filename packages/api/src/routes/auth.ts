import { Elysia, t } from 'elysia';
import { jwt } from '@elysiajs/jwt';
import { timingSafeEqual } from 'crypto';
import prisma from '../db.ts';
import { getSecret } from '../lib/secrets.ts';

export const authRoutes = new Elysia({ prefix: '/auth' })
  .use(
    jwt({
      name: 'jwt',
      secret: getSecret('JWT_SECRET', 'jwt_secret')
    })
  )
  .get('/google', ({ redirect }) => {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId || clientId.includes('REPLACE')) {
      throw new Error('Google Client ID not configured');
    }
    
    const redirectUri = `${process.env.PUBLIC_API_URL || 'http://localhost:3000'}/auth/google/callback`;
    const scope = 'https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile';
    
    const url = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=${scope}&access_type=offline&prompt=consent`;
    
    return redirect(url);
  })
  .get('/google/callback', async ({ query, jwt, set, redirect }) => {
    const { code } = query;
    if (!code) {
      set.status = 400;
      return { error: 'Code missing' };
    }

    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: `${process.env.PUBLIC_API_URL || 'http://localhost:3000'}/auth/google/callback`,
        grant_type: 'authorization_code'
      })
    });

    const tokens = await tokenResponse.json();
    if (!tokens.access_token) {
      set.status = 401;
      return { error: 'Failed to exchange code', details: tokens };
    }

    const userResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` }
    });
    const googleUser = await userResponse.json();

    if (!googleUser.email.endsWith('@gmail.com') && !googleUser.email.endsWith('@aura.io')) {
      set.status = 403;
      return { error: 'Only authorized domains are allowed' };
    }

    const user = await prisma.user.findUnique({
      where: { email: googleUser.email }
    });

    if (!user) {
      if (googleUser.email === process.env.ROOT_EMAIL) {
         await prisma.user.create({
           data: {
             email: googleUser.email,
             name: googleUser.name,
             role: 'ROOT',
             lang_preference: (process.env.ROOT_LANG as any) || 'ES'
           }
         });
      } else {
        set.status = 401;
        return { error: 'User not authorized in whitelist' };
      }
    }

    const dbUser = user || await prisma.user.findUnique({ where: { email: googleUser.email } });

    const accessToken = await jwt.sign({
      id: dbUser!.id,
      email: dbUser!.email,
      role: dbUser!.role,
      name: googleUser.name,
      picture: googleUser.picture
    });

    const isProd = process.env.NODE_ENV === 'production';
    const dashboardUrl = isProd ? '/' : 'http://localhost:4321';
    const lang = dbUser!.lang_preference.toLowerCase();
    const langPrefix = lang === 'es' ? '' : `/${lang}`;

    // Set language cookie (readable by JS)
    const cookieOptions = `Path=/; Max-Age=31536000; SameSite=Lax;${isProd ? ' Secure;' : ''}`;
    (set.headers as any)['Set-Cookie'] = [
      `aura_lang=${lang}; ${cookieOptions}`,
    ];

    // Pass token via URL param so the dashboard stores it in localStorage
    return redirect(`${dashboardUrl}${langPrefix}/management?token=${accessToken}`);
  })
  .post('/app', async ({ body, jwt, set }) => {
    const { clientId, clientSecret } = body;
    
    const app = await prisma.application.findUnique({
      where: { clientId }
    });

    if (!app || app.status !== 'ACTIVE') {
      set.status = 401;
      return { error: 'Invalid application credentials or inactive status' };
    }

    // V-002: Timing-safe comparison to prevent timing attacks
    const secretBuffer = Buffer.from(clientSecret);
    const appSecretBuffer = Buffer.from(app.clientSecret);
    if (secretBuffer.length !== appSecretBuffer.length || !timingSafeEqual(secretBuffer, appSecretBuffer)) {
      set.status = 401;
      return { error: 'Invalid application credentials or inactive status' };
    }

    const token = await jwt.sign({
      id: app.id,
      name: app.name,
      role: 'APP'
    });

    return { 
      token,
      expires_in: 3600 // Standard 1h
    };
  }, {
    body: t.Object({
      clientId: t.String(),
      clientSecret: t.String()
    })
  });
