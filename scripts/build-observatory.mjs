import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = new URL('../', import.meta.url);
const source = new URL('scenes/observatory/', root);
const [template, model, poster, viewer] = await Promise.all([
  readFile(new URL('template.html', source), 'utf8'),
  readFile(new URL('sophia.glb.gz', source)),
  readFile(new URL('public/observatory/poster.webp', root)),
  build({
    entryPoints: [fileURLToPath(new URL('observatory.mjs', source))],
    bundle: true,
    format: 'esm',
    platform: 'browser',
    target: 'es2022',
    minify: true,
    legalComments: 'eof',
    write: false,
  }),
]);

const html = template
  .replace('__POSTER__', () => 'data:image/webp;base64,' + poster.toString('base64'))
  .replace('__MODEL__', () => model.toString('base64'))
  .replace('__VIEWER__', () => viewer.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'));
await writeFile(new URL('public/observatory/sophia.html', root), html);
console.log('Generated public/observatory/sophia.html');
