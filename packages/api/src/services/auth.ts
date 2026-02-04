import { Elysia, t } from 'elysia';
import { jwt } from '@elysiajs/jwt';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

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
        .post('/google', async ({ body, jwt, set }: { body: { email: string, name: string }, jwt: any, set: any }) => {
          const { email, name } = body as { email: string; name: string };

          if (!email.endsWith('@gmail.com')) {
            set.status = 403;
            return { error: 'Only @gmail.com accounts are allowed', code: 403 };
          }

          // Check whitelist
          const user = await prisma.user.findUnique({
            where: { email }
          });

          if (!user) {
            set.status = 401;
            return { error: 'User not authorized in whitelist', code: 401 };
          }

          const accessToken = await jwt.sign({
            id: user.id,
            email: user.email,
            role: user.role
          });

          return {
            accessToken,
            user: {
              email: user.email,
              role: user.role,
              lang: user.lang_preference
            }
          };
        }, {
          body: t.Object({
            email: t.String(),
            name: t.String()
          })
        })
    );
