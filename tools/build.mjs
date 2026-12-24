#!/usr/bin/env node
// Baut das Spiel aus src/ zusammen.
//   node tools/build.mjs                 -> index.html, game.js, version.json (für GitHub Pages)
//   node tools/build.mjs --single <datei> -> eine einzige HTML-Datei mit allem darin
//   --hook <datei>                        -> setzt Testcode an die Stelle der Marke /*TESTHOOK*/
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = file => readFileSync(join(root, file), 'utf8');
const args = process.argv.slice(2);
const option = name => (args.includes(name) ? args[args.indexOf(name) + 1] : null);

const manifest = JSON.parse(read('src/manifest.json'));
const styles = manifest.css.map(file => read('src/' + file)).join('');
// Alle Skripte teilen sich einen Geltungsbereich; die Reihenfolge in manifest.json ist die Ladereihenfolge.
let game = "(() => {\n'use strict';\n" + manifest.js.map(file => read('src/' + file)).join('') + '})();\n';
const hook = option('--hook');
if (hook) game = game.replace('/*TESTHOOK*/', () => readFileSync(hook, 'utf8'));

const page = read('src/index.html').replace('<!--STYLES-->', () => `<style>\n${styles}</style>`);
const single = option('--single');
if (single) {
  const inline = file => `data:image/png;base64,${readFileSync(join(root, file)).toString('base64')}`;
  const html = page
    .replace('href="favicon.png"', () => `href="${inline('favicon.png')}"`)
    .replace('href="apple-touch-icon.png"', () => `href="${inline('apple-touch-icon.png')}"`)
    .replace('<link rel="manifest" href="manifest.webmanifest">\n', '')
    .replace('<!--GAME-->', () => `<script>\n${game}</script>`);
  writeFileSync(single, html);
  console.log('single', single, html.length);
} else {
  // Fassung für GitHub Pages: Bibliothek und Schriften kommen aus dem Repo, ein Service Worker hält alles vor
  const CDN = 'https://cdn.jsdelivr.net/npm/three@0.147.0/';
  const local = page
    .replace(CDN + 'build/three.min.js', 'vendor/three.min.js')
    .replace(CDN + 'examples/js/controls/OrbitControls.js', 'vendor/OrbitControls.js')
    .replace(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\n/, '')
    .replace(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>\n/, () => `<style>\n${read('src/fonts.css')}</style>\n`);
  if (local.includes('cdn.jsdelivr.net') || local.includes('fonts.googleapis.com'))
    throw new Error('fremde Adressen sind noch in der Seite');
  const version = createHash('sha1')
    .update(game + local + read('src/sw.js'))
    .digest('hex')
    .slice(0, 8);
  const marker = /\/\*VERSION\*\/\s*'dev'/;
  if (!marker.test(game)) throw new Error('Versionsmarke /*VERSION*/ fehlt in den Quellen');
  const stamped = game.replace(marker, () => `'${version}'`);
  const note = 'Erzeugt von tools/build.mjs aus src/ – nicht von Hand ändern.';
  writeFileSync(join(root, 'game.js'), `/* ${note} */\n` + stamped);
  writeFileSync(
    join(root, 'index.html'),
    local
      .replace('<!DOCTYPE html>\n', `<!DOCTYPE html>\n<!-- ${note} -->\n`)
      .replace('<!--GAME-->', () => `<script src="game.js?v=${version}"></script>`)
  );
  const files = [
    './',
    'index.html',
    `game.js?v=${version}`,
    'vendor/three.min.js',
    'vendor/OrbitControls.js',
    'fonts/figtree-latin-wght-normal.woff2',
    'fonts/bricolage-grotesque-latin-opsz-normal.woff2',
    'manifest.webmanifest',
    'favicon.png',
    'apple-touch-icon.png',
    'icon-192.png'
  ];
  writeFileSync(
    join(root, 'sw.js'),
    `// ${note}\n` + read('src/sw.js').replace('/*BUILD*/', version).replace('/*FILES*/ []', JSON.stringify(files))
  );
  writeFileSync(join(root, 'version.json'), JSON.stringify({ build: version }) + '\n');
  console.log('version', version);
}
