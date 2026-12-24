// Spielt alle Spielarten und alle Etappen der Reise ohne Browser durch.
// Die Szene läuft gegen Attrappen für DOM und WebGL; geprüft wird, dass nichts abbricht und die Zahlen plausibel bleiben.
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const out = join(mkdtempSync(join(tmpdir(), 'diorama-')), 'game.html');
execFileSync('node', [
  join(root, 'tools/build.mjs'),
  '--single',
  out,
  '--hook',
  join(root, process.argv.includes('--quick') ? 'tests/hooks/load.js' : process.env.INSULARIUM_HOOK || 'tests/hooks/simulate.js')
]);
const html = (await import('node:fs')).readFileSync(out, 'utf8');
const game = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'));

const THREE0 = require('three');
const over = {};
const T = new Proxy(THREE0, { get: (t, k) => (k in over ? over[k] : t[k]), set: (t, k, v) => ((over[k] = v), true) });
T.WebGLRenderer = class {
  constructor() {
    this.capabilities = { getMaxAnisotropy: () => 1 };
    this.shadowMap = {};
    this.info = { render: { calls: 0, triangles: 0 } };
  }
  getPixelRatio() {
    return 1;
  }
  setPixelRatio() {}
  setSize() {}
  render() {}
};
T.OrbitControls = class {
  constructor() {
    this.target = new THREE0.Vector3();
  }
  update() {}
};
const element = () =>
  new Proxy(function () {}, {
    get: (t, k) =>
      k === 'children'
        ? []
        : k === 'closest'
          ? () => element()
          : k === 'querySelectorAll'
            ? () => []
            : k === 'style'
              ? { setProperty() {}, getPropertyValue: () => '' }
              : k === 'classList'
                ? { toggle() {}, add() {}, remove() {}, contains: () => false }
                : k === 'dataset'
                  ? {}
                  : k === 'clientWidth'
                    ? 1200
                    : k === 'clientHeight'
                      ? 800
                      : k === 'hidden'
                        ? false
                        : k === 'getBoundingClientRect'
                          ? () => ({ left: 0, top: 0, width: 1200, height: 800 })
                          : () => undefined,
    set: () => true
  });
const context = new Proxy(
  {},
  {
    get: (t, k) =>
      k === 'createImageData'
        ? (n, m) => ({ data: new Uint8ClampedArray(n * m * 4) })
        : k === 'createRadialGradient'
          ? () => ({ addColorStop() {} })
          : () => undefined,
    set: () => true
  }
);
Object.assign(globalThis, {
  innerWidth: 1470,
  innerHeight: 779,
  devicePixelRatio: 1,
  THREE: T,
  document: {
    hasFocus: () => true,
    addEventListener() {},
    hidden: false,
    body: element(),
    getElementById: () => element(),
    querySelector: () => element(),
    querySelectorAll: () => [],
    createElement: tag => (tag === 'canvas' ? { width: 0, height: 0, getContext: () => context } : element())
  },
  matchMedia: () => ({ matches: false }),
  addEventListener() {},
  localStorage: { getItem: () => null, setItem() {} }
});
globalThis.window = globalThis;
let pending = null;
globalThis.requestAnimationFrame = cb => {
  pending = cb;
};

new Function(game)();
for (let i = 0; i < 6; i++) {
  const cb = pending;
  pending = null;
  if (cb) cb();
}
setTimeout(() => {
  console.log('frames ok');
  process.exit(0);
}, 1200);
