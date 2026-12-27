// The former address. Its home page is a small joke; every other path keeps working on Parallaxis.
const parked = 'essays.indiolibanes.dev';
const target = 'https://parallaxis.indiolibanes.dev';
const policy = "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; connect-src 'self'; img-src 'self' blob: data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

export async function onRequest({ request, next, env }) {
  const url = new URL(request.url);
  if (url.hostname !== parked) return next();
  if (url.pathname.startsWith('/parked/')) return next();
  if (url.pathname !== '/') return Response.redirect(target + url.pathname + url.search, 301);
  const page = await env.ASSETS.fetch(new URL('/parked/', url));
  const headers = new Headers(page.headers);
  headers.set('content-security-policy', policy);
  headers.set('x-robots-tag', 'noindex');
  headers.set('cache-control', 'public, max-age=0, must-revalidate');
  return new Response(page.body, { status: page.status, headers });
}
