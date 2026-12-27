// Adds the parked page of the former address to dist. It runs after the editorial build and
// borrows Sophia's model and rig from the portfolio sources, so it needs the whole repository.
import { cp, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('..', import.meta.url));
const path = relative => fileURLToPath(new URL(`../${relative}`, import.meta.url));
const output = path('dist/parked');

await mkdir(output, { recursive: true });
await build({
  absWorkingDir: root, entryPoints: ['src/parked/parked.ts', 'src/parked/parked.css'], outdir: output,
  bundle: true, minify: true, format: 'esm', loader: { '.woff2': 'file' },
  // The files borrowed from the portfolio must not pick up its Astro tsconfig.
  tsconfigRaw: {}, // One copy of Three.js, also for the files that live outside essays/.
  plugins: [{
    name: 'one-three',
    setup(bundler) {
      bundler.onResolve({ filter: /^three(\/|$)/ }, args => args.pluginData === 'local' ? null
        : bundler.resolve(args.path, { kind: args.kind, resolveDir: root, pluginData: 'local' }));
    },
  }],
});
await cp(path('src/parked/index.html'), `${output}/index.html`);
await cp(path('../public/assets/characters/sophia/studio/sophia-v14.glb.gz'), `${output}/sophia.glb.gz`);
await cp(path('../public/assets/characters/sophia/studio/sophia-v14.jpg'), `${output}/sophia-v14.jpg`);
console.log('Parked page added to dist/parked');
