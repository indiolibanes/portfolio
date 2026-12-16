import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const project = fileURLToPath(new URL('../', import.meta.url));
const output = process.argv[2] ?? 'preview-dist';
if (!['dist', 'preview-dist', 'draft-dist'].includes(output)) throw new Error('Invalid build output');
const root = join(project, output);
const contentTypes = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2',
  '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
};
const rules = (await readFile(join(root, '_headers'), 'utf8')).trimEnd().split(/\n(?=\/)/)
  .map(rule => {
    const [path, ...headers] = rule.trim().split('\n').filter(line => line.trim());
    return [path, headers.map(header => header.trim())];
  });

createServer(async (request, response) => {
  try {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    const url = new URL(request.url, 'http://127.0.0.1');
    const path = decodeURIComponent(url.pathname);
    const read = async relative => {
      const file = resolve(root, '.' + relative);
      if (!file.startsWith(root + sep) || relative.split('/').some(segment => /^[_\.]/.test(segment))) return null;
      return readFile(file).catch(error => {
        if (!['ENOENT', 'EISDIR', 'ENOTDIR'].includes(error.code)) throw error;
        return null;
      });
    };

    const directoryFile = path.endsWith('/') ? path + 'index.html' : path + '/index.html';
    const directoryBody = await read(directoryFile);
    if (directoryBody && !path.endsWith('/')) {
      response.writeHead(308, { Location: url.pathname + '/' + url.search }).end();
      return;
    }
    const file = directoryBody ? directoryFile : path;
    const body = directoryBody || await read(file);
    const contentType = body ? contentTypes[extname(file)] : contentTypes['.html'];
    if (contentType) response.setHeader('Content-Type', contentType);
    for (const [pattern, headers] of rules) {
      if (pattern !== path && !(pattern.endsWith('*') && path.startsWith(pattern.slice(0, -1)))) continue;
      for (const header of headers) {
        if (header.startsWith('! ')) response.removeHeader(header.slice(2));
        else {
          const split = header.indexOf(':');
          response.setHeader(header.slice(0, split), header.slice(split + 1).trim());
        }
      }
    }
    response.writeHead(body ? 200 : 404);
    response.end(request.method === 'HEAD' ? undefined : body || await read('/404.html'));
  } catch (error) {
    if (!response.headersSent) response.writeHead(error instanceof URIError ? 400 : 500);
    response.end();
  }
}).listen(Number(process.argv[3] ?? 4175), '127.0.0.1', function () {
  console.log(`Essays ${output} at http://127.0.0.1:${this.address().port}/`);
});
