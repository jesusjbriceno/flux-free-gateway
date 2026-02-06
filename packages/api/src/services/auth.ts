import { Elysia, t } from 'elysia';
import { jwt } from '@elysiajs/jwt';
import prisma from '../db';

export const authService = (app: Elysia) =>
  app
    .use(
      jwt({
        name: 'jwt',
        secret: process.env.JWT_SECRET!
      })
    )
    .group('/auth', (group: any) =>
      group
        .get('/google', ({ redirect }: { redirect: any }) => {
          const clientId = process.env.GOOGLE_CLIENT_ID;
          if (!clientId || clientId.includes('REPLACE')) {
            throw new Error('Google Client ID not configured');
          }
          
          const redirectUri = `${process.env.PUBLIC_API_URL || 'http://localhost:3000'}/auth/google/callback`;
          const scope = 'https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile';
          
          const url = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=${scope}&access_type=offline&prompt=consent`;
          
          return redirect(url);
        })
        .get('/google/callback', async ({ query, jwt, set, redirect }: { query: { code: string }, jwt: any, set: any, redirect: any }) => {
          const { code } = query;
          if (!code) {
            set.status = 400;
            return { error: 'Code missing' };
          }

          // Exchange code for tokens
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

          // Get user info
          const userResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${tokens.access_token}` }
          });
          const googleUser = await userResponse.json();

          if (!googleUser.email.endsWith('@gmail.com') && !googleUser.email.endsWith('@aura.io')) {
            set.status = 403;
            return { error: 'Only authorized domains are allowed' };
          }

          // Check whitelist
          const user = await prisma.user.findUnique({
            where: { email: googleUser.email }
          });

          if (!user) {
            // Check if it's the ROOT_EMAIL to auto-whitelist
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

          // Redirect back to dashboard with token
          const dashboardUrl = process.env.NODE_ENV === 'production' ? '/' : 'http://localhost:4321';
          return redirect(`${dashboardUrl}/login?token=${accessToken}`);
        })
    );
