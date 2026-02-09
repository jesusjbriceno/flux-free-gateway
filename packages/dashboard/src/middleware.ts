import { defineMiddleware } from 'astro:middleware';
import { defaultLang, languages } from './i18n/ui';

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;

  // 1. Handle /es/ redirect to root (preserve query params)
  if (pathname.startsWith('/es')) {
    const search = context.url.search;
    const newPath = (pathname.replace('/es', '') || '/') + search;
    console.log(`[Middleware] Redirecting /es to root: ${newPath}`);
    return context.redirect(newPath, 301);
  }

  // 2. Auth state - handled client-side
  // We set a default to avoid errors, but don't access cookies here
  context.locals.isLoggedIn = false;
  
  return next();
});
