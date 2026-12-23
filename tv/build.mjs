// Bundles the TV app into dist/. A packaged webOS app runs from file://, where ES modules
// do not load, and older TVs have old browser engines, so the code is bundled and lowered.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { build, transform } from 'esbuild';

const target = 'chrome79'; // webOS TV 6 (2021)
const here = (path) => new URL(path, import.meta.url);

await rm(here('dist'), { recursive: true, force: true });
await mkdir(here('dist'));

await build({
  entryPoints: [here('src/main.js').pathname],
  outfile: here('dist/main.js').pathname,
  nodePaths: [here('node_modules').pathname],
  bundle: true, minify: true, format: 'iife', target,
});
const peer = await transform(await readFile(here('../vendor/peerjs.min.js'), 'utf8'), { minify: true, target });
await writeFile(here('dist/peerjs.js'), peer.code);
await cp(here('../vendor/peerjs.LICENSE'), here('dist/peerjs.LICENSE'));

const { version } = JSON.parse(await readFile(here('package.json'), 'utf8'));
const info = JSON.parse(await readFile(here('appinfo.json'), 'utf8'));
await writeFile(here('dist/appinfo.json'), JSON.stringify({ ...info, version }, null, 2));
for (const file of ['index.html', 'tv.css']) await cp(here(`src/${file}`), here(`dist/${file}`));
await cp(here('assets'), here('dist'), { recursive: true });
