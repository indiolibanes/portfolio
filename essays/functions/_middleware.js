// The former address. Its home page is a small joke; every other path keeps working on Parallaxis.
const parked = 'essays.indiolibanes.dev';
const target = 'https://parallaxis.indiolibanes.dev';

const page = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="color-scheme" content="light dark">
<title>Endereço guardado · Parallaxis</title>
<style>
body { margin: 0; min-height: 100vh; display: grid; place-content: center; justify-items: center; gap: 16px; padding: 24px; box-sizing: border-box; text-align: center; font: 1.1rem/1.6 Georgia, serif; background: #fbf6eb; color: #2a1c2b; }
h1 { margin: 0; max-width: 24ch; font-size: clamp(1.6rem, 5vw, 2.4rem); line-height: 1.25; }
p { margin: 0; max-width: 44ch; }
a { color: #94213f; }
@media (prefers-color-scheme: dark) { body { background: #18121c; color: #f3ead9; } a { color: #e3b566; } }
</style>
</head>
<body>
<h1>Cadastrei este endereço para, quem sabe, um dia vender por uma fortuna :))</h1>
<p lang="en">I registered this address so that, who knows, I might sell it for a fortune someday :))</p>
<p>Os ensaios se mudaram: <a href="${target}/">ler o Parallaxis →</a></p>
</body>
</html>
`;

export function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (url.hostname !== parked) return next();
  if (url.pathname !== '/') return Response.redirect(target + url.pathname + url.search, 301);
  return new Response(page, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'strict-origin-when-cross-origin',
      'cache-control': 'public, max-age=0, must-revalidate',
    },
  });
}
