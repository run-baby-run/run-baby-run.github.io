import { defineMiddleware } from 'astro:middleware';
import { isSignedIn } from './lib/server/auth';

/**
 * Guards the admin. The public site is prerendered and never reaches here at
 * request time; only /admin and /api/admin are rendered on demand.
 */
export const onRequest = defineMiddleware(async (context, next) => {
  if (context.isPrerendered) return next();
  const { pathname } = context.url;
  const isAdminPage = pathname === '/admin' || pathname.startsWith('/admin/');
  const isAdminApi = pathname.startsWith('/api/admin/');
  if (!isAdminPage && !isAdminApi) return next();
  if (pathname === '/admin/login') return next();

  if (!isSignedIn(context.cookies)) {
    if (isAdminApi) return Response.json({ error: 'Signed out. Reload the page and sign in again.' }, { status: 401 });
    return context.redirect(`/admin/login?next=${encodeURIComponent(pathname + context.url.search)}`);
  }

  // A form on another site cannot set this header, so a request carrying it
  // came from our own pages: the API's protection against cross-site posts.
  if (isAdminApi && context.request.method !== 'GET' && context.request.headers.get('x-admin') !== '1') {
    return Response.json({ error: 'Missing x-admin header' }, { status: 403 });
  }

  const response = await next();
  response.headers.set('Cache-Control', 'no-store');
  response.headers.set('X-Robots-Tag', 'noindex');
  return response;
});
