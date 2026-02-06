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

  // 1.1 Token capture from URL (Server-side) - works on any route
  const tokenFromUrl = context.url.searchParams.get('token');
  if (tokenFromUrl) {
    console.log('[Middleware] Token detected in URL. Setting cookie...');
    context.cookies.set('aura_token', tokenFromUrl, { 
      path: '/', 
      maxAge: 2592000, 
      sameSite: 'lax',
      httpOnly: false
    });
    
    // Clean URL by removing token parameter
    const cleanUrl = new URL(context.url);
    cleanUrl.searchParams.delete('token');
    const cleanPath = cleanUrl.pathname + (cleanUrl.search || '');
    
    console.log(`[Middleware] Cookie set. Redirecting to clean URL: ${cleanPath}`);
    return context.redirect(cleanPath, 302);
  }

  // 2. Auth state - handled client-side
  // We set a default to avoid errors, but don't access cookies here
  context.locals.isLoggedIn = false;
  
  return next();
});
