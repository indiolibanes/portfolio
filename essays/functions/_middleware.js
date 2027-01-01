// The former hostname is now a permanent alias; preserve both path and query.
const parked = 'essays.indiolibanes.dev';
const target = 'https://parallaxis.indiolibanes.dev';

export async function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (url.hostname !== parked) return next();
  return Response.redirect(target + url.pathname + url.search, 301);
}
