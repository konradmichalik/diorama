/* Erzeugt von tools/build.mjs aus src/ – nicht von Hand ändern. */
(() => {
'use strict';
/* ---------- Renderer, Szene, Kamera und Steuerung: das Fundament, auf dem alles andere aufbaut ---------- */
const $ = id => document.getElementById(id);
const canvas = $('stage');
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
let renderer;
try {
  if (!window.THREE) throw new Error('three');
  THREE.ColorManagement.legacyMode = false;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  $('fail').hidden = false;
  return;
}
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const maxAniso = renderer.capabilities.getMaxAnisotropy();

const scene = new THREE.Scene();
scene.background = new THREE.Color('#CFE6EE');
scene.fog = new THREE.Fog('#CFE6EE', 26, 70);
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 200);
camera.position.set(9, 8, 11);
const controls = new THREE.OrbitControls(camera, canvas);
controls.target.set(0, -0.3, 0);
controls.enablePan = false;
controls.enableDamping = true;
controls.minDistance = 3.2;
controls.maxDistance = 28;
controls.minPolarAngle = 0.45;
controls.maxPolarAngle = 1.4;
controls.autoRotate = false;
controls.autoRotateSpeed = 0.5;
/* ---------- Hilfen ---------- */
const R = 1,
  A = 0.866,
  TAU = Math.PI * 2;
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function m4(x, y, z, sx, sy, sz, ry, rx, rz) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ'));
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz));
}
function add(geo, material, x, y, z, parent, cast) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = cast !== false;
  m.receiveShadow = true;
  (parent || scene).add(m);
  return m;
}
function hashNoise(x, y, z, seed) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 13.1) * 43758.5453;
  return s - Math.floor(s) - 0.5;
}
function jitter(geo, amt, seed, keepAboveY) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    if (keepAboveY !== undefined && y > keepAboveY) continue;
    p.setXYZ(i, x + hashNoise(x, y, z, seed) * amt, y + hashNoise(y, z, x, seed + 1) * amt, z + hashNoise(z, x, y, seed + 2) * amt);
  }
  geo.computeVertexNormals();
  return geo;
}
const inHex = (x, z, m) => Math.abs(x) <= A * m && Math.abs(z) <= m - 0.577 * Math.abs(x);
function randHex(rand, m) {
  for (let i = 0; i < 40; i++) {
    const x = (rand() * 2 - 1) * m,
      z = (rand() * 2 - 1) * m;
    if (inHex(x, z, m)) return [x, z];
  }
  return [0, 0];
}
const col = hex => new THREE.Color(hex);
function shade(hex, rand, spread) {
  return col(hex).multiplyScalar(1 + (rand() - 0.5) * (spread || 0.25));
}
const WHITEC = col('#ffffff');
/* ---------- Ereignisse: Spielteile melden, was geschehen ist, andere hören zu ---------- */
// 'newGame' vor dem Aufbau einer Insel, 'placed' nach jedem gelegten Feld mit dem Stand davor,
// 'finished' am Ende einer Insel, bevor der Fortschritt gespeichert wird
const listeners = {};
const on = (name, fn) => (listeners[name] = listeners[name] || []).push(fn);
const emit = (name, detail) => {
  for (const fn of listeners[name] || []) fn(detail);
};
/* ---------- Oberflächen: kleine gezeichnete Texturen geben jeder Fläche Struktur ---------- */
function canvasTex(n, draw, rx, ry) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = n;
  draw(cv.getContext('2d'), n, rng(n * 7 + rx * 13 + ry));
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = maxAniso;
  t.encoding = THREE.sRGBEncoding;
  return t;
}
const TX = {
  speckle: canvasTex(
    256,
    (c, n, r) => {
      c.fillStyle = '#fff';
      c.fillRect(0, 0, n, n);
      c.lineCap = 'round';
      for (let i = 0; i < 3200; i++) {
        const x = r() * n,
          y = r() * n,
          a = r() * TAU,
          l = 2 + r() * 6;
        c.strokeStyle = r() < 0.7 ? `rgba(0,0,0,${0.04 + r() * 0.14})` : `rgba(255,255,255,${0.3 + r() * 0.3})`;
        c.lineWidth = 0.8 + r() * 1.6;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
        c.stroke();
      }
    },
    3,
    3
  ),
  strata: canvasTex(
    256,
    (c, n, r) => {
      c.fillStyle = '#fff';
      c.fillRect(0, 0, n, n);
      for (let y = 0; y < n;) {
        const h = 5 + r() * 16;
        c.fillStyle = `rgba(0,0,0,${r() * 0.26})`;
        c.fillRect(0, y, n, h);
        y += h;
      }
      for (let i = 0; i < 90; i++) {
        c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.3)' : 'rgba(0,0,0,.2)';
        c.beginPath();
        c.ellipse(r() * n, r() * n, 2 + r() * 5, 1.5 + r() * 3, 0, 0, TAU);
        c.fill();
      }
    },
    3,
    1
  ),
  roof: canvasTex(
    128,
    (c, n, r) => {
      c.fillStyle = '#fff';
      c.fillRect(0, 0, n, n);
      for (let row = 0; row < 8; row++)
        for (let k = -1; k < 8; k++) {
          const x = k * 16 + (row % 2) * 8,
            y = row * 16;
          c.fillStyle = `rgba(0,0,0,${r() * 0.16})`;
          c.fillRect(x, y, 16, 16);
          c.fillStyle = 'rgba(0,0,0,.36)';
          c.fillRect(x, y + 13, 16, 3);
          c.fillRect(x, y, 1.5, 16);
          c.fillStyle = 'rgba(255,255,255,.25)';
          c.fillRect(x + 2, y + 1, 12, 2);
        }
    },
    1,
    5
  ),
  wood: canvasTex(
    128,
    (c, n, r) => {
      c.fillStyle = '#fff';
      c.fillRect(0, 0, n, n);
      for (let i = 0; i < 46; i++) {
        c.strokeStyle = `rgba(0,0,0,${0.06 + r() * 0.2})`;
        c.lineWidth = 0.6 + r() * 1.6;
        const y = r() * n;
        c.beginPath();
        c.moveTo(0, y);
        c.bezierCurveTo(n * 0.3, y + r() * 6 - 3, n * 0.6, y + r() * 6 - 3, n, y);
        c.stroke();
      }
    },
    1,
    1
  ),
  brick: canvasTex(
    128,
    (c, n, r) => {
      c.fillStyle = '#fff';
      c.fillRect(0, 0, n, n);
      for (let row = 0; row < 8; row++)
        for (let k = -1; k < 5; k++) {
          const x = k * 32 + (row % 2) * 16,
            y = row * 16;
          c.fillStyle = `rgba(0,0,0,${0.02 + r() * 0.2})`;
          c.fillRect(x + 1.5, y + 1.5, 29, 13);
          c.strokeStyle = 'rgba(0,0,0,.4)';
          c.lineWidth = 1.5;
          c.strokeRect(x, y, 32, 16);
        }
    },
    2,
    2
  )
};
function rep(t, rx, ry) {
  const c = t.clone();
  c.repeat.set(rx, ry);
  c.needsUpdate = true;
  return c;
}
const mat = (color, o) =>
  new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.9, metalness: 0, flatShading: true }, o || {}));
const tmat = (color, tex, bump, o) =>
  mat(color, Object.assign({ map: tex, bumpMap: tex, bumpScale: bump === undefined ? 0.012 : bump, flatShading: false }, o || {}));

const M = {
  grass: tmat('#6BA849', TX.speckle),
  meadow: tmat('#7AB854', TX.speckle),
  village: tmat('#82B85B', TX.speckle),
  field: tmat('#B9903F', TX.speckle),
  stone: tmat('#9AA29A', TX.speckle),
  soil: tmat('#8D6643', TX.strata, 0.02),
  cap: tmat('#ffffff', TX.speckle),
  under: tmat('#ffffff', rep(TX.speckle, 2, 2), 0.03, { flatShading: true }),
  rockUnder: tmat('#77706B', rep(TX.speckle, 2, 2), 0.03, { flatShading: true }),
  rockFacet: tmat('#ffffff', rep(TX.speckle, 2, 2), 0.02, { flatShading: true }),
  peak: tmat('#ffffff', rep(TX.speckle, 5, 3), 0.03, { flatShading: true, vertexColors: true }),
  waterBody: mat('#2C7BA8', { flatShading: false }),
  bark: tmat('#ffffff', rep(TX.wood, 1, 2), 0.02),
  needle: tmat('#ffffff', rep(TX.speckle, 4, 2), 0.02),
  blob: tmat('#ffffff', rep(TX.speckle, 3, 2), 0.012),
  plain: mat('#ffffff', { flatShading: false }),
  wall: tmat('#F2E7D3', rep(TX.speckle, 1, 1), 0.008),
  wall2: tmat('#EBD8BA', rep(TX.speckle, 1, 1), 0.008),
  timber: tmat('#5A4030', TX.wood, 0.01),
  wood: tmat('#7A5638', TX.wood, 0.012),
  woodLight: tmat('#A98558', TX.wood, 0.012),
  roofA: tmat('#B9503B', TX.roof, 0.03),
  roofB: tmat('#CF7A40', TX.roof, 0.03),
  roofC: tmat('#93493E', TX.roof, 0.03),
  slate: tmat('#5F6672', TX.roof, 0.03),
  brick: tmat('#A6624C', TX.brick, 0.015),
  plinth: tmat('#9B978F', rep(TX.brick, 3, 1), 0.02),
  hay: tmat('#DDB851', rep(TX.wood, 1, 3), 0.02),
  path: tmat('#D9C7A2', rep(TX.speckle, 2, 2), 0.01),
  sail: mat('#FFF8EC', { side: THREE.DoubleSide, flatShading: false }),
  cloud: mat('#FFFFFF', { roughness: 1, flatShading: false }),
  lily: mat('#5FA85A', { flatShading: false })
};
const winMat = new THREE.MeshStandardMaterial({
  color: '#33414E',
  emissive: '#FFC05A',
  emissiveIntensity: 0,
  roughness: 0.25,
  metalness: 0.1
});

/* Fließendes Wasser: helle Schlieren wandern über Fluss und Wasserfall. Das Muster hängt am Ort in der Welt, also läuft es über Kachelgrenzen hinweg in eine Richtung; an senkrechten Flächen fällt es nach unten. */
const flowU = { value: 0 };
function addFlow(material) {
  material.onBeforeCompile = sh => {
    sh.uniforms.uFlowT = flowU;
    sh.vertexShader =
      'varying vec3 vFlowP;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n#ifdef USE_INSTANCING\n  vFlowP = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;\n#else\n  vFlowP = (modelMatrix * vec4(position, 1.0)).xyz;\n#endif'
      );
    sh.fragmentShader =
      'uniform float uFlowT;\nvarying vec3 vFlowP;\n' +
      sh.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n  float flA = sin(vFlowP.x * 9.0 + vFlowP.z * 6.0 - vFlowP.y * 16.0 - uFlowT * 2.4);\n  float flB = sin(vFlowP.x * 4.0 - vFlowP.z * 11.0 - vFlowP.y * 9.0 - uFlowT * 1.5);\n  diffuseColor.rgb += vec3(0.2, 0.2, 0.18) * smoothstep(0.45, 1.0, flA * flB);'
      );
  };
  material.customProgramCacheKey = () => 'flow';
}
M.stream = mat('#58B4DE', { flatShading: false });
M.fall = mat('#DDF2FA', { side: THREE.DoubleSide, flatShading: false });
addFlow(M.stream);
addFlow(M.fall);
/* ---------- Wasser ---------- */
function waterNormals() {
  const n = 256,
    cv = document.createElement('canvas');
  cv.width = cv.height = n;
  const c = cv.getContext('2d'),
    img = c.createImageData(n, n),
    T = TAU / n;
  const H = (x, y) =>
    Math.sin(x * T * 3 + y * T * 2) * 0.5 +
    Math.sin(x * T * 5 - y * T * 4 + 1.3) * 0.3 +
    Math.sin(x * T * 9 + y * T * 7 + 2.1) * 0.15 +
    Math.sin(-x * T * 13 + y * T * 11) * 0.08;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * 1.6,
        dy = (H(x, y + 1) - H(x, y - 1)) * 1.6,
        l = Math.hypot(dx, dy, 1),
        i = (y * n + x) * 4;
      img.data[i] = ((-dx / l) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((-dy / l) * 0.5 + 0.5) * 255;
      img.data[i + 2] = ((1 / l) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  c.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1.6, 1.6);
  t.anisotropy = maxAniso;
  return t;
}
const waterTex = waterNormals();
const waterMat = new THREE.MeshStandardMaterial({
  color: '#3FA0CE',
  roughness: 0.08,
  metalness: 0.05,
  normalMap: waterTex,
  normalScale: new THREE.Vector2(0.5, 0.5)
});
/* ---------- Instanzlisten: viele Kleinteile, wenige Zeichenaufrufe ---------- */
let W = null,
  L = null,
  BOX = null,
  CUR = null;
class Pool {
  constructor(geo, material, cap, cast) {
    this.cap = cap;
    this.im = new THREE.InstancedMesh(geo, material, cap);
    this.im.setColorAt(0, WHITEC);
    this.im.count = 0;
    this.im.castShadow = cast !== false;
    this.im.receiveShadow = true;
    this.im.frustumCulled = false;
    this.lo = Infinity;
    this.hi = 0;
    this.cDirty = false;
  }
  push(it) {
    const i = this.im.count;
    if (i >= this.cap) return;
    this.im.setMatrixAt(i, it.m);
    this.im.setColorAt(i, it.c || WHITEC);
    this.im.count = i + 1;
    this.touch(i, i + 1);
    this.cDirty = true;
  }
  touch(a, b) {
    if (a < this.lo) this.lo = a;
    if (b > this.hi) this.hi = b;
  }
}
function part(key, P, x, y, z, sx, sy, sz, ry, rx, rz, color) {
  BOX[key].push({ m: P.clone().multiply(m4(x, y, z, sx, sy, sz, ry, rx, rz)), c: color || WHITEC });
}
/* ---------- Bewegte Kleinteile: Tiere und Leute aus Instanzen, die sich als Gruppe ein Stück verschieben ---------- */
// Jeder Eintrag merkt sich, welche Instanzen zu ihm gehören und wo sie in Ruhe stehen; die Bildschleife verschiebt sie gemeinsam.
let movers = [];
const MOVES = {
  // Schafe: gemächlich hin und her, ab und zu ein kleiner Hüpfer
  // bei Regen und Schnee rücken sie zusammen und bleiben stehen
  graze: (m, t) => {
    const k = 1 - 0.85 * Math.max(wx.rain, wx.snow);
    return [
      Math.sin(t * 0.22 + m.ph) * 0.07 * k,
      Math.max(0, Math.sin(t * 1.7 + m.ph * 3)) ** 8 * 0.012 * k,
      Math.cos(t * 0.17 + m.ph * 1.7) * 0.06 * k
    ];
  },
  // Enten: ziehen Schleifen und wippen auf dem Wasser
  swim: (m, t) => [Math.sin(t * 0.3 + m.ph) * 0.12, Math.sin(t * 2.1 + m.ph) * 0.003, Math.sin(t * 0.23 + m.ph * 2) * 0.1],
  // Schmetterlinge: flattern in Bögen über der Wiese
  flutter: (m, t) => [
    Math.sin(t * 0.9 + m.ph) * 0.2,
    0.03 + Math.abs(Math.sin(t * 6 + m.ph)) * 0.035,
    Math.cos(t * 0.7 + m.ph * 1.3) * 0.18
  ],
  // Vögel: kreisen über den Wipfeln
  circle: (m, t) => [Math.cos(t * 0.5 + m.ph) * 0.34, Math.sin(t * 1.3 + m.ph) * 0.03, Math.sin(t * 0.5 + m.ph) * 0.34],
  // Leute: gehen eine kurze Strecke auf und ab
  walk: (m, t) => {
    const s = Math.sin(t * 0.4 + m.ph) * m.amp;
    return [m.dx * s, Math.abs(Math.sin(t * 5 + m.ph)) * 0.004, m.dz * s];
  }
};
// alles, was `build` in die Instanzlisten legt, bewegt sich später gemeinsam nach dem Muster `spec.kind`
function moving(spec, build) {
  if (!W.main || RM || !CUR.movers) return build(); // Vorschaubilder und „Bewegung reduzieren“ bleiben ruhig
  const starts = W.pools.map(p => p.im.count);
  build();
  const ranges = [];
  W.pools.forEach((p, i) => {
    if (p.im.count > starts[i]) ranges.push({ p, s: starts[i], n: p.im.count - starts[i] });
  });
  CUR.movers.push(Object.assign({ ranges, ph: Math.random() * TAU }, spec));
}
function stepMovers(t, list) {
  list = list || movers;
  if (!list.length || RM || (TIERS[quality.level] || {}).extras === false) return; // auf der kleinsten Grafikstufe bleibt alles stehen
  for (const m of list) {
    if (m.owner && anims.includes(m.owner)) continue; // solange die Kachel noch fällt
    if (m.kind === 'swim' && isWinter()) continue; // Enten und Schwäne bleiben auf dem Eis stehen
    if (m.rainOnly) {
      // der Schirm wartet unter der Insel, bis es regnet; solange er dort liegt, wird nichts neu geschrieben
      const show = wx.rain > 0.3;
      if (!show && !m.up) continue;
      m.up = show;
    }
    let [ox, oy, oz] = MOVES[m.kind](m, t);
    if (m.rainOnly && m.up) oy += 30;
    if (m.glowI !== undefined && nightK > 0.2 && m.glowI < glow.n) {
      // nachts trägt der Spaziergänger eine Laterne: ihr Schein wandert mit
      const at = glow.p.geometry.attributes.position;
      if (!m.glow0) m.glow0 = [at.getX(m.glowI), at.getY(m.glowI), at.getZ(m.glowI)];
      at.setXYZ(m.glowI, m.glow0[0] + ox, m.glow0[1] + oy, m.glow0[2] + oz);
      at.needsUpdate = true;
    }
    for (const rg of m.ranges) {
      if (rg.s + rg.n > rg.p.im.count) continue; // der Zug wurde zurückgenommen
      const arr = rg.p.im.instanceMatrix.array;
      for (let i = 0; i < rg.n; i++) {
        const k = (rg.s + i) * 16;
        arr[k + 12] = rg.base[i * 16 + 12] + ox;
        arr[k + 13] = rg.base[i * 16 + 13] + oy;
        arr[k + 14] = rg.base[i * 16 + 14] + oz;
      }
      rg.p.touch(rg.s, rg.s + rg.n);
    }
  }
}
/* ---------- Bausteine der Landschaft: Bäume, Büsche, Felsen, Zäune, Wege ---------- */
function pine(x, y, z, s, rand) {
  L.ao.push({ m: m4(x, y + 0.006, z, 0.2 * s, 1, 0.2 * s) });
  const hue = 0.33 + (rand() - 0.5) * 0.07,
    base = 0.1 + rand() * 0.04,
    rot = rand() * TAU,
    tx = (rand() - 0.5) * 0.08,
    tz = (rand() - 0.5) * 0.08;
  L.trunk.push({ m: m4(x, y + 0.13 * s, z, s, s * 1.3, s, rot, tx, tz), c: shade('#6B4A35', rand, 0.25) });
  let by = y + 0.15 * s;
  for (let k = 0; k < 6; k++) {
    const r = 0.235 * s * Math.pow(0.8, k),
      h = r * 1.08,
      cy = by + h / 2;
    L.cone.push({
      m: m4(x + tz * cy * 0.6, cy, z - tx * cy * 0.6, r, h, r, rot + k * 0.7, tx, tz),
      c: new THREE.Color().setHSL(hue, 0.5, base + k * 0.016)
    });
    by += h * 0.46;
  }
}
function leafTree(x, z, s, rand) {
  L.ao.push({ m: m4(x, 0.006, z, 0.17 * s, 1, 0.17 * s) });
  L.trunk.push({
    m: m4(x, 0.11 * s, z, s * 1.1, s * 1.15, s * 1.1, rand() * TAU, (rand() - 0.5) * 0.15, (rand() - 0.5) * 0.15),
    c: shade('#6F4E37', rand, 0.2)
  });
  const hue = 0.27 + rand() * 0.08,
    n = 5 + Math.floor(rand() * 3);
  for (let i = 0; i < n; i++) {
    const a = rand() * TAU,
      d = (i ? 0.07 + rand() * 0.06 : 0) * s,
      r = (0.085 + rand() * 0.05) * s;
    L.blob.push({
      m: m4(
        x + Math.cos(a) * d,
        (0.27 + rand() * 0.1 + (i ? 0 : 0.05)) * s,
        z + Math.sin(a) * d,
        r,
        r * (0.85 + rand() * 0.2),
        r,
        rand() * TAU
      ),
      c: new THREE.Color().setHSL(hue, 0.5, 0.2 + rand() * 0.1)
    });
  }
}
function bush(x, y, z, s, rand, hue) {
  for (let i = 0; i < 3; i++) {
    const r = (0.04 + rand() * 0.03) * s;
    L.blob.push({
      m: m4(x + (rand() - 0.5) * 0.07 * s, y + r * 0.7, z + (rand() - 0.5) * 0.07 * s, r, r * 0.85, r, rand() * TAU),
      c: new THREE.Color().setHSL(hue || 0.3, 0.5, 0.18 + rand() * 0.08)
    });
  }
}
function rockAt(x, y, z, s, rand, tone) {
  const g = (tone || 0.56) + (rand() - 0.5) * 0.14;
  L.rock.push({
    m: m4(
      x,
      y + 0.035 * s,
      z,
      s * (0.8 + rand() * 0.6),
      s * (0.55 + rand() * 0.5),
      s * (0.8 + rand() * 0.6),
      rand() * 3,
      rand() * 3,
      rand() * 3
    ),
    c: new THREE.Color(g, g * 1.02, g * 0.98)
  });
}
function tufts(cx, cz, rand, n, hex, clear) {
  n = Math.round(n * DENS);
  for (let i = 0; i < n; i++) {
    const [x, z] = randHex(rand, 0.93);
    if (clear && clear.some(c => Math.hypot(x - c[0], z - c[1]) < c[2])) continue;
    const s = 0.6 + rand() * 0.9;
    for (let k = 0; k < 3; k++)
      L.tuft.push({
        m: m4(
          cx + x + (rand() - 0.5) * 0.02,
          0.03 * s,
          cz + z + (rand() - 0.5) * 0.02,
          s,
          s * (0.7 + rand() * 0.6),
          s,
          rand() * TAU,
          (rand() - 0.5) * 0.5,
          (rand() - 0.5) * 0.5
        ),
        c: shade(hex, rand, 0.35)
      });
  }
}
function flowers(cx, cz, rand, n, colors, y, m) {
  for (let i = 0; i < n; i++) {
    const [x, z] = randHex(rand, m || 0.9);
    L.flower.push({ m: m4(cx + x, y === undefined ? 0.04 : y, cz + z, 1, 1, 1), c: col(colors[Math.floor(rand() * colors.length)]) });
  }
}
function fence(P, x1, z1, x2, z2) {
  const len = Math.hypot(x2 - x1, z2 - z1),
    n = Math.max(2, Math.round(len / 0.14)),
    ang = Math.atan2(x2 - x1, z2 - z1);
  for (let i = 0; i <= n; i++) part('woodLight', P, x1 + ((x2 - x1) * i) / n, 0.055, z1 + ((z2 - z1) * i) / n, 0.02, 0.11, 0.02, ang);
  for (const y of [0.04, 0.085]) part('woodLight', P, (x1 + x2) / 2, y, (z1 + z2) / 2, 0.01, 0.014, len, ang);
}
function stonesPath(P, pts, rand) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i],
      [bx, bz] = pts[i + 1],
      n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.06);
    for (let k = 0; k <= n; k++)
      for (const o of [-0.025, 0.025]) {
        const t = k / n,
          x = ax + (bx - ax) * t + o + (rand() - 0.5) * 0.02,
          z = az + (bz - az) * t + (rand() - 0.5) * 0.03,
          s = 0.6 + rand() * 0.6,
          v = new THREE.Vector3(x, 0.004, z).applyMatrix4(P);
        L.stone.push({ m: m4(v.x, v.y, v.z, s, 1, s * (0.8 + rand() * 0.4), rand() * 3), c: shade('#CDBE9F', rand, 0.25) });
      }
  }
}
/* ---------- Gebäude ---------- */
const SHUTTER = ['#3F7A5A', '#3C6C92', '#9A4A3C', '#C89A3A'];
function gableGeo(w, h, d) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(0, h);
  s.lineTo(w / 2, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d / 2);
  return g;
}
function windowAt(P, x, y, z, ry, shutter, rand, wide) {
  const W = P.clone().multiply(m4(x, y, z, 1, 1, 1, ry)),
    w = wide || 0.05;
  part('plain', W, 0, 0, 0.002, w + 0.02, 0.078, 0.008, 0, 0, 0, col('#F7F2E8'));
  part('win', W, 0, 0, 0.005, w, 0.058, 0.008);
  part('plain', W, 0, 0, 0.0095, 0.005, 0.058, 0.003, 0, 0, 0, col('#F7F2E8'));
  part('plain', W, 0, 0.004, 0.0095, w, 0.005, 0.003, 0, 0, 0, col('#F7F2E8'));
  for (const s of [-1, 1]) part('plain', W, s * (w / 2 + 0.022), 0, 0.004, 0.02, 0.074, 0.006, 0, 0, 0, shutter);
  part('wood', W, 0, -0.043, 0.012, w + 0.03, 0.008, 0.024);
  part('wood', W, 0, -0.058, 0.02, w + 0.01, 0.02, 0.022);
  part('plain', W, 0, -0.044, 0.02, w, 0.014, 0.018, 0, 0, 0, col('#4E9A4E'));
  const fc = ['#F25C7A', '#FFD84D', '#FFFFFF', '#F59AC0'];
  for (let i = 0; i < 3; i++)
    part('plain', W, (i - 1) * w * 0.32, -0.034, 0.022, 0.011, 0.011, 0.011, rand() * 2, 0, 0, col(fc[Math.floor(rand() * 4)]));
}
function roofSlabs(P, w, d, top, rh, key) {
  const len = Math.hypot(w / 2, rh) + 0.06,
    ang = Math.atan2(rh, w / 2);
  for (const s of [-1, 1]) {
    const dx = (s * (w / 2)) / (len - 0.06),
      dy = -rh / (len - 0.06);
    part(
      key,
      P,
      (s * w) / 4 + dx * 0.03 + s * Math.sin(ang) * 0.009,
      top + rh / 2 + dy * 0.03 + Math.cos(ang) * 0.009,
      0,
      len,
      0.018,
      d + 0.08,
      0,
      0,
      -s * ang
    );
  }
  part('timber', P, 0, top + rh + 0.012, 0, 0.026, 0.02, d + 0.09);
}
function house(g, P0, x, z, rot, w, d, h, roofKey, rand, chimney) {
  const P = P0.clone().multiply(m4(x, 0, z, 1, 1, 1, rot)),
    y0 = 0.03,
    top = y0 + h,
    rh = w * 0.62,
    wallKey = rand() < 0.5 ? 'wall' : 'wall2',
    sh = col(SHUTTER[Math.floor(rand() * 4)]);
  part('plinth', P, 0, 0.015, 0, w + 0.03, 0.03, d + 0.03);
  L.ao.push({ m: P.clone().multiply(m4(0, 0.006, 0, w * 1.05, 1, d * 1.05)) });
  part(wallKey, P, 0, y0 + h / 2, 0, w, h, d);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) part('timber', P, (sx * w) / 2, y0 + h / 2, (sz * d) / 2, 0.02, h, 0.02);
  for (const sz of [-1, 1]) {
    part('timber', P, 0, top - 0.009, sz * (d / 2 + 0.002), w, 0.018, 0.014);
    part('timber', P, 0, y0 + h * 0.36, sz * (d / 2 + 0.002), w, 0.012, 0.01);
  }
  for (const sx of [-1, 1]) {
    part('timber', P, sx * (w / 2 + 0.002), top - 0.009, 0, 0.014, 0.018, d);
    part('timber', P, sx * (w / 2 + 0.002), y0 + h * 0.36, 0, 0.01, 0.012, d);
  }
  for (const s of [-1, 1]) {
    part('timber', P, s * w * 0.4, y0 + h * 0.18, d / 2 + 0.003, 0.01, h * 0.42, 0.008, 0, 0, s * 0.42);
    part('timber', P, s * w * 0.4, y0 + h * 0.18, -d / 2 - 0.003, 0.01, h * 0.42, 0.008, 0, 0, s * 0.42);
  }
  const gm = add(gableGeo(w, rh, d), M[wallKey], 0, 0, 0, CUR.wg);
  gm.matrixAutoUpdate = false;
  gm.matrix.copy(P.clone().multiply(m4(0, top, 0, 1, 1, 1)));
  roofSlabs(P, w, d, top, rh, roofKey);
  for (const sz of [-1, 1]) {
    part('timber', P, 0, top + rh * 0.5, sz * (d / 2 + 0.003), 0.012, rh * 0.95, 0.008);
    part('plain', P, 0, top + rh * 0.3, sz * (d / 2 + 0.004), 0.05, 0.05, 0.008, 0, 0, 0, col('#F7F2E8'));
    part('win', P, 0, top + rh * 0.3, sz * (d / 2 + 0.007), 0.034, 0.034, 0.008);
  }
  const wy = y0 + h * 0.66;
  windowAt(P, -w * 0.24, wy, d / 2, 0, sh, rand);
  windowAt(P, 0, wy, -d / 2, Math.PI, sh, rand, 0.07);
  windowAt(P, w / 2, wy, d * 0.12, Math.PI / 2, sh, rand);
  windowAt(P, -w / 2, wy, -d * 0.12, -Math.PI / 2, sh, rand);
  const dx = w * 0.22;
  part('timber', P, dx, y0 + 0.062, d / 2 + 0.003, 0.068, 0.13, 0.01);
  part('wood', P, dx, y0 + 0.057, d / 2 + 0.006, 0.05, 0.114, 0.01);
  part('plain', P, dx + 0.016, y0 + 0.055, d / 2 + 0.012, 0.006, 0.006, 0.006, 0, 0, 0, col('#D9B24A'));
  part('plinth', P, dx, 0.012, d / 2 + 0.03, 0.09, 0.024, 0.05);
  part('timber', P, dx, y0 + 0.14, d / 2 + 0.022, 0.1, 0.008, 0.05, 0, 0.35);
  if (chimney) {
    const cx = -w * 0.24,
      cz = -d * 0.18,
      cy = top + rh * 0.52;
    part('brick', P, cx, cy + 0.07, cz, 0.058, 0.2, 0.058);
    part('plinth', P, cx, cy + 0.175, cz, 0.072, 0.014, 0.072);
    part('brick', P, cx, cy + 0.195, cz, 0.034, 0.03, 0.034);
    CUR.emitters.push(new THREE.Vector3(cx, cy + 0.23, cz).applyMatrix4(P));
  }
  const b = new THREE.Vector3(-w / 2 - 0.05, 0, d * 0.3).applyMatrix4(P);
  bush(b.x, 0, b.z, 1, rand, 0.3);
}
function church(g, P0, x, z, rot, rand) {
  const P = P0.clone().multiply(m4(x, 0, z, 1, 1, 1, rot)),
    w = 0.25,
    d = 0.44,
    h = 0.27,
    y0 = 0.03,
    top = y0 + h,
    rh = 0.17,
    tz = 0.29;
  part('plinth', P, 0, 0.015, 0.04, w + 0.04, 0.03, d + 0.16);
  L.ao.push({ m: P.clone().multiply(m4(0, 0.006, 0.06, w * 1.2, 1, d * 0.95)) });
  part('wall', P, 0, y0 + h / 2, 0, w, h, d);
  for (const sx of [-1, 1])
    for (const sz of [-0.34, 0, 0.34]) part('plinth', P, sx * (w / 2 + 0.012), y0 + h * 0.36, sz * d, 0.03, h * 0.72, 0.035);
  const gm = add(gableGeo(w, rh, d), M.wall, 0, 0, 0, CUR.wg);
  gm.matrixAutoUpdate = false;
  gm.matrix.copy(P.clone().multiply(m4(0, top, 0, 1, 1, 1)));
  roofSlabs(P, w, d, top, rh, 'slate');
  for (const sx of [-1, 1])
    for (const sz of [-0.3, -0.08, 0.14]) {
      const W = P.clone().multiply(m4(sx * (w / 2), y0 + h * 0.56, sz * d, 1, 1, 1, (sx * Math.PI) / 2));
      part('plinth', W, 0, 0, 0.002, 0.058, 0.15, 0.008);
      part('win', W, 0, 0, 0.005, 0.04, 0.13, 0.008);
      part('plinth', W, 0, 0.01, 0.009, 0.04, 0.005, 0.003);
      part('plinth', W, 0, 0, 0.009, 0.005, 0.13, 0.003);
    }
  const th = 0.62;
  part('wall', P, 0, y0 + th / 2, tz, 0.18, th, 0.18);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) part('plinth', P, sx * 0.09, y0 + th / 2, tz + sz * 0.09, 0.022, th, 0.022);
  part('plinth', P, 0, y0 + th + 0.008, tz, 0.21, 0.018, 0.21);
  part('plinth', P, 0, y0 + th * 0.62, tz, 0.195, 0.014, 0.195);
  for (let k = 0; k < 4; k++) {
    const W = P.clone().multiply(m4(0, y0 + th * 0.82, tz, 1, 1, 1, (k * Math.PI) / 2));
    part('plain', W, 0, 0, 0.091, 0.05, 0.09, 0.006, 0, 0, 0, col('#2B2622'));
    for (let s = 0; s < 4; s++) part('timber', W, 0, -0.03 + s * 0.02, 0.094, 0.05, 0.006, 0.01, 0, 0.5);
  }
  const face = add(new THREE.CylinderGeometry(0.04, 0.04, 0.008, 20), mat('#F7F2E8', { flatShading: false }), 0, 0, 0, CUR.wg, false);
  face.matrixAutoUpdate = false;
  face.matrix.copy(P.clone().multiply(m4(0, y0 + th * 0.5, tz + 0.094, 1, 1, 1, 0, Math.PI / 2)));
  part('plain', P, 0, y0 + th * 0.5 + 0.012, tz + 0.1, 0.005, 0.026, 0.003, 0, 0, 0, col('#2B2622'));
  part('plain', P, 0.009, y0 + th * 0.5, tz + 0.1, 0.02, 0.005, 0.003, 0, 0, 0, col('#2B2622'));
  const spire = add(new THREE.ConeGeometry(0.135, 0.34, 4), M.slate, 0, 0, 0, CUR.wg);
  spire.matrixAutoUpdate = false;
  spire.matrix.copy(P.clone().multiply(m4(0, y0 + th + 0.187, tz, 1, 1, 1, Math.PI / 4)));
  part('plain', P, 0, y0 + th + 0.41, tz, 0.008, 0.1, 0.008, 0, 0, 0, col('#D9B24A'));
  part('plain', P, 0, y0 + th + 0.425, tz, 0.04, 0.008, 0.008, 0, 0, 0, col('#D9B24A'));
  part('timber', P, 0, y0 + 0.08, tz + 0.092, 0.085, 0.16, 0.01);
  part('wood', P, 0, y0 + 0.075, tz + 0.096, 0.065, 0.145, 0.01);
  part('plinth', P, 0, 0.012, tz + 0.13, 0.12, 0.024, 0.06);
}
function lamp(P, x, z) {
  if (W.main) addGlow(new THREE.Vector3(x, 0.228, z).applyMatrix4(P));
  part('plain', P, x, 0.1, z, 0.012, 0.2, 0.012, 0, 0, 0, col('#2E3238'));
  part('plain', P, x, 0.205, z, 0.04, 0.008, 0.04, 0, 0, 0, col('#2E3238'));
  part('win', P, x, 0.228, z, 0.028, 0.036, 0.028);
  part('plain', P, x, 0.252, z, 0.042, 0.01, 0.042, 0, 0, 0, col('#2E3238'));
}
/* ---------- Kacheln ---------- */
const animated = { blades: [], boats: [], lights: [] };
const capLow = new THREE.CylinderGeometry(R * 0.993, R * 0.993, 0.1, 6);
const capBevel = new THREE.CylinderGeometry(R * 0.95, R * 0.993, 0.04, 6);
const soilGeo = new THREE.CylinderGeometry(R * 0.99, R * 0.93, 0.5, 6, 3);
const waterTopGeo = new THREE.CylinderGeometry(R * 1.001, R * 1.001, 0.02, 6);
const waterBodyGeo = new THREE.CylinderGeometry(R * 0.993, R * 0.96, 0.2, 6);

const CAPCOL = { wald: col('#6BA849'), wiese: col('#7AB854'), dorf: col('#82B85B'), feld: col('#B9903F'), berg: col('#9AA29A') };
function baseTile(type, cx, cz, rand) {
  const g = new THREE.Group();
  g.position.set(cx, 0, cz);
  W.root.add(g);
  const wg = new THREE.Group();
  W.root.add(wg);
  W.groups.push(g, wg);
  CUR = { g, wg, emitters: [] };
  if (type === 'wasser') {
    L.waterTop.push({ m: m4(cx, -0.11, cz, 1, 1, 1) });
    L.waterBody.push({ m: m4(cx, -0.22, cz, 1, 1, 1) });
    L.soilLow.push({ m: m4(cx, -0.48, cz, 1, 1, 1) });
  } else {
    const c = CAPCOL[type];
    L.capLow.push({ m: m4(cx, -0.09, cz, 1, 1, 1), c });
    L.capBevel.push({ m: m4(cx, -0.02, cz, 1, 1, 1), c });
    L.soil.push({ m: m4(cx, -0.39, cz, 1, 1, 1) });
  }
  const depth = 0.7 + rand() * 1.2;
  L.under.push({
    m: m4(cx, -0.64 - depth / 2, cz, 1, depth, 1, (Math.floor(rand() * 6) * Math.PI) / 3),
    c: shade((W.main && UNDER[moodKey()]) || '#77706B', rand, 0.18)
  });
  for (let i = 0; i < 3; i++) {
    const a = rand() * TAU,
      d = 0.5 + rand() * 0.35;
    rockAt(cx + Math.cos(a) * d, -0.72 - rand() * depth * 0.5, cz + Math.sin(a) * d, 1.2 + rand() * 1.6, rand, 0.42);
  }
  return g;
}
function peak(g, x, z, r, h, seed) {
  const geo = new THREE.ConeGeometry(r, h, HI ? 24 : 16, HI ? 12 : 8),
    p = geo.attributes.position,
    colors = new Float32Array(p.count * 3),
    c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i),
      py = p.getY(i),
      pz = p.getZ(i),
      t = (py + h / 2) / h,
      a = Math.atan2(pz, px),
      rad = Math.hypot(px, pz);
    const n =
      Math.sin(a * 3 + seed) * 0.5 +
      Math.sin(a * 7 + t * 9 + seed * 2) * 0.3 +
      Math.sin(a * 13 - t * 17 + seed * 3) * 0.2 +
      hashNoise(Math.round(a * 20), Math.round(t * 30), 0, seed) * 0.5;
    const k = rad > 0.001 ? 1 + n * 0.2 * (1 - t * 0.6) : 1;
    p.setXYZ(i, px * k, py + (rad > 0.001 && t > 0.02 ? n * 0.035 * h : 0), pz * k);
    const snow = t > 0.7 + n * 0.1,
      g0 = 0.34 + n * 0.1 + t * 0.1;
    if (snow) c.setRGB(0.95, 0.97, 0.98);
    else if (t < 0.14 + n * 0.05) c.setRGB(0.42, 0.52, 0.36);
    else c.setRGB(g0, g0 * 1.02, g0 * 1.0);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  add(geo, M.peak, x, h / 2 - 0.02, z, g).rotation.y = seed;
}
const BUILD = {
  wald(g, P, cx, cz, rand) {
    W.main && addFlies(cx, cz, rand);
    for (let i = 0, n = 14 + Math.floor(rand() * 5); i < n; i++) {
      const [x, z] = randHex(rand, 0.86);
      pine(cx + x, 0, cz + z, 0.85 + rand() * 0.75, rand);
    }
    for (let i = 0; i < 4; i++) {
      const [x, z] = randHex(rand, 0.85);
      rockAt(cx + x, 0, cz + z, 0.5 + rand() * 0.7, rand);
    }
    for (let i = 0; i < 6; i++) {
      const [x, z] = randHex(rand, 0.88);
      bush(cx + x, 0, cz + z, 0.7 + rand() * 0.5, rand, 0.31);
    }
    for (let i = 0; i < 9; i++) {
      const [x, z] = randHex(rand, 0.88),
        s = 0.7 + rand() * 0.7;
      L.mstem.push({ m: m4(cx + x, 0.012 * s, cz + z, s, s, s) });
      L.mcap.push({ m: m4(cx + x, 0.024 * s, cz + z, s, s, s), c: col(rand() < 0.6 ? '#C8402F' : '#D9A25A') });
    }
    const [lx, lz] = randHex(rand, 0.6),
      log = add(new THREE.CylinderGeometry(0.035, 0.04, 0.26, 10), M.wood, lx, 0.035, lz, g);
    log.rotation.set(Math.PI / 2, 0, rand() * 3);
    const [sx, sz] = randHex(rand, 0.7);
    add(new THREE.CylinderGeometry(0.04, 0.05, 0.05, 10), M.woodLight, sx, 0.025, sz, g);
    tufts(cx, cz, rand, 60, '#4F8F40');
  },
  wiese(g, P, cx, cz, rand) {
    tufts(cx, cz, rand, 95, '#5FA045');
    flowers(cx, cz, rand, 70, ['#FFFFFF', '#FFD84D', '#F59AC0', '#B79BF0', '#F25C5C']);
    for (let i = 0; i < 2; i++) {
      const [x, z] = randHex(rand, 0.72);
      leafTree(cx + x, cz + z, 1 + rand() * 0.6, rand);
    }
    for (let i = 0; i < 3; i++) {
      const [x, z] = randHex(rand, 0.85);
      bush(cx + x, 0, cz + z, 0.8 + rand() * 0.6, rand, 0.28);
    }
    for (let i = 0, n = 2 + Math.floor(rand() * 2); i < n; i++) {
      const [x, z] = randHex(rand, 0.7),
        S = P.clone().multiply(m4(x, 0, z, 1, 1, 1, rand() * TAU)),
        wc = shade('#F5F2EB', rand, 0.06);
      for (const [bx, by, bz, br] of [
        [0, 0.085, 0, 0.055],
        [-0.045, 0.09, 0, 0.048],
        [0.04, 0.088, 0, 0.046],
        [0, 0.11, 0.012, 0.04],
        [0.075, 0.115, 0, 0.026]
      ]) {
        const v = new THREE.Vector3(bx, by, bz).applyMatrix4(S);
        L.blob.push({ m: m4(v.x, v.y, v.z, br, br * 0.92, br), c: wc });
      }
      part('plain', S, 0.098, 0.1, 0, 0.04, 0.04, 0.034, 0, 0, -0.3, col('#2E2A2A'));
      for (const s of [-1, 1]) part('plain', S, 0.088, 0.118, s * 0.022, 0.012, 0.008, 0.02, 0, 0, 0, col('#2E2A2A'));
      for (const lx of [-0.045, 0.04])
        for (const lz of [-0.024, 0.024]) part('plain', S, lx, 0.025, lz, 0.012, 0.05, 0.012, 0, 0, 0, col('#2E2A2A'));
    }
    for (let i = 0; i < 3; i++) {
      const [x, z] = randHex(rand, 0.85);
      rockAt(cx + x, 0, cz + z, 0.4 + rand() * 0.6, rand);
    }
  },
  feld(g, P, cx, cz, rand, opt) {
    const mill = opt === 'mill',
      sc = mill ? null : randHex(rand, 0.45);
    for (let zi = -0.84; zi <= 0.85; zi += 0.105) {
      const half = (Math.abs(zi) <= 0.5 ? A : (A * (1 - Math.abs(zi))) / 0.5) * 0.93;
      if (half < 0.08) continue;
      L.ridge.push({ m: m4(cx, 0.008, cz + zi, half * 2, 1, 1), c: shade('#9C7836', rand, 0.14) });
      for (let x = -half + 0.03; x < half - 0.02; x += WSTEP) {
        if (mill && Math.hypot(x - 0.1, zi + 0.1) < 0.36) continue;
        if (sc && Math.hypot(x - sc[0], zi - sc[1]) < 0.07) continue;
        const h = 0.8 + rand() * 0.5;
        L.wheat.push({
          m: m4(
            cx + x + (rand() - 0.5) * 0.02,
            0.075 * h,
            cz + zi + (rand() - 0.5) * 0.035,
            1,
            h,
            1,
            rand() * 3,
            (rand() - 0.5) * 0.3,
            (rand() - 0.5) * 0.3
          ),
          c: shade('#E3BE55', rand, 0.3)
        });
      }
    }
    flowers(cx, cz, rand, 7, ['#D8362C'], 0.135, 0.8);
    if (mill) {
      const MILL = P.clone().multiply(m4(0.1, 0, -0.1, 1, 1, 1, 0.5)),
        w = new THREE.Group();
      w.matrixAutoUpdate = false;
      w.matrix.copy(m4(0.1, 0, -0.1, 1, 1, 1, 0.5));
      g.add(w);
      add(new THREE.CylinderGeometry(0.24, 0.26, 0.016, 20), M.path, 0, 0.008, 0, w, false);
      add(new THREE.CylinderGeometry(0.15, 0.16, 0.07, 18), M.plinth, 0, 0.035, 0, w);
      add(new THREE.CylinderGeometry(0.085, 0.14, 0.46, 18), M.wall, 0, 0.3, 0, w);
      add(new THREE.TorusGeometry(0.125, 0.008, 6, 24), M.timber, 0, 0.24, 0, w).rotation.x = Math.PI / 2;
      add(new THREE.CylinderGeometry(0.13, 0.13, 0.008, 18), M.woodLight, 0, 0.2, 0, w);
      for (let k = 0; k < 10; k++) part('timber', MILL, Math.cos(k * 0.628) * 0.125, 0.22, Math.sin(k * 0.628) * 0.125, 0.008, 0.04, 0.008);
      add(new THREE.ConeGeometry(0.115, 0.14, 18), M.roofC, 0, 0.6, 0, w);
      part('timber', MILL, 0, 0.1, 0.145, 0.06, 0.12, 0.012);
      part('wood', MILL, 0, 0.095, 0.149, 0.044, 0.105, 0.012);
      for (const [a, y] of [
        [0, 0.38],
        [2.1, 0.33],
        [4.2, 0.42]
      ]) {
        const X = MILL.clone().multiply(m4(0, y, 0, 1, 1, 1, a));
        part('plain', X, 0, 0, 0.108 - (y - 0.3) * 0.12, 0.05, 0.06, 0.008, 0, -0.12, 0, col('#F7F2E8'));
        part('win', X, 0, 0, 0.112 - (y - 0.3) * 0.12, 0.034, 0.044, 0.008, 0, -0.12);
      }
      const blades = new THREE.Group();
      blades.position.set(0, 0.5, 0.125);
      w.add(blades);
      add(new THREE.CylinderGeometry(0.02, 0.02, 0.08, 10), M.timber, 0, 0, -0.01, blades).rotation.x = Math.PI / 2;
      const bl = new THREE.InstancedMesh(G_.box, M.plain, 40);
      let bi = 0;
      const put = (k, x, y, z, sx, sy, sz, c) => {
        bl.setMatrixAt(bi, m4(0, 0, 0, 1, 1, 1, 0, 0, (k * Math.PI) / 2).multiply(m4(x, y, z, sx, sy, sz)));
        bl.setColorAt(bi++, c);
      };
      const cT = col('#5A4030'),
        cL = col('#A98558'),
        cS = col('#FFF8EC');
      for (let k = 0; k < 4; k++) {
        put(k, 0, 0.18, 0.02, 0.014, 0.36, 0.012, cT);
        put(k, 0.06, 0.21, 0.02, 0.008, 0.26, 0.008, cT);
        for (let s = 0; s < 7; s++) put(k, 0.033, 0.09 + s * 0.04, 0.02, 0.062, 0.006, 0.006, cL);
        put(k, 0.033, 0.21, 0.016, 0.056, 0.25, 0.002, cS);
      }
      bl.castShadow = !!W.main;
      bl.receiveShadow = true;
      bl.frustumCulled = false;
      blades.add(bl);
      (W.main ? animated.blades : []).push(blades);
      for (let i = 0; i < 3; i++) {
        const s = add(new THREE.CylinderGeometry(0.035, 0.04, 0.06, 10), M.hay, -0.14 + i * 0.05, 0.03 + (i === 1 ? 0.05 : 0), 0.14, w);
        if (i === 1) s.position.x = -0.115;
      }
    } else {
      for (let i = 0; i < 3; i++) {
        const [x, z] = randHex(rand, 0.62),
          b = add(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 18), M.hay, x, 0.075, z, g);
        b.rotation.set(0, rand() * 3, Math.PI / 2);
      }
      const S = P.clone().multiply(m4(sc[0], 0, sc[1], 1, 1, 1, rand() * TAU));
      part('wood', S, 0, 0.13, 0, 0.014, 0.26, 0.014);
      part('wood', S, 0, 0.19, 0, 0.2, 0.012, 0.012);
      part('plain', S, 0, 0.17, 0, 0.07, 0.09, 0.03, 0, 0, 0, col('#B5523B'));
      part('plain', S, 0, 0.19, 0, 0.17, 0.03, 0.026, 0, 0, 0, col('#B5523B'));
      const v = new THREE.Vector3(0, 0.245, 0).applyMatrix4(S);
      L.blob.push({ m: m4(v.x, v.y, v.z, 0.028, 0.03, 0.028), c: col('#E6CFA0') });
      part('plain', S, 0, 0.272, 0, 0.085, 0.006, 0.085, 0, 0, 0, col('#8A6A3A'));
      part('plain', S, 0, 0.29, 0, 0.045, 0.03, 0.045, 0, 0, 0, col('#8A6A3A'));
    }
    fence(P, -A * 0.9, -0.42, -A * 0.9, 0.42);
  },
  dorf(g, P, cx, cz, rand, opt) {
    const roofs = ['roofA', 'roofB', 'roofC'],
      clear = [];
    add(new THREE.CylinderGeometry(0.3, 0.31, 0.012, 24), M.path, 0.05, 0.006, 0.2, g, false);
    if (opt === 'church') {
      church(g, P, -0.2, -0.22, 0.35, rand);
      clear.push([-0.2, -0.12, 0.42]);
      house(g, P, 0.5, 0.05, -0.5, 0.26, 0.32, 0.2, roofs[0], rand, true);
      clear.push([0.5, 0.05, 0.3]);
      house(g, P, -0.42, 0.5, 1.0, 0.24, 0.3, 0.18, roofs[1], rand, true);
      clear.push([-0.42, 0.5, 0.28]);
      const well = new THREE.Group();
      well.position.set(0.1, 0, 0.32);
      g.add(well);
      add(new THREE.CylinderGeometry(0.062, 0.068, 0.075, 16), M.plinth, 0, 0.037, 0, well);
      add(new THREE.CylinderGeometry(0.048, 0.048, 0.006, 16), waterMat, 0, 0.066, 0, well, false);
      const WP = P.clone().multiply(m4(0.1, 0, 0.32, 1, 1, 1));
      for (const sx of [-0.055, 0.055]) part('timber', WP, sx, 0.12, 0, 0.012, 0.16, 0.012);
      part('timber', WP, 0, 0.16, 0, 0.12, 0.01, 0.01);
      roofSlabs(WP, 0.15, 0.06, 0.19, 0.045, 'roofC');
      part('wood', WP, 0, 0.11, 0, 0.024, 0.028, 0.024);
      const SP = P.clone().multiply(m4(0.28, 0, 0.46, 1, 1, 1, -0.6));
      for (const sx of [-0.07, 0.07]) for (const sz of [-0.04, 0.04]) part('woodLight', SP, sx, 0.075, sz, 0.01, 0.15, 0.01);
      for (let s = 0; s < 5; s++)
        part('plain', SP, -0.064 + s * 0.032, 0.158, 0, 0.032, 0.008, 0.12, 0, 0.25, 0, col(s % 2 ? '#F7F2E8' : '#C8402F'));
      part('woodLight', SP, 0, 0.06, 0, 0.15, 0.01, 0.085);
      const pc = ['#E8832E', '#C8402F', '#7FB24A', '#F2C94C'];
      for (let i = 0; i < 9; i++)
        part(
          'plain',
          SP,
          -0.055 + (i % 5) * 0.027,
          0.073,
          -0.02 + Math.floor(i / 5) * 0.035,
          0.016,
          0.016,
          0.016,
          rand() * 2,
          0,
          0,
          col(pc[i % 4])
        );
      lamp(P, 0.22, 0.02);
      lamp(P, -0.12, 0.42);
      stonesPath(
        P,
        [
          [0.05, 0.2],
          [0.34, 0.1]
        ],
        rand
      );
      stonesPath(
        P,
        [
          [0.05, 0.2],
          [-0.25, 0.42]
        ],
        rand
      );
      stonesPath(
        P,
        [
          [0.05, 0.2],
          [-0.05, 0.05]
        ],
        rand
      );
      clear.push([0.1, 0.32, 0.14], [0.28, 0.46, 0.14]);
    } else {
      house(g, P, -0.38, -0.3, 0.3, 0.28, 0.34, 0.2, roofs[2], rand, true);
      clear.push([-0.38, -0.3, 0.32]);
      house(g, P, 0.42, -0.25, -0.9, 0.24, 0.3, 0.18, roofs[0], rand, false);
      clear.push([0.42, -0.25, 0.29]);
      house(g, P, 0.05, 0.52, 1.7, 0.25, 0.32, 0.19, roofs[1], rand, true);
      clear.push([0.05, 0.52, 0.3]);
      fence(P, 0.35, 0.34, 0.74, 0.12);
      lamp(P, 0.06, 0.02);
      stonesPath(
        P,
        [
          [0.05, 0.2],
          [-0.2, -0.1]
        ],
        rand
      );
      stonesPath(
        P,
        [
          [0.05, 0.2],
          [0.3, -0.08]
        ],
        rand
      );
      for (let i = 0; i < 2; i++) add(new THREE.CylinderGeometry(0.03, 0.026, 0.06, 12), M.wood, -0.62 + i * 0.07, 0.03, 0.12, g);
      const GP = P.clone().multiply(m4(0.55, 0, 0.3, 1, 1, 1, -0.5));
      for (let r = 0; r < 3; r++) {
        part('plain', GP, 0, 0.008, r * 0.05, 0.2, 0.016, 0.03, 0, 0, 0, col('#6B4A35'));
        for (let k = 0; k < 6; k++)
          part(
            'plain',
            GP,
            -0.08 + k * 0.032,
            0.026,
            r * 0.05,
            0.016,
            0.022,
            0.016,
            rand() * 2,
            0,
            0,
            col(r === 1 ? '#D9772E' : '#5FA24A')
          );
      }
      clear.push([0.55, 0.33, 0.16]);
    }
    for (let i = 0; i < 7; i++) {
      const [x, z] = randHex(rand, 0.84);
      if (clear.some(c => Math.hypot(x - c[0], z - c[1]) < c[2] + 0.1) || Math.hypot(x - 0.05, z - 0.2) < 0.34) continue;
      leafTree(cx + x, cz + z, 0.8 + rand() * 0.5, rand);
    }
    clear.push([0.05, 0.2, 0.31]);
    tufts(cx, cz, rand, 70, '#64A349', clear);
    flowers(cx, cz, rand, 14, ['#FFFFFF', '#FFD84D']);
    W.main && claimLight(cx, cz);
  },
  berg(g, P, cx, cz, rand) {
    peak(g, 0.02, -0.05, 0.6, 1.35, rand() * 9);
    peak(g, -0.4, 0.3, 0.34, 0.68, rand() * 9);
    peak(g, 0.42, 0.3, 0.3, 0.56, rand() * 9);
    for (let i = 0; i < 16; i++) {
      const [x, z] = randHex(rand, 0.92);
      rockAt(cx + x, 0, cz + z, 0.4 + rand() * 1.1, rand);
    }
    for (let i = 0; i < 4; i++) {
      const [x, z] = randHex(rand, 0.9);
      if (Math.hypot(x, z) > 0.6) pine(cx + x, 0, cz + z, 0.6 + rand() * 0.45, rand);
    }
    tufts(cx, cz, rand, 30, '#7A9A5E');
  },
  wasser(g, P, cx, cz, rand, opt) {
    for (let i = 0; i < 6; i++) {
      const [x, z] = randHex(rand, 0.82),
        r = 0.04 + rand() * 0.035;
      L.lily.push({ m: m4(cx + x, -0.097, cz + z, r, 1, r, rand() * 6) });
      if (rand() < 0.5) {
        L.flower.push({ m: m4(cx + x, -0.085, cz + z, 1.4, 1, 1.4), c: col('#FFF4FA') });
        L.flower.push({ m: m4(cx + x, -0.078, cz + z, 0.6, 0.8, 0.6), c: col('#FFD84D') });
      }
    }
    for (let i = 0; i < 16; i++) {
      const a = rand() * TAU,
        d = 0.8 + rand() * 0.12,
        x = Math.sin(a) * d * A,
        z = Math.cos(a) * d * A,
        h = 0.7 + rand() * 0.9;
      L.reed.push({
        m: m4(cx + x, -0.1 + 0.09 * h, cz + z, 1, h, 1, 0, (rand() - 0.5) * 0.2, (rand() - 0.5) * 0.2),
        c: shade('#6C9A4A', rand, 0.3)
      });
      if (rand() < 0.5) L.cat.push({ m: m4(cx + x, -0.1 + 0.18 * h, cz + z, 1, 1, 1), c: col('#5A3B28') });
    }
    for (let i = 0; i < 8; i++) {
      const a = rand() * TAU;
      rockAt(cx + Math.sin(a) * 0.86 * A, -0.11, cz + Math.cos(a) * 0.86 * A, 0.25 + rand() * 0.4, rand, 0.62);
    }
    if (opt === 'boat') {
      const b = new THREE.Group();
      b.position.set(0.05, -0.1, 0.05);
      b.rotation.y = 0.8;
      g.add(b);
      const s = new THREE.Shape();
      s.moveTo(-0.13, -0.04);
      s.quadraticCurveTo(0.05, -0.055, 0.15, 0);
      s.quadraticCurveTo(0.05, 0.055, -0.13, 0.04);
      s.closePath();
      const hull = new THREE.ExtrudeGeometry(s, {
        depth: 0.04,
        bevelEnabled: true,
        bevelSize: 0.008,
        bevelThickness: 0.008,
        bevelSegments: 2,
        curveSegments: 10
      });
      hull.rotateX(-Math.PI / 2);
      add(hull, M.wood, 0, 0, 0, b);
      const boxG = new THREE.BoxGeometry(1, 1, 1);
      add(boxG, M.woodLight, -0.02, 0.05, 0, b, false).scale.set(0.2, 0.006, 0.07);
      add(boxG, M.woodLight, -0.05, 0.056, 0, b).scale.set(0.02, 0.012, 0.08);
      add(new THREE.CylinderGeometry(0.006, 0.008, 0.3, 8), M.timber, 0.03, 0.2, 0, b);
      add(new THREE.CylinderGeometry(0.004, 0.004, 0.17, 6), M.timber, -0.05, 0.08, 0, b).rotation.z = Math.PI / 2;
      const sl = new THREE.Shape();
      sl.moveTo(0, 0);
      sl.quadraticCurveTo(-0.03, 0.14, 0, 0.26);
      sl.lineTo(-0.16, 0);
      sl.closePath();
      add(new THREE.ShapeGeometry(sl, 8), M.sail, 0.022, 0.085, 0, b);
      const fl = new THREE.Shape();
      fl.moveTo(0, 0);
      fl.lineTo(-0.05, 0.012);
      fl.lineTo(0, 0.026);
      fl.closePath();
      add(new THREE.ShapeGeometry(fl), mat('#C8402F', { side: THREE.DoubleSide }), 0.03, 0.325, 0, b);
      (W.main ? animated.boats : []).push({ b, ph: rand() * 6 });
      const J = P.clone().multiply(m4(0.6, 0, -0.38, 1, 1, 1, -0.55));
      for (let k = 0; k < 8; k++) part('woodLight', J, -0.13 + k * 0.038, -0.055, 0, 0.032, 0.01, 0.13);
      for (const sx of [-0.13, 0.0, 0.13]) for (const sz of [-0.06, 0.06]) part('timber', J, sx, -0.09, sz, 0.016, 0.12, 0.016);
    }
  }
};
/* ---------- Rauch, Wolken, Vögel, Sterne, Glühwürmchen ---------- */
const smoke = [];
const puffGeo = new THREE.SphereGeometry(1, 10, 8);
function addSmoke(e) {
  if (smoke.length >= 24) return;
  for (let k = 0; k < 3; k++) {
    const m = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }));
    scene.add(m);
    smoke.push({ m, base: e, ph: k / 3 + Math.random() });
  }
}
const clouds = [];
{
  const rand = rng(77),
    geo = jitter(new THREE.SphereGeometry(0.5, 12, 9), 0.05, 9);
  for (let i = 0; i < 5; i++) {
    const n = 6 + Math.floor(rand() * 4),
      g = new THREE.InstancedMesh(geo, M.cloud, n);
    for (let k = 0; k < n; k++) {
      const s = 0.6 + rand() * 0.8;
      g.setMatrixAt(
        k,
        m4((k - n / 2) * 0.3 + rand() * 0.2, rand() * 0.2, (rand() - 0.5) * 0.5, s, s * (0.6 + rand() * 0.25), s * (0.8 + rand() * 0.3))
      );
    }
    g.castShadow = true;
    g.frustumCulled = false;
    scene.add(g);
    clouds.push({ g, r: 4.8 + rand() * 3, a: i * 1.3 + rand(), y: 3.1 + rand() * 1.3, v: 0.018 + rand() * 0.02, i, t: 0 });
  }
}
const birds = [];
{
  const wing = new THREE.BufferGeometry();
  wing.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([0, 0, -0.035, 0, 0, 0.035, 0.1, 0.01, 0.01, 0, 0, -0.035, 0.1, 0.01, 0.01, 0.19, 0, -0.03], 3)
  );
  wing.computeVertexNormals();
  const bm = new THREE.MeshStandardMaterial({ color: '#2B3440', side: THREE.DoubleSide, roughness: 1 });
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group(),
      l = new THREE.Mesh(wing, bm),
      r = new THREE.Mesh(wing, bm);
    r.scale.x = -1;
    g.add(l, r);
    scene.add(g);
    birds.push({ g, l, r, i, off: i * 0.3, ph: i * 1.7, t: 0, fl: 0 });
  }
  birds.mat = bm;
}
const stars = (() => {
  const pts = [],
    rand = rng(5);
  for (let i = 0; i < 500; i++) {
    const a = rand() * TAU,
      e = Math.asin(rand() * 0.95 + 0.03);
    pts.push(Math.cos(e) * Math.cos(a) * 90, Math.sin(e) * 90 - 6, Math.cos(e) * Math.sin(a) * 90);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const p = new THREE.Points(
    g,
    new THREE.PointsMaterial({
      color: '#ffffff',
      size: 0.5,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false
    })
  );
  scene.add(p);
  return p;
})();
const FLYCAP = 420;
const flies = (() => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(FLYCAP * 3), 3));
  g.setDrawRange(0, 0);
  const p = new THREE.Points(
    g,
    new THREE.PointsMaterial({
      color: '#FFF09A',
      size: 0.07,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  p.frustumCulled = false;
  scene.add(p);
  return { p, base: [] };
})();
function addFlies(cx, cz, rand) {
  for (let i = 0; i < 8 && flies.base.length < FLYCAP; i++) {
    const [x, z] = randHex(rand, 0.9);
    flies.base.push([cx + x, 0.25 + rand() * 0.5, cz + z, rand() * TAU]);
  }
  flies.p.geometry.setDrawRange(0, flies.base.length);
}
const LIGHTS = [];
for (let i = 0; i < 4; i++) {
  const l = new THREE.PointLight('#FFB45A', 0, 3.4, 1.6);
  l.userData.free = true;
  scene.add(l);
  LIGHTS.push(l);
}
function claimLight(cx, cz) {
  const l = LIGHTS.find(x => x.userData.free);
  if (l) {
    l.userData.free = false;
    l.position.set(cx, 0.45, cz + 0.1);
  }
}

let nightK = 0;
/* ---------- Stimmung je Insel der Reise: Licht, Himmel, Dunst und was in der Luft schwebt. Alles dezent; das Spiel bleibt dasselbe. ---------- */
const MOOD0 = {
  sky: [1, 1, 1],
  sun: [1, 1, 1],
  hemi: 1,
  haze: 1,
  air: [1, 0.965, 0.86],
  airOp: 0.5,
  airSize: 0.03,
  wind: 0,
  drift: 1,
  cloudY: 0,
  cloudN: 5,
  birdN: 5,
  birdSize: 1,
  birdY: 2.3,
  birdR: 1.6,
  birdV: 1,
  flap: 1,
  flapA: 0.6,
  bird: [0.17, 0.2, 0.25],
  soil: [0.553, 0.4, 0.263]
};
/* sky/sun: Farbfaktoren · hemi: Helligkeit des Himmelslichts · haze: Sichtweite · air…: Schwebeteilchen · wind: wie weit sie treiben
   drift/cloudY/cloudN: Tempo, Höhe und Zahl der Wolken · bird…/flap…: Zahl, Größe, Höhe, Bahn, Tempo, Flügelschlag und Farbe der Vögel · soil: Erdschicht des Sockels */
const MOODS = {
  // kühles, grünliches Licht, etwas Dunst, Blütenstaub · kleine dunkle Singvögel · dunkler Waldboden
  wald: {
    sky: [0.82, 1, 0.9],
    sun: [0.88, 1, 0.84],
    hemi: 0.92,
    haze: 0.8,
    air: [0.87, 0.95, 0.72],
    airOp: 0.55,
    airSize: 0.028,
    wind: 0.05,
    drift: 0.8,
    cloudY: -0.1,
    cloudN: 4,
    birdN: 4,
    birdSize: 0.8,
    birdY: 2,
    birdR: 1.2,
    birdV: 1.2,
    flap: 1.3,
    flapA: 0.6,
    bird: [0.17, 0.2, 0.25],
    soil: [0.42, 0.31, 0.21]
  },
  // hell und freundlich, viele Pollen im Licht · der gewohnte Vogelschwarm
  wiese: {
    sky: [0.98, 1.04, 0.96],
    sun: [1.04, 1.02, 0.92],
    hemi: 1.06,
    haze: 1,
    air: [1, 0.96, 0.66],
    airOp: 0.75,
    airSize: 0.036,
    wind: 0.1,
    drift: 1,
    cloudY: 0,
    cloudN: 5,
    birdN: 5,
    birdSize: 1,
    birdY: 2.3,
    birdR: 1.6,
    birdV: 1,
    flap: 1,
    flapA: 0.6,
    bird: [0.17, 0.2, 0.25],
    soil: [0.55, 0.4, 0.26]
  },
  // goldenes Nachmittagslicht, Spreu über den Feldern · zwei Störche ziehen ihre Kreise · lehmiger Boden
  feld: {
    sky: [1.1, 0.98, 0.8],
    sun: [1.12, 1, 0.8],
    hemi: 1,
    haze: 0.95,
    air: [0.96, 0.85, 0.52],
    airOp: 0.6,
    airSize: 0.03,
    wind: 0.14,
    drift: 0.9,
    cloudY: 0.1,
    cloudN: 4,
    birdN: 2,
    birdSize: 1.7,
    birdY: 2.7,
    birdR: 2.2,
    birdV: 0.6,
    flap: 0.45,
    flapA: 0.5,
    bird: [0.93, 0.93, 0.9],
    soil: [0.6, 0.45, 0.27]
  },
  // warm und heimelig · flinke Schwalben dicht über den Dächern
  dorf: {
    sky: [1.06, 0.98, 0.9],
    sun: [1.07, 0.99, 0.88],
    hemi: 1,
    haze: 0.95,
    air: [1, 0.96, 0.86],
    airOp: 0.4,
    airSize: 0.028,
    wind: 0.04,
    drift: 1,
    cloudY: 0,
    cloudN: 5,
    birdN: 5,
    birdSize: 0.7,
    birdY: 1.9,
    birdR: 1,
    birdV: 1.7,
    flap: 1.6,
    flapA: 0.6,
    bird: [0.12, 0.15, 0.26],
    soil: [0.56, 0.38, 0.28]
  },
  // klare, kalte Höhenluft, weite Sicht, Eiskristalle · ein Greifvogel hoch oben, die Wolken ziehen tief und schnell · grauer Fels
  berg: {
    sky: [0.82, 0.95, 1.14],
    sun: [0.9, 0.98, 1.12],
    hemi: 1.08,
    haze: 1.4,
    air: [0.95, 0.98, 1],
    airOp: 0.6,
    airSize: 0.022,
    wind: 0.2,
    drift: 1.9,
    cloudY: -0.7,
    cloudN: 5,
    birdN: 1,
    birdSize: 2.2,
    birdY: 3.4,
    birdR: 2.6,
    birdV: 0.45,
    flap: 0.25,
    flapA: 0.18,
    bird: [0.3, 0.22, 0.16],
    soil: [0.49, 0.46, 0.44]
  },
  // helles, bläuliches Licht, Gischt · Möwen · feuchter Ton
  wasser: {
    sky: [0.86, 1.01, 1.1],
    sun: [0.94, 1, 1.07],
    hemi: 1.08,
    haze: 1.1,
    air: [0.9, 0.97, 1],
    airOp: 0.45,
    airSize: 0.026,
    wind: 0.12,
    drift: 1.2,
    cloudY: 0,
    cloudN: 5,
    birdN: 4,
    birdSize: 1.25,
    birdY: 2.4,
    birdR: 1.9,
    birdV: 0.8,
    flap: 0.6,
    flapA: 0.45,
    bird: [0.95, 0.96, 0.97],
    soil: [0.5, 0.43, 0.37]
  },
  // hartes, heißes Licht, blasser Himmel, Staub · ein einzelner Geier, kaum eine Wolke · heller Sandstein
  wueste: {
    sky: [1.18, 0.97, 0.74],
    sun: [1.16, 1, 0.76],
    hemi: 1.1,
    haze: 0.7,
    air: [0.93, 0.8, 0.55],
    airOp: 0.7,
    airSize: 0.034,
    wind: 0.3,
    drift: 0.6,
    cloudY: 0.5,
    cloudN: 1,
    birdN: 1,
    birdSize: 2,
    birdY: 3.6,
    birdR: 3,
    birdV: 0.35,
    flap: 0.2,
    flapA: 0.15,
    bird: [0.2, 0.17, 0.15],
    soil: [0.79, 0.64, 0.42]
  }
};
/* Stürmische Insel: schwerer, dunkler Himmel, jagende Wolken, Laub in der Luft, keine Vögel */
MOODS.storm = {
  sky: [0.8, 0.8, 0.82],
  sun: [0.8, 0.84, 0.92],
  hemi: 0.8,
  haze: 0.5,
  air: [0.78, 0.76, 0.66],
  airOp: 0.7,
  airSize: 0.034,
  wind: 1.3,
  drift: 3.4,
  cloudY: -0.25,
  cloudN: 5,
  birdN: 0,
  birdSize: 1,
  birdY: 2.3,
  birdR: 1.6,
  birdV: 1,
  flap: 1,
  flapA: 0.6,
  bird: [0.17, 0.2, 0.25],
  soil: [0.46, 0.36, 0.27]
};
/* Der Fels unter den Kacheln, je Insel; wird beim Bau der Kachel gelesen */
const UNDER = { wald: '#625C54', feld: '#7E7262', berg: '#8B8F93', wasser: '#6C7378', wueste: '#B79468' };
/* Welche Insel der Reise gerade gespielt wird; freie Inseln und das Startbild haben keine eigene Stimmung */
const moodKey = () => (mode === 'camp' && camp && !demo ? camp.type : null);
/* gale: wie nah und heftig der Sturm der Stürmischen Insel ist, 0 bis 1; galeFlash: der Stoß im Augenblick des Sturms */
let gale = 0,
  galeFlash = 0;
const moodNow = JSON.parse(JSON.stringify(MOOD0));
function stepMood(dt) {
  const to = MOODS[mode === 'storm' && !demo ? 'storm' : moodKey()] || MOOD0,
    k = Math.min(1, dt * 0.9); // gleitet in gut zwei Sekunden hinüber
  for (const key in MOOD0) {
    const a = moodNow[key],
      b = to[key];
    if (Array.isArray(a)) for (let i = 0; i < 3; i++) a[i] += (b[i] - a[i]) * k;
    else moodNow[key] = a + (b - a) * k;
  }
  M.soil.color.fromArray(moodNow.soil);
  birds.mat.color.fromArray(moodNow.bird);
}
/* ---------- Licht und Tagesverlauf ---------- */
const sun = new THREE.DirectionalLight('#ffffff', 1.2);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -6.2, right: 6.2, top: 6.2, bottom: -6.2, near: 1, far: 50 });
sun.shadow.bias = -0.0003;
sun.shadow.normalBias = 0.012;
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight('#CFE6EE', '#8A7A5C', 0.6);
scene.add(hemi);
const KEYS = [
  { t: 0.0, name: 'Morgen', sun: '#FFDDB0', i: 1.05, el: 22, az: -70, sky: '#CDE4EC', hemi: 0.42, exp: 0.98 },
  { t: 0.35, name: 'Mittag', sun: '#FFFFFF', i: 1.35, el: 60, az: -15, sky: '#BCDDF1', hemi: 0.5, exp: 1.0 },
  { t: 0.68, name: 'Abend', sun: '#FFB26E', i: 1.15, el: 14, az: 62, sky: '#F1C09C', hemi: 0.34, exp: 1.0 },
  { t: 0.8, name: 'Dämmerung', sun: '#FF8456', i: 0.45, el: 4, az: 76, sky: '#7A6592', hemi: 0.26, exp: 1.02 },
  { t: 1.0, name: 'Nacht', sun: '#9FB6FF', i: 0.3, el: 48, az: 130, sky: '#141A38', hemi: 0.18, exp: 1.18 }
];
/* Tageszeit aus dem Fortschritt der Insel (0 bis 1): Morgen, zur Mitte hin Mittag, im letzten Viertel Abend, mit den letzten Kacheln Dämmerung.
   Die Nacht kommt erst mit dem Ende der Insel, so wie es die Kachelanzeige mit dem Mond zeigt. */
const dayOf = p =>
  p < 0.35 ? 0.06 + (0.29 * p) / 0.35 : p < 0.75 ? 0.35 + (0.33 * (p - 0.35)) / 0.4 : 0.68 + (0.1 * (Math.min(1, p) - 0.75)) / 0.25;
const cA = new THREE.Color(),
  cB = new THREE.Color();
const smooth = (a, b, v) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
function applyDay(u) {
  let a, b, k;
  if (u >= 1) {
    a = KEYS[4];
    b = KEYS[0];
    k = Math.min(1, (u - 1) / 0.12);
  } else {
    let i = 0;
    while (i < KEYS.length - 2 && u > KEYS[i + 1].t) i++;
    a = KEYS[i];
    b = KEYS[i + 1];
    k = (u - a.t) / (b.t - a.t);
  }
  const mix = (x, y) => x + (y - x) * k;
  sun.color.copy(cA.set(a.sun)).lerp(cB.set(b.sun), k);
  // auf Schnee wirkt das Orange des Abends schnell sandig: im Winter bleibt das Licht heller und nur zart gefärbt
  if (lookNow.snow > 0.01) sun.color.lerp(cB.setRGB(1, 0.95, 0.93), 0.6 * lookNow.snow);
  sun.color.r *= moodNow.sun[0];
  sun.color.g *= moodNow.sun[1];
  sun.color.b *= moodNow.sun[2];
  sun.intensity = mix(a.i, b.i) * wxSun * (1 - 0.3 * gale);
  const el = (mix(a.el, b.el) * Math.PI) / 180,
    az = (mix(a.az, b.az) * Math.PI) / 180;
  sun.position.set(Math.cos(el) * Math.sin(az) * 24, Math.sin(el) * 24, Math.cos(el) * Math.cos(az) * 24);
  scene.background.copy(cA.set(a.sky)).lerp(cB.set(b.sky), k);
  scene.background.r *= moodNow.sky[0];
  scene.background.g *= moodNow.sky[1];
  scene.background.b *= moodNow.sky[2];
  if (gale > 0.01) {
    // Sturm: der Himmel verliert sein Blau und wird bleigrau
    const bg = scene.background,
      grey = bg.r * 0.3 + bg.g * 0.45 + bg.b * 0.25,
      gk = 0.75 * gale;
    bg.r += (grey - bg.r) * gk;
    bg.g += (grey - bg.g) * gk;
    bg.b += (grey * 1.06 - bg.b) * gk;
    bg.multiplyScalar(1 - 0.34 * gale);
  }
  scene.background.r *= wxSky[0];
  scene.background.g *= wxSky[1];
  scene.background.b *= wxSky[2];
  scene.fog.color.copy(scene.background);
  hemi.color.copy(scene.background);
  hemi.intensity = mix(a.hemi, b.hemi) * moodNow.hemi;
  renderer.toneMappingExposure = mix(a.exp, b.exp) * (1 - 0.14 * wx.rain) * (1 - 0.1 * gale);
  const n = u >= 1 ? 1 - smooth(0.3, 1, k) : smooth(0.7, 0.9, u);
  nightK = n;
  winMat.emissiveIntensity = n * 2.4;
  for (const l of LIGHTS) l.intensity = l.userData.free ? 0 : n * 1.5;
  stars.material.opacity = n * 0.9;
  flies.p.material.opacity = n;
  M.cloud.color.setScalar((1 - n * 0.55) * (1 - 0.2 * wx.rain) * (1 - 0.5 * gale));
}
/* ---------- Welten: die Insel und die kleine Vorschau teilen sich Formen und Materialien ---------- */
/* Geräteklasse: kleine und Touch-Geräte bekommen sparsamere Formen und weniger Kleinteile */
const small = matchMedia('(max-width:820px),(pointer:coarse)').matches;
const HI = !small,
  DENS = small ? 0.55 : 1,
  WSTEP = small ? 0.046 : 0.036;
/* Wind: Halme, Gräser und Tannen wiegen sich; die Bewegung rechnet die Grafikkarte */
const windU = { value: 0 },
  windAmp = { value: 1 }; // wie stark der Wind an Halmen und Wipfeln zerrt; die Stürmische Insel dreht ihn auf
function addSway(material, code, id) {
  material.onBeforeCompile = sh => {
    sh.uniforms.uTime = windU;
    sh.uniforms.uWindAmp = windAmp;
    sh.vertexShader =
      'uniform float uTime;\nuniform float uWindAmp;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n#ifdef USE_INSTANCING\n  float swP = uTime * 1.6 + instanceMatrix[3].x * 2.3 + instanceMatrix[3].z * 1.7;\n' +
          code +
          // Böen: eine Welle zieht langsam über die Insel und lässt Halme und Wipfel stärker ausschlagen
          '\n  swA *= 0.6 + 1.5 * smoothstep(0.1, 1.0, sin(uTime * 0.45 - instanceMatrix[3].x * 0.55 - instanceMatrix[3].z * 0.35)) * uWindAmp;' +
          '\n  transformed.x += sin(swP) * swA;\n  transformed.z += cos(swP * 0.8) * swA * 0.6;\n#endif'
      );
  };
  material.customProgramCacheKey = () => 'sway-' + id;
}
M.sway = M.plain.clone();
addSway(M.sway, '  float swA = (position.y + 0.09) * 0.2;', 'blade');
addSway(M.needle, '  float swA = instanceMatrix[3].y * 0.04 / max(length(instanceMatrix[0].xyz), 0.001);', 'tree');
/* ---------- Jahreszeiten im Material: Schnee liegt auf allem, was nach oben zeigt, Laub färbt sich Baum für Baum, im Frühling blühen die Kronen.
   Der Wechsel läuft als Welle vom Inselmittelpunkt nach außen. Alles rechnet die Grafikkarte, es kostet keine zusätzlichen Zeichenaufrufe. ---------- */
const SEA = {
  old: { value: new THREE.Vector4() },
  now: { value: new THREE.Vector4() },
  front: { value: new THREE.Vector3(0, 0, 1e4) },
  on: { value: 0 }
}; // x Schnee, y Herbst, z Frühling, w Sommer
function addSeason(material, kind) {
  const prev = material.onBeforeCompile,
    prevKey = material.customProgramCacheKey ? material.customProgramCacheKey() : '';
  material.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.uniforms.uSeaOld = SEA.old;
    sh.uniforms.uSeaNow = SEA.now;
    sh.uniforms.uSeaF = SEA.front;
    sh.uniforms.uSeaK = { value: kind };
    sh.uniforms.uSeaOn = SEA.on;
    sh.vertexShader =
      'varying vec3 vSeaP;\nvarying float vSeaS;\n' +
      sh.vertexShader.replace(
        '#include <worldpos_vertex>',
        `
  vec4 seaP = vec4(transformed, 1.0); float seaS = 0.5;
#ifdef USE_INSTANCING
  seaP = instanceMatrix * seaP;
  vec4 seaO = modelMatrix * vec4(instanceMatrix[3].xyz, 1.0);
  seaS = fract(sin(dot(floor(seaO.xz * 2.6), vec2(12.9898, 78.233))) * 43758.5453);
#endif
  vSeaP = (modelMatrix * seaP).xyz; vSeaS = seaS;
#include <worldpos_vertex>`
      );
    sh.fragmentShader =
      'uniform vec4 uSeaOld;\nuniform vec4 uSeaNow;\nuniform vec3 uSeaF;\nuniform float uSeaK;\nuniform float uSeaOn;\nvarying vec3 vSeaP;\nvarying float vSeaS;\n' +
      sh.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
  if (uSeaOn > 0.5) { // ohne Jahreszeit kostet das Material nichts extra
    float seaD = distance(vSeaP.xz, uSeaF.xy) + sin(vSeaP.x * 5.0 + vSeaP.z * 3.7) * 0.14;
    vec4 sea = mix(uSeaOld, uSeaNow, 1.0 - smoothstep(uSeaF.z - 1.2, uSeaF.z, seaD));
    vec3 c0 = diffuseColor.rgb; float lum = dot(c0, vec3(0.3, 0.59, 0.11));
    float up = dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
    float dots = step(0.5, fract(sin(dot(floor(vSeaP * 34.0), vec3(12.9, 78.2, 37.7))) * 43758.5));
    if (uSeaK < 0.5) { /* Häuser, Holz, Fels: nur Schnee */ }
    else if (uSeaK < 1.5) { // Laubkronen
      vec3 au = vSeaS < 0.38 ? vec3(0.95, 0.7, 0.16) : vSeaS < 0.74 ? vec3(0.88, 0.43, 0.12) : vec3(0.7, 0.2, 0.13);
      float leafy = clamp((c0.g - max(c0.r, c0.b)) * 9.0, 0.0, 1.0); // nur Grünes ist Laub: Schafe, Früchte und Laternen aus demselben Material bleiben, wie sie sind
      c0 = mix(c0, au * (0.5 + lum * 1.1), sea.y * 0.94 * leafy);
      vec3 bl = vSeaS < 0.4 ? vec3(1.0, 0.7, 0.82) : vSeaS < 0.62 ? vec3(1.0, 0.97, 0.95) : c0 * vec3(0.9, 1.14, 0.84);
      c0 = mix(c0, mix(c0 * vec3(0.92, 1.12, 0.86), bl, vSeaS < 0.62 ? 0.35 + 0.6 * dots : 1.0), sea.z * leafy);
      c0 = mix(c0, c0 * vec3(0.9, 0.98, 0.8), sea.w * leafy);
    } else if (uSeaK < 2.5) { // Nadelbäume bleiben grün
      c0 = mix(c0, c0 * vec3(1.02, 0.93, 0.78), sea.y); c0 = mix(c0, c0 * vec3(0.95, 1.1, 0.92), sea.z);
    } else if (uSeaK < 3.5) { // Grasnarbe
      c0 = mix(c0, vec3(0.78, 0.63, 0.25) * (0.55 + lum * 0.95), sea.y * 0.62); c0 = mix(c0, c0 * vec3(0.9, 1.12, 0.88), sea.z); c0 = mix(c0, c0 * vec3(1.14, 1.04, 0.72), sea.w);
    } else if (uSeaK < 4.5) { // Halme, Blumen, Korn: verschwinden im Winter fast unter dem Schnee
      c0 = mix(c0, c0 * vec3(1.28, 0.98, 0.58), sea.y); c0 = mix(c0, c0 * vec3(0.95, 1.1, 0.95), sea.z); c0 = mix(c0, c0 * vec3(1.12, 1.04, 0.8), sea.w);
      c0 = mix(c0, vec3(0.93, 0.96, 1.0), sea.x * 0.82);
    }
    float lo = uSeaK > 4.5 ? 0.02 : uSeaK > 1.5 && uSeaK < 2.5 ? 0.2 : uSeaK > 0.5 && uSeaK < 1.5 ? 0.12 : 0.32;
    float snow = uSeaK > 3.5 && uSeaK < 4.5 ? 0.0 : smoothstep(lo, lo + (uSeaK > 1.5 && uSeaK < 2.5 ? 0.6 : 0.4), up) * sea.x * (uSeaK > 1.5 && uSeaK < 2.5 ? 0.82 : 1.0);
    diffuseColor.rgb = mix(c0, vec3(0.95, 0.975, 1.0), snow);
  }`
      );
  };
  material.customProgramCacheKey = () => 'sea-' + prevKey; // die Art steckt in einer Uniform: Materialien gleicher Bauart teilen sich ein Programm
}
{
  const kinds = { blob: 1, needle: 2, cap: 3, sway: 4, peak: 5, rockFacet: 5, stone: 5 },
    skip = { cloud: 1, waterBody: 1, sail: 1, lily: 1, ao: 1, soil: 1, under: 1, rockUnder: 1 };
  for (const k in M) if (M[k].isMeshStandardMaterial && !skip[k]) addSeason(M[k], kinds[k] || 0);
}
/* Bilder fürs Tagebuch, für Aufträge und die Einladung zeigen die Landschaft immer ohne Jahreszeit, sonst bliebe etwa ein Winterbild im Zwischenspeicher */
function seaPlain() {
  const o = SEA.old.value.clone(),
    n = SEA.now.value.clone(),
    f = SEA.front.value.clone(),
    on = SEA.on.value;
  SEA.old.value.set(0, 0, 0, 0);
  SEA.now.value.set(0, 0, 0, 0);
  SEA.front.value.z = 1e4;
  SEA.on.value = 0;
  return () => {
    SEA.old.value.copy(o);
    SEA.now.value.copy(n);
    SEA.front.value.copy(f);
    SEA.on.value = on;
  };
}
const plainly =
  f =>
  (...a) => {
    const back = seaPlain();
    try {
      return f(...a);
    } finally {
      back();
    }
  };
/* ---------- Welten: Insel, Vorschau und Vorschaubilder teilen sich Formen und Materialien ---------- */
/* weiche Kontaktschatten unter Bäumen und Häusern */
function radialCanvas(n, stops) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = n;
  const c = cv.getContext('2d'),
    g = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  for (const [o, col0] of stops) g.addColorStop(o, col0);
  c.fillStyle = g;
  c.fillRect(0, 0, n, n);
  return new THREE.CanvasTexture(cv);
}
M.ao = new THREE.MeshBasicMaterial({
  color: '#16220F',
  transparent: true,
  opacity: 0.4,
  alphaMap: radialCanvas(64, [
    [0, '#ffffff'],
    [0.5, '#9a9a9a'],
    [1, '#000000']
  ]),
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -2,
  polygonOffsetUnits: -2
});
const G_ = {
  ao: new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2),
  trunk: new THREE.CylinderGeometry(0.02, 0.036, 0.2, HI ? 8 : 6, 1, true),
  cone: new THREE.ConeGeometry(1, 1, HI ? 12 : 8, 1),
  blob: jitter(new THREE.SphereGeometry(1, HI ? 12 : 9, HI ? 8 : 6), 0.12, 4),
  rock: jitter(new THREE.IcosahedronGeometry(0.1, 1), 0.035, 5),
  tuft: new THREE.ConeGeometry(0.009, 0.09, 3, 1, true),
  flower: new THREE.SphereGeometry(0.016, 6, 4),
  wheat: new THREE.CylinderGeometry(0.004, 0.007, 0.15, 3, 1, true),
  ridge: new THREE.BoxGeometry(1, 0.016, 0.06),
  lily: new THREE.CylinderGeometry(1, 1, 0.005, 12, 1, false, 0.4, TAU - 0.8),
  reed: new THREE.CylinderGeometry(0.005, 0.008, 0.18, 5),
  cat: new THREE.CylinderGeometry(0.011, 0.011, 0.045, 8),
  stone: new THREE.CylinderGeometry(0.03, 0.034, 0.01, 8),
  mcap: new THREE.SphereGeometry(0.02, 10, 6, 0, TAU, 0, 1.6),
  mstem: new THREE.CylinderGeometry(0.006, 0.008, 0.024, 6),
  under: jitter(new THREE.CylinderGeometry(R * 0.93, R * 0.22, 1, 12, 6), 0.1, 7, 0.49),
  soilLow: new THREE.CylinderGeometry(R * 0.96, R * 0.93, 0.32, 6),
  box: new THREE.BoxGeometry(1, 1, 1)
};
const BOXMAT = {
  plain: M.plain,
  stream: M.stream,
  win: winMat,
  wall: M.wall,
  wall2: M.wall2,
  timber: M.timber,
  wood: M.wood,
  woodLight: M.woodLight,
  roofA: M.roofA,
  roofB: M.roofB,
  roofC: M.roofC,
  slate: M.slate,
  brick: M.brick,
  plinth: M.plinth
};
const BOXCAP = { plain: 9000, timber: 6000, win: 1600, woodLight: 4000, wood: 2500, plinth: 2500 };
function makeWorld(targetScene, k, main) {
  const root = new THREE.Group();
  targetScene.add(root);
  const w = { main, root, groups: [] };
  const P = (geo, material, cap, cast) => {
    const p = new Pool(geo, material, Math.max(4, Math.ceil(cap * k)), main && cast !== false);
    root.add(p.im);
    return p;
  };
  w.L = {
    trunk: P(G_.trunk, M.bark, 1500),
    cone: P(G_.cone, M.needle, 6800),
    blob: P(G_.blob, M.blob, 5600),
    rock: P(G_.rock, M.rockFacet, 3400),
    ao: P(G_.ao, M.ao, 2800, false),
    tuft: P(G_.tuft, M.sway, 20000, false),
    flower: P(G_.flower, M.sway, 9000, false),
    wheat: P(G_.wheat, M.sway, 27000, false),
    ridge: P(G_.ridge, M.plain, 720, false),
    reed: P(G_.reed, M.sway, 3200, false),
    cat: P(G_.cat, M.sway, 520, false),
    stone: P(G_.stone, M.rockFacet, 1600, false),
    mcap: P(G_.mcap, M.plain, 520, false),
    mstem: P(G_.mstem, M.plain, 520, false),
    capLow: P(capLow, M.cap, 128),
    capBevel: P(capBevel, M.cap, 128),
    soil: P(soilGeo, M.soil, 128),
    soilLow: P(G_.soilLow, M.soil, 96),
    lily: P(G_.lily, M.lily, 420, false),
    under: P(G_.under, M.under, 128),
    waterTop: P(waterTopGeo, waterMat, 96, false),
    waterBody: P(waterBodyGeo, M.waterBody, 96)
  };
  w.BOX = {};
  for (const key in BOXMAT) w.BOX[key] = P(G_.box, BOXMAT[key], BOXCAP[key] || 1600);
  w.pools = [...Object.values(w.L), ...Object.values(w.BOX)];
  return w;
}
function useWorld(w) {
  W = w;
  L = w.L;
  BOX = w.BOX;
}
function clearWorld(w) {
  for (const p of w.pools) {
    p.im.count = 0;
    p.lo = Infinity;
    p.hi = 0;
  }
  for (const g of w.groups) {
    w.root.remove(g);
    g.traverse(o => {
      if (o.geometry) o.geometry.dispose();
    });
  }
  w.groups = [];
}
function flush(w) {
  for (const p of w.pools)
    if (p.hi > p.lo) {
      const m = p.im.instanceMatrix;
      m.updateRange.offset = p.lo * 16;
      m.updateRange.count = (p.hi - p.lo) * 16;
      m.needsUpdate = true;
      if (p.cDirty) {
        const c = p.im.instanceColor;
        c.updateRange.offset = p.lo * 3;
        c.updateRange.count = (p.hi - p.lo) * 3;
        c.needsUpdate = true;
        p.cDirty = false;
      }
      p.lo = Infinity;
      p.hi = 0;
    }
}
/* ---------- Kachel-Varianten: jede Landschaft hat mehrere Gesichter, der Seed der Kachel wählt eines ---------- */
const BASE = Object.assign({}, BUILD);
const turn = (x, z, a) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
const at = (S, x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(S);
function scatter(cx, cz, rand, rocks, bushes, hue) {
  for (let i = 0; i < rocks; i++) {
    const [x, z] = randHex(rand, 0.86);
    rockAt(cx + x, 0, cz + z, 0.45 + rand() * 0.7, rand);
  }
  for (let i = 0; i < bushes; i++) {
    const [x, z] = randHex(rand, 0.88);
    bush(cx + x, 0, cz + z, 0.7 + rand() * 0.6, rand, hue);
  }
}
function shrooms(cx, cz, rand, n) {
  for (let i = 0; i < n; i++) {
    const [x, z] = randHex(rand, 0.88),
      s = 0.7 + rand() * 0.7;
    L.mstem.push({ m: m4(cx + x, 0.012 * s, cz + z, s, s, s) });
    L.mcap.push({ m: m4(cx + x, 0.024 * s, cz + z, s, s, s), c: col(rand() < 0.6 ? '#C8402F' : '#D9A25A') });
  }
}
function birch(x, z, s, rand) {
  L.ao.push({ m: m4(x, 0.006, z, 0.14 * s, 1, 0.14 * s) });
  L.trunk.push({
    m: m4(x, 0.2 * s, z, s * 0.7, s * 2, s * 0.7, rand() * TAU, (rand() - 0.5) * 0.1, (rand() - 0.5) * 0.1),
    c: shade('#ECE7DB', rand, 0.08)
  });
  const hue = 0.2 + rand() * 0.05,
    n = 5 + Math.floor(rand() * 3);
  for (let i = 0; i < n; i++) {
    const a = rand() * TAU,
      d = (i ? 0.04 + rand() * 0.05 : 0) * s,
      r = (0.055 + rand() * 0.035) * s;
    L.blob.push({
      m: m4(x + Math.cos(a) * d, (0.36 + rand() * 0.16) * s, z + Math.sin(a) * d, r, r * (0.95 + rand() * 0.3), r, rand() * TAU),
      c: new THREE.Color().setHSL(hue, 0.55, 0.3 + rand() * 0.1)
    });
  }
}
function beehives(P, x, z, rot) {
  const H = P.clone().multiply(m4(x, 0, z, 1, 1, 1, rot)),
    tones = ['#E9C46A', '#8FB8D8', '#F3EEE2'];
  for (let i = 0; i < 3; i++) {
    const bx = -0.085 + i * 0.085;
    for (const lx of [-0.02, 0.02]) part('wood', H, bx + lx, 0.012, 0, 0.01, 0.024, 0.05);
    part('plain', H, bx, 0.058, 0, 0.06, 0.07, 0.06, 0, 0, 0, col(tones[i]));
    part('plain', H, bx, 0.036, 0.031, 0.026, 0.008, 0.004, 0, 0, 0, col('#3A2E24'));
    part('wood', H, bx, 0.099, 0, 0.074, 0.012, 0.074);
  }
}
function crates(P, x, z, rot, rand, tones) {
  const S = P.clone().multiply(m4(x, 0, z, 1, 1, 1, rot));
  for (let i = 0; i < 2; i++) {
    const bx = i * 0.1;
    part('woodLight', S, bx, 0.025, 0, 0.085, 0.05, 0.065, i * 0.3);
    for (let k = 0; k < 4; k++) {
      const v = at(S, bx + ((k % 2) - 0.5) * 0.034, 0.056, (k < 2 ? -1 : 1) * 0.014);
      L.blob.push({ m: m4(v.x, v.y, v.z, 0.016, 0.014, 0.016), c: shade(tones[i % tones.length], rand, 0.15) });
    }
  }
}
function hayBales(g, rand, n) {
  for (let i = 0; i < n; i++) {
    const [x, z] = randHex(rand, 0.6),
      b = add(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 18), M.hay, x, 0.075, z, g);
    b.rotation.set(0, rand() * 3, Math.PI / 2);
  }
}
/* Felder: Reihen in einer von drei Richtungen, vier Feldfrüchte */
function field(g, P, cx, cz, rand, crop) {
  const a = (Math.floor(rand() * 3) * Math.PI) / 3,
    gap = { wheat: 0.105, lavender: 0.14, veg: 0.15, sun: 0.15 }[crop];
  const soil = { wheat: '#9C7836', lavender: '#6F8F52', veg: '#7A5A36', sun: '#8A6A3A' }[crop];
  let row = 0;
  for (let zi = -0.84; zi <= 0.85; zi += gap, row++) {
    const half = (Math.abs(zi) <= 0.5 ? A : (A * (1 - Math.abs(zi))) / 0.5) * 0.93;
    if (half < 0.08) continue;
    const [rx, rz] = turn(0, zi, a);
    L.ridge.push({ m: m4(cx + rx, 0.008, cz + rz, half * 2, 1, crop === 'wheat' ? 1 : 1.5, a), c: shade(soil, rand, 0.14) });
    const step = crop === 'wheat' ? WSTEP : crop === 'lavender' ? WSTEP * 0.85 : 0.09;
    let k = 0;
    for (let x = -half + 0.04; x < half - 0.03; x += step, k++) {
      const [px, pz] = turn(x + (rand() - 0.5) * 0.02, zi + (rand() - 0.5) * 0.03, a),
        X = cx + px,
        Z = cz + pz;
      if (crop === 'wheat') {
        const h = 0.8 + rand() * 0.5;
        L.wheat.push({
          m: m4(X, 0.075 * h, Z, 1, h, 1, rand() * 3, (rand() - 0.5) * 0.3, (rand() - 0.5) * 0.3),
          c: shade('#E3BE55', rand, 0.3)
        });
      } else if (crop === 'lavender') {
        const h = 0.5 + rand() * 0.25;
        L.wheat.push({
          m: m4(X, 0.016 + 0.075 * h, Z, 1.6, h, 1.6, rand() * 3, (rand() - 0.5) * 0.5, (rand() - 0.5) * 0.5),
          c: shade('#7E9A5A', rand, 0.25)
        });
        if (k % 2 === 0)
          L.flower.push({ m: m4(X, 0.02 + 0.15 * h, Z, 1.1, 1.5, 1.1), c: shade(rand() < 0.75 ? '#9A78D8' : '#B79BF0', rand, 0.2) });
      } else if (crop === 'veg') {
        const kind = row % 3;
        if (kind === 0) {
          const r = 0.024 + rand() * 0.01;
          L.blob.push({
            m: m4(X, 0.016 + r * 0.7, Z, r, r * 0.8, r, rand() * TAU),
            c: new THREE.Color().setHSL(0.27 + rand() * 0.08, 0.5, 0.33 + rand() * 0.1)
          });
        } else if (kind === 1) {
          if (k % 2 === 0) {
            const r = 0.026 + rand() * 0.012;
            L.blob.push({ m: m4(X, 0.016 + r * 0.6, Z, r, r * 0.72, r, rand() * TAU), c: shade('#E0802E', rand, 0.2) });
          } else
            for (let t = 0; t < 2; t++)
              L.tuft.push({
                m: m4(
                  X + (rand() - 0.5) * 0.03,
                  0.04,
                  Z + (rand() - 0.5) * 0.03,
                  1.5,
                  0.7,
                  1.5,
                  rand() * TAU,
                  (rand() - 0.5) * 0.9,
                  (rand() - 0.5) * 0.9
                ),
                c: shade('#4F8F40', rand, 0.3)
              });
        } else
          for (let t = 0; t < 3; t++)
            L.tuft.push({
              m: m4(
                X + (rand() - 0.5) * 0.02,
                0.05,
                Z + (rand() - 0.5) * 0.02,
                1.1,
                1.1 + rand() * 0.5,
                1.1,
                rand() * TAU,
                (rand() - 0.5) * 0.4,
                (rand() - 0.5) * 0.4
              ),
              c: shade('#6FAE4E', rand, 0.3)
            });
      } else {
        const h = 0.95 + rand() * 0.4;
        L.reed.push({
          m: m4(X, 0.016 + 0.09 * h, Z, 1.1, h, 1.1, 0, (rand() - 0.5) * 0.12, (rand() - 0.5) * 0.12),
          c: shade('#5E9A44', rand, 0.2)
        });
        L.tuft.push({ m: m4(X, 0.016 + 0.08 * h, Z, 2.2, 0.5, 2.2, rand() * TAU, 1.2, 0), c: shade('#5E9A44', rand, 0.2) });
        L.flower.push({ m: m4(X, 0.02 + 0.18 * h, Z, 2.4, 1.1, 2.4), c: shade('#F4C430', rand, 0.12) });
        L.flower.push({ m: m4(X, 0.03 + 0.18 * h, Z, 1.15, 0.9, 1.15), c: col('#5A3B1E') });
      }
    }
  }
  const [f1x, f1z] = turn(-A * 0.9, -0.42, a),
    [f2x, f2z] = turn(-A * 0.9, 0.42, a);
  fence(P, f1x, f1z, f2x, f2z);
  if (crop === 'wheat') {
    hayBales(g, rand, 2 + Math.floor(rand() * 3));
    flowers(cx, cz, rand, 9, ['#D8362C', '#5B7FD6'], 0.135, 0.8);
  } else if (crop === 'lavender') {
    const [x, z] = turn(A * 0.62, 0, a + Math.PI / 2);
    beehives(P, x, z, rand() * TAU);
  } else if (crop === 'veg') {
    const [x, z] = turn(A * 0.66, 0.1, a);
    crates(P, x, z, rand() * TAU, rand, ['#E0802E', '#C8402F', '#7FB24A']);
  }
}
function villageEnd(cx, cz, rand, clear, plaza) {
  for (let i = 0; i < 7; i++) {
    const [x, z] = randHex(rand, 0.84);
    if (clear.some(c => Math.hypot(x - c[0], z - c[1]) < c[2] + 0.1) || Math.hypot(x - plaza[0], z - plaza[1]) < plaza[2] + 0.04) continue;
    leafTree(cx + x, cz + z, 0.8 + rand() * 0.5, rand);
  }
  clear.push(plaza);
  tufts(cx, cz, rand, 70, '#64A349', clear);
  flowers(cx, cz, rand, 14, ['#FFFFFF', '#FFD84D']);
  W.main && claimLight(cx, cz);
}
/* ---------- VARIANTS: die Gesichter jeder Landschaft; der Seed der Kachel wählt eines ---------- */
const VARIANTS = {
  wald: [
    [0.3, (g, P, cx, cz, rand, opt) => BASE.wald(g, P, cx, cz, rand, opt)],
    [
      0.26,
      (g, P, cx, cz, rand) => {
        // Mischwald
        W.main && addFlies(cx, cz, rand);
        for (let i = 0; i < 8; i++) {
          const [x, z] = randHex(rand, 0.86);
          pine(cx + x, 0, cz + z, 0.8 + rand() * 0.7, rand);
        }
        for (let i = 0; i < 6; i++) {
          const [x, z] = randHex(rand, 0.8);
          leafTree(cx + x, cz + z, 1.15 + rand() * 0.65, rand);
        }
        scatter(cx, cz, rand, 3, 8, 0.3);
        shrooms(cx, cz, rand, 6);
        tufts(cx, cz, rand, 65, '#4F8F40');
      }
    ],
    [
      0.22,
      (g, P, cx, cz, rand) => {
        // Lichtung mit Feuerstelle
        W.main && addFlies(cx, cz, rand);
        for (let i = 0, n = 0; i < 40 && n < 12; i++) {
          const [x, z] = randHex(rand, 0.88);
          if (Math.hypot(x, z) < 0.46) continue;
          pine(cx + x, 0, cz + z, 0.85 + rand() * 0.7, rand);
          n++;
        }
        for (let k = 0; k < 8; k++)
          rockAt(cx + Math.cos(k * 0.785) * 0.085, 0, cz + Math.sin(k * 0.785) * 0.085, 0.28 + rand() * 0.1, rand, 0.62);
        part('timber', P, 0, 0.022, 0, 0.11, 0.022, 0.024, 0.5, 0, 0.25);
        part('timber', P, 0, 0.022, 0, 0.11, 0.022, 0.024, 2.1, 0, 0.25);
        L.flower.push({ m: m4(cx, 0.03, cz, 1.6, 1.2, 1.6), c: col('#F2A23C') });
        W.main && addGlow(new THREE.Vector3(cx, 0.07, cz));
        for (const a of [0.9, 3.4]) part('wood', P, Math.sin(a) * 0.24, 0.028, Math.cos(a) * 0.24, 0.2, 0.045, 0.05, a + Math.PI / 2);
        const [sx, sz] = turn(0.3, 0, 5.2);
        add(new THREE.CylinderGeometry(0.04, 0.05, 0.05, 10), M.woodLight, sx, 0.025, sz, g);
        scatter(cx, cz, rand, 2, 4, 0.31);
        shrooms(cx, cz, rand, 10);
        tufts(cx, cz, rand, 55, '#4F8F40', [[0, 0, 0.14]]);
        flowers(cx, cz, rand, 12, ['#FFFFFF', '#B79BF0'], 0.04, 0.4);
      }
    ],
    [
      0.22,
      (g, P, cx, cz, rand) => {
        // Birkenhain
        W.main && addFlies(cx, cz, rand);
        for (let i = 0; i < 11; i++) {
          const [x, z] = randHex(rand, 0.84);
          birch(cx + x, cz + z, 1.05 + rand() * 0.55, rand);
        }
        for (let i = 0; i < 3; i++) {
          const [x, z] = randHex(rand, 0.86);
          pine(cx + x, 0, cz + z, 0.6 + rand() * 0.35, rand);
        }
        scatter(cx, cz, rand, 4, 6, 0.26);
        shrooms(cx, cz, rand, 5);
        tufts(cx, cz, rand, 75, '#63A047');
        flowers(cx, cz, rand, 18, ['#FFFFFF', '#FFD84D']);
      }
    ]
  ],
  wiese: [
    [0.28, (g, P, cx, cz, rand, opt) => BASE.wiese(g, P, cx, cz, rand, opt)],
    [
      0.26,
      (g, P, cx, cz, rand) => {
        // Blumenwiese mit Bienenstöcken
        tufts(cx, cz, rand, 85, '#5FA045');
        // Schmetterlinge: je zwei kleine Flügel
        for (let k = 0; k < 3; k++) {
          const [bx, bz] = randHex(rand, 0.45),
            tone = col(['#FFFFFF', '#FFD84D', '#F59AC0'][k]);
          moving({ kind: 'flutter' }, () => {
            for (const side of [-0.012, 0.012]) L.blob.push({ m: m4(cx + bx + side, 0.1, cz + bz, 0.011, 0.003, 0.009), c: tone });
          });
        }
        for (const tones of [
          ['#F25C5C', '#F59AC0'],
          ['#FFD84D', '#FFFFFF'],
          ['#B79BF0', '#7FA6F0'],
          ['#FFFFFF', '#F59AC0']
        ]) {
          const [px, pz] = randHex(rand, 0.6);
          for (let i = 0; i < 30; i++) {
            const d = Math.sqrt(rand()) * 0.3,
              an = rand() * TAU,
              x = px + Math.cos(an) * d,
              z = pz + Math.sin(an) * d;
            if (inHex(x, z, 0.9)) L.flower.push({ m: m4(cx + x, 0.04, cz + z, 1, 1, 1), c: col(tones[Math.floor(rand() * 2)]) });
          }
        }
        const [hx, hz] = randHex(rand, 0.5);
        beehives(P, hx, hz, rand() * TAU);
        const [tx, tz] = randHex(rand, 0.7);
        leafTree(cx + tx, cz + tz, 1.1 + rand() * 0.5, rand);
        scatter(cx, cz, rand, 2, 4, 0.28);
      }
    ],
    [
      0.26,
      (g, P, cx, cz, rand) => {
        // Obstwiese: kleine Bäume in Reih und Glied auf gemähter Wiese, damit sie nicht nach Wald aussieht
        tufts(cx, cz, rand, 45, '#7DB957');
        const a0 = rand() * TAU,
          red = rand() < 0.6,
          fruit = red ? '#D8362C' : '#F2C94C',
          spots = [];
        for (let row = -1; row <= 1; row++)
          for (let k = 0; k < (row ? 2 : 3); k++) spots.push(turn((k - (row ? 0.5 : 1)) * 0.46, row * 0.4, a0));
        const skip = Math.floor(rand() * spots.length); // eine Lücke in der Reihe: dort stehen Leiter und Kisten
        spots.forEach(([tx, tz], n) => {
          const x = cx + tx,
            z = cz + tz;
          if (n === skip) {
            crates(P, tx, tz, rand() * TAU, rand, [fruit]);
            return;
          }
          const s = 0.6 + rand() * 0.1;
          L.ao.push({ m: m4(x, 0.006, z, 0.16, 1, 0.16) });
          leafTree(x, z, s, rand);
          for (let k = 0; k < 7; k++) {
            const b = rand() * TAU,
              r = (0.09 + rand() * 0.06) * s;
            L.blob.push({
              m: m4(x + Math.cos(b) * r, (0.2 + rand() * 0.16) * s, z + Math.sin(b) * r, 0.016, 0.016, 0.016),
              c: shade(fruit, rand, 0.15)
            });
          }
          for (let k = 0; k < 2; k++) {
            const b = rand() * TAU,
              r = 0.05 + rand() * 0.07;
            L.flower.push({ m: m4(x + Math.cos(b) * r, 0.014, z + Math.sin(b) * r, 0.8, 0.8, 0.8), c: col(fruit) });
          }
        });
        const [lx, lz] = spots[(skip + 1) % spots.length],
          LP = P.clone().multiply(m4(lx + 0.1, 0, lz + 0.02, 1, 1, 1, rand() * TAU, 0, 0.32)); // Leiter am Nachbarbaum
        for (const sx of [-0.022, 0.022]) part('woodLight', LP, sx, 0.11, 0, 0.008, 0.22, 0.008);
        for (let k = 0; k < 5; k++) part('woodLight', LP, 0, 0.03 + k * 0.042, 0, 0.044, 0.006, 0.006);
        const [f1x, f1z] = turn(-0.44, 0.62, a0),
          [f2x, f2z] = turn(0.44, 0.62, a0);
        fence(P, f1x, f1z, f2x, f2z);
        flowers(cx, cz, rand, 34, ['#FFFFFF', '#FFFFFF', '#FFD84D']);
        scatter(cx, cz, rand, 1, 1, 0.28);
      }
    ],
    [
      0.2,
      (g, P, cx, cz, rand) => {
        // Steinkreis
        tufts(cx, cz, rand, 95, '#5FA045', [[0, 0, 0.1]]);
        const a0 = rand() * TAU,
          n = 7 + Math.floor(rand() * 2);
        for (let i = 0; i < n; i++) {
          const an = a0 + (i * TAU) / n,
            x = cx + Math.sin(an) * 0.42,
            z = cz + Math.cos(an) * 0.42,
            h = 1.5 + rand() * 1.0,
            tone = 0.56 + rand() * 0.1;
          L.ao.push({ m: m4(x, 0.006, z, 0.09, 1, 0.09) });
          L.rock.push({
            m: m4(x, h * 0.085, z, 0.55 + rand() * 0.15, h, 0.36 + rand() * 0.1, an, (rand() - 0.5) * 0.16, (rand() - 0.5) * 0.16),
            c: new THREE.Color(tone, tone * 1.02, tone * 0.98)
          });
        }
        L.rock.push({ m: m4(cx, 0.02, cz, 1.0, 0.4, 0.75, rand() * 3), c: new THREE.Color(0.6, 0.61, 0.59) });
        flowers(cx, cz, rand, 45, ['#FFFFFF', '#B79BF0', '#FFD84D']);
        const [tx, tz] = turn(0.72, 0, rand() * TAU);
        leafTree(cx + tx, cz + tz, 1 + rand() * 0.4, rand);
        scatter(cx, cz, rand, 4, 3, 0.28);
      }
    ]
  ],
  feld: [
    [0.26, (g, P, cx, cz, rand, opt) => BASE.feld(g, P, cx, cz, rand, opt)],
    [0.2, (g, P, cx, cz, rand) => field(g, P, cx, cz, rand, 'wheat')],
    [0.2, (g, P, cx, cz, rand) => field(g, P, cx, cz, rand, 'lavender')],
    [0.2, (g, P, cx, cz, rand) => field(g, P, cx, cz, rand, 'veg')],
    [0.14, (g, P, cx, cz, rand) => field(g, P, cx, cz, rand, 'sun')]
  ],
  dorf: [
    [0.38, (g, P, cx, cz, rand, opt) => BASE.dorf(g, P, cx, cz, rand, opt)],
    [
      0.32,
      (g, P, cx, cz, rand) => {
        // Bauernhof
        const roofs = ['roofA', 'roofB', 'roofC'],
          r0 = Math.floor(rand() * 3),
          clear = [];
        add(new THREE.CylinderGeometry(0.27, 0.28, 0.012, 24), M.path, 0.02, 0.006, 0.1, g, false);
        house(g, P, -0.36, -0.28, 0.25, 0.34, 0.42, 0.24, roofs[r0], rand, true);
        clear.push([-0.36, -0.28, 0.38]);
        house(g, P, 0.43, -0.12, -1.25, 0.3, 0.4, 0.2, roofs[(r0 + 1) % 3], rand, false);
        clear.push([0.43, -0.12, 0.36]);
        for (let i = 0; i < 3; i++) {
          const b = add(
            new THREE.CylinderGeometry(0.06, 0.06, 0.09, 16),
            M.hay,
            0.3 + i * 0.11 - (i === 2 ? 0.165 : 0),
            0.065 + (i === 2 ? 0.1 : 0),
            0.52,
            g
          );
          b.rotation.set(Math.PI / 2, 0, 0);
        }
        clear.push([0.36, 0.52, 0.2]);
        fence(P, -0.7, 0.2, -0.36, 0.6);
        fence(P, -0.36, 0.6, -0.02, 0.66);
        const GP = P.clone().multiply(m4(-0.42, 0, 0.3, 1, 1, 1, 0.85));
        for (let r = 0; r < 3; r++) {
          part('plain', GP, 0, 0.008, r * 0.05, 0.2, 0.016, 0.03, 0, 0, 0, col('#6B4A35'));
          for (let k = 0; k < 6; k++)
            part(
              'plain',
              GP,
              -0.08 + k * 0.032,
              0.026,
              r * 0.05,
              0.016,
              0.022,
              0.016,
              rand() * 2,
              0,
              0,
              col(r === 1 ? '#D9772E' : '#5FA24A')
            );
        }
        clear.push([-0.4, 0.36, 0.2]);
        lamp(P, 0.05, -0.12);
        stonesPath(
          P,
          [
            [0.02, 0.1],
            [-0.2, -0.08]
          ],
          rand
        );
        stonesPath(
          P,
          [
            [0.02, 0.1],
            [0.26, -0.02]
          ],
          rand
        );
        villageEnd(cx, cz, rand, clear, [0.02, 0.1, 0.28]);
      }
    ],
    [
      0.3,
      (g, P, cx, cz, rand) => {
        // Rundling: vier kleine Häuser um eine Linde
        const roofs = ['roofA', 'roofB', 'roofC'],
          r0 = Math.floor(rand() * 3),
          a0 = rand() * TAU,
          clear = [];
        add(new THREE.CylinderGeometry(0.25, 0.26, 0.012, 24), M.path, 0, 0.006, 0, g, false);
        for (let i = 0; i < 4; i++) {
          const an = a0 + (i * TAU) / 4 + (rand() - 0.5) * 0.25,
            x = Math.sin(an) * 0.52,
            z = Math.cos(an) * 0.52;
          house(
            g,
            P,
            x,
            z,
            Math.atan2(-x, -z),
            0.21 + rand() * 0.03,
            0.25 + rand() * 0.04,
            0.16 + rand() * 0.04,
            roofs[(r0 + i) % 3],
            rand,
            i % 2 === 0
          );
          clear.push([x, z, 0.26]);
          stonesPath(
            P,
            [
              [Math.sin(an) * 0.12, Math.cos(an) * 0.12],
              [x * 0.62, z * 0.62]
            ],
            rand
          );
        }
        leafTree(cx, cz, 1.7, rand);
        for (let k = 0; k < 6; k++)
          part('woodLight', P, Math.sin(k * 1.047) * 0.075, 0.03, Math.cos(k * 1.047) * 0.075, 0.07, 0.012, 0.026, k * 1.047);
        lamp(P, Math.sin(a0 + 0.78) * 0.2, Math.cos(a0 + 0.78) * 0.2);
        villageEnd(cx, cz, rand, clear, [0, 0, 0.26]);
      }
    ]
  ],
  berg: [
    [
      0.28,
      (g, P, cx, cz, rand) =>
        mountain(
          g,
          cx,
          cz,
          rand,
          [
            [0.02, -0.05, 0.6, 1.35],
            [-0.4, 0.3, 0.34, 0.68],
            [0.42, 0.3, 0.3, 0.56]
          ],
          16,
          4
        )
    ],
    [
      0.24,
      (g, P, cx, cz, rand) =>
        mountain(
          g,
          cx,
          cz,
          rand,
          [
            [0, 0, 0.72, 1.75],
            [0.5, 0.28, 0.2, 0.3],
            [-0.46, -0.3, 0.17, 0.24]
          ],
          12,
          8
        )
    ], // Einzelgipfel
    [
      0.26,
      (g, P, cx, cz, rand) =>
        mountain(
          g,
          cx,
          cz,
          rand,
          [
            [-0.52, 0.04, 0.3, 0.62],
            [-0.2, -0.04, 0.4, 1.05],
            [0.16, 0.05, 0.42, 1.2],
            [0.5, -0.03, 0.32, 0.72]
          ],
          14,
          5
        )
    ], // Grat
    [
      0.22,
      (g, P, cx, cz, rand) => {
        // Bergsee
        const a = mountain(
          g,
          cx,
          cz,
          rand,
          [
            [-0.26, -0.36, 0.46, 1.05],
            [0.3, -0.4, 0.36, 0.78],
            [-0.56, 0.12, 0.22, 0.36]
          ],
          8,
          4,
          [0.12, 0.3, 0.34]
        );
        const [lx, lz] = turn(0.12, 0.3, a);
        add(new THREE.CylinderGeometry(0.25, 0.25, 0.014, 22), waterMat, lx, 0.004, lz, g, false).scale.z = 0.8;
        for (let k = 0; k < 11; k++) {
          const b = k * 0.571 + rand() * 0.3;
          rockAt(cx + lx + Math.cos(b) * 0.26, 0, cz + lz + Math.sin(b) * 0.21, 0.35 + rand() * 0.45, rand, 0.6);
        }
        for (let k = 0; k < 4; k++) {
          const b = rand() * TAU;
          L.reed.push({
            m: m4(cx + lx + Math.cos(b) * 0.2, 0.06, cz + lz + Math.sin(b) * 0.16, 1, 0.7, 1),
            c: shade('#6C9A4A', rand, 0.3)
          });
        }
      }
    ]
  ],
  wasser: [
    [0.38, (g, P, cx, cz, rand, opt) => BASE.wasser(g, P, cx, cz, rand, opt)],
    [
      0.32,
      (g, P, cx, cz, rand) => {
        // Ententeich
        shore(cx, cz, rand, 20, 6, 4);
        for (let i = 0, n = 3 + Math.floor(rand() * 2); i < n; i++) {
          const [x, z] = randHex(rand, 0.6),
            rot = rand() * TAU,
            S = P.clone().multiply(m4(x, -0.1, z, 1, 1, 1, rot)),
            tone = i === 0 ? '#5B4636' : '#F5F2EB';
          moving({ kind: 'swim' }, () => {
            let v = at(S, 0, 0.014, 0);
            L.blob.push({ m: m4(v.x, v.y, v.z, 0.026, 0.02, 0.04, rot), c: col(tone) });
            v = at(S, 0, 0.042, 0.03);
            L.blob.push({ m: m4(v.x, v.y, v.z, 0.015, 0.015, 0.015), c: col(i === 0 ? '#2F6B4F' : tone) });
            v = at(S, 0, 0.022, -0.038);
            L.blob.push({ m: m4(v.x, v.y, v.z, 0.01, 0.012, 0.012), c: col(tone) });
            part('plain', S, 0, 0.04, 0.05, 0.01, 0.006, 0.016, 0, 0, 0, col('#E8832E'));
          });
        }
      }
    ],
    [
      0.3,
      (g, P, cx, cz, rand) => {
        // kleine Insel im See
        shore(cx, cz, rand, 12, 6, 3);
        const [x, z] = randHex(rand, 0.3),
          X = cx + x,
          Z = cz + z,
          rot = rand() * TAU;
        L.rock.push({ m: m4(X, -0.13, Z, 3.3, 0.9, 2.8, rot), c: new THREE.Color(0.72, 0.66, 0.5) });
        L.blob.push({ m: m4(X, -0.1, Z, 0.27, 0.085, 0.22, rot), c: col('#6BA849') });
        if (rand() < 0.5) pine(X, -0.03, Z, 1.0 + rand() * 0.4, rand);
        else {
          pine(X - 0.07, -0.035, Z + 0.02, 0.8 + rand() * 0.2, rand);
          pine(X + 0.08, -0.04, Z - 0.03, 0.6 + rand() * 0.2, rand);
        }
        for (let k = 0; k < 4; k++) {
          const b = rand() * TAU;
          rockAt(X + Math.cos(b) * 0.24, -0.11, Z + Math.sin(b) * 0.2, 0.4 + rand() * 0.5, rand, 0.6);
        }
        for (let k = 0; k < 6; k++) {
          const b = rand() * TAU,
            d = rand() * 0.16;
          L.flower.push({
            m: m4(X + Math.cos(b) * d, -0.015 - d * 0.12, Z + Math.sin(b) * d * 0.8, 1, 1, 1),
            c: col(rand() < 0.5 ? '#FFFFFF' : '#FFD84D')
          });
        }
      }
    ]
  ]
};
function mountain(g, cx, cz, rand, peaks, rocks, pines, lake) {
  const a = rand() * TAU,
    tops = peaks.map(([x, z, r, h]) => {
      const [px, pz] = turn(x, z, a),
        k = 0.9 + rand() * 0.2;
      peak(g, px, pz, r * k, h * (0.88 + rand() * 0.24), rand() * 9);
      return [px, pz, r * k];
    });
  const L0 = lake && turn(lake[0], lake[1], a);
  const free = (x, z) => !(L0 && Math.hypot(x - L0[0], z - L0[1]) < lake[2]);
  for (let i = 0; i < rocks; i++) {
    const [x, z] = randHex(rand, 0.92);
    if (free(x, z)) rockAt(cx + x, 0, cz + z, 0.4 + rand() * 1.1, rand);
  }
  for (let i = 0, n = 0; i < 40 && n < pines; i++) {
    const [x, z] = randHex(rand, 0.9);
    if (!free(x, z) || tops.some(t => Math.hypot(x - t[0], z - t[1]) < t[2] * 0.8)) continue;
    pine(cx + x, 0, cz + z, 0.6 + rand() * 0.45, rand);
    n++;
  }
  tufts(cx, cz, rand, 30, '#7A9A5E', L0 ? [[L0[0], L0[1], lake[2] - 0.06]] : undefined);
  return a;
}
function shore(cx, cz, rand, reeds, rocks, lilies) {
  for (let i = 0; i < lilies; i++) {
    const [x, z] = randHex(rand, 0.82),
      r = 0.04 + rand() * 0.035;
    L.lily.push({ m: m4(cx + x, -0.097, cz + z, r, 1, r, rand() * 6) });
  }
  for (let i = 0; i < reeds; i++) {
    const a = rand() * TAU,
      d = 0.8 + rand() * 0.12,
      x = Math.sin(a) * d * A,
      z = Math.cos(a) * d * A,
      h = 0.7 + rand() * 0.9;
    L.reed.push({
      m: m4(cx + x, -0.1 + 0.09 * h, cz + z, 1, h, 1, 0, (rand() - 0.5) * 0.2, (rand() - 0.5) * 0.2),
      c: shade('#6C9A4A', rand, 0.3)
    });
    if (rand() < 0.5) L.cat.push({ m: m4(cx + x, -0.1 + 0.18 * h, cz + z, 1, 1, 1), c: col('#5A3B28') });
  }
  for (let i = 0; i < rocks; i++) {
    const a = rand() * TAU;
    rockAt(cx + Math.sin(a) * 0.86 * A, -0.11, cz + Math.cos(a) * 0.86 * A, 0.25 + rand() * 0.4, rand, 0.62);
  }
}
/* ---------- Ankerplatz: die einmalige Startkachel mit dem Ballon ---------- */
/* Sondervarianten (Kirche, Mühle, Boot) bleiben, wie sie sind; sonst entscheidet der Seed */
/* Der Ankerplatz: mit dem Ballon kommt man an, hier beginnt jede Insel */
M.balloon = mat('#ffffff', { vertexColors: true, flatShading: false, roughness: 0.75 });
M.pennant = mat('#ffffff', { vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 });
/* Für jede ganz bereiste Insel hängt ein Wimpel in ihrer Farbe an der Ballonleine */
const PENNANT = {
  wald: '#3F8F4A',
  wiese: '#9BD25C',
  feld: '#EBC24F',
  dorf: '#D9573F',
  berg: '#AEB6BC',
  wasser: '#4FA6D8',
  wueste: '#E8B66A'
};
const isleDone = t => [0, 1, 2].every(i => campDone(t, i));
animated.homes = [];
function buildHome(g, P, cx, cz, rand, kind) {
  const live = W.main && !demo,
    st = live && mode === 'camp' && camp ? STAGES[camp.type][camp.i] : null,
    snowy = !!st && st.season === 'winter',
    night = live && !!(gameRule() || {}).night;
  add(new THREE.CylinderGeometry(0.27, 0.28, 0.012, 24), M.path, 0, 0.006, 0.12, g, false);
  const tent = add(new THREE.ConeGeometry(0.17, 0.2, 4), M.sail, -0.38, 0.1, 0.2, g);
  tent.rotation.y = 0.6;
  part('timber', P, -0.38, 0.11, 0.2, 0.012, 0.23, 0.012);
  for (let k = 0; k < 7; k++) rockAt(cx + 0.02 + Math.cos(k * 0.9) * 0.07, 0, cz + 0.32 + Math.sin(k * 0.9) * 0.07, 0.26, rand, 0.62);
  L.flower.push({ m: m4(cx + 0.02, 0.03, cz + 0.32, 1.5, 1.2, 1.5), c: col('#F2A23C') });
  W.main && addGlow(new THREE.Vector3(cx + 0.02, 0.07, cz + 0.32));
  part('wood', P, 0.42, 0.11, 0.3, 0.016, 0.22, 0.016);
  part('woodLight', P, 0.45, 0.185, 0.3, 0.12, 0.034, 0.012, 0.3);
  part('woodLight', P, 0.39, 0.135, 0.3, 0.11, 0.03, 0.012, -0.4);
  for (const [bx, bz] of [
    [-0.12, 0.42],
    [-0.05, 0.47]
  ])
    add(new THREE.CylinderGeometry(0.03, 0.026, 0.06, 12), M.wood, bx, 0.03, bz, g);
  const b = new THREE.Group();
  b.position.set(0.06, 0, -0.22);
  g.add(b);
  const env = new THREE.SphereGeometry(0.21, 24, 14),
    p = env.attributes.position,
    cols = new Float32Array(p.count * 3),
    a = col('#D9573F'),
    c2 = col('#F6EBD2'),
    c3 = col('#E9C46A'),
    white = col('#F7FAFC');
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i),
      stripe = Math.floor((Math.atan2(p.getZ(i), p.getX(i)) + Math.PI) / (TAU / 8) + 0.001) % 2,
      c = snowy && y > 0.1 + (stripe ? 0.03 : 0) ? white : y > 0.185 ? c3 : stripe ? a : c2; // im Winter liegt Schnee auf der Hülle
    if (y < 0) p.setXYZ(i, p.getX(i) * (1 + y * 1.6), y * 1.25, p.getZ(i) * (1 + y * 1.6));
    cols[i * 3] = c.r;
    cols[i * 3 + 1] = c.g;
    cols[i * 3 + 2] = c.b;
  }
  env.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  env.computeVertexNormals();
  add(env, M.balloon, 0, 0.86, 0, b);
  add(new THREE.BoxGeometry(0.11, 0.08, 0.11), M.wood, 0, 0.42, 0, b);
  add(new THREE.BoxGeometry(0.125, 0.014, 0.125), M.woodLight, 0, 0.465, 0, b);
  for (const sx of [-0.045, 0.045])
    for (const sz of [-0.045, 0.045]) add(new THREE.CylinderGeometry(0.003, 0.003, 0.17, 4), M.timber, sx, 0.55, sz, b, false);
  const peg = new THREE.Vector3(0.24, 0.02, 0.2),
    from = new THREE.Vector3(0, 0.39, 0),
    dir = peg.clone().sub(from),
    rope = add(new THREE.CylinderGeometry(0.003, 0.003, dir.length(), 4), M.timber, 0, 0, 0, g, false);
  rope.position.copy(from).add(peg).multiplyScalar(0.5).add(b.position);
  rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  part('timber', P, 0.06 + 0.24, 0.025, -0.22 + 0.2, 0.022, 0.05, 0.022);
  if (night) {
    // Nachtetappen: eine Laterne am Korb
    add(new THREE.CylinderGeometry(0.002, 0.002, 0.03, 4), M.timber, 0.07, 0.445, 0, b, false);
    add(new THREE.BoxGeometry(0.024, 0.032, 0.024), winMat, 0.07, 0.415, 0, b, false);
    addGlow(new THREE.Vector3(cx + b.position.x + 0.07, 0.415, cz + b.position.z));
  }
  const flags = live ? DEST.filter(d => isleDone(d.type)) : [];
  if (flags.length) {
    const top = from.clone().add(b.position),
      along = dir.clone().normalize(),
      side = new THREE.Vector3(-along.z, 0, along.x).normalize(),
      pos = [],
      cols2 = [];
    flags.forEach((d, k) => {
      const p = top.clone().addScaledVector(dir, 0.13 + k * 0.115),
        c = col(PENNANT[d.type]);
      // zwei gekreuzte Dreiecke: so ist der Wimpel aus jeder Blickrichtung zu sehen
      for (const v of [along, side]) {
        pos.push(p.x - v.x * 0.024, p.y - v.y * 0.024, p.z - v.z * 0.024);
        pos.push(p.x + v.x * 0.024, p.y + v.y * 0.024, p.z + v.z * 0.024);
        pos.push(p.x, p.y - 0.066, p.z);
      }
      for (let i = 0; i < 6; i++) cols2.push(c.r, c.g, c.b);
    });
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    fg.setAttribute('color', new THREE.Float32BufferAttribute(cols2, 3));
    fg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    fg.computeVertexNormals();
    add(fg, M.pennant, 0, 0, 0, g, false);
  }
  if (W.main && fuseOn) fuse(b, new Set()); // Korb, Seile und Laterne des Ballons zu wenigen Teilen bündeln; die Gruppe selbst bleibt beweglich
  W.main && animated.homes.push({ b, rope, ph: rand() * 6 });
  /* Der Lagerplatz bleibt derselbe, seine Umgebung richtet sich nach der Insel der Reise */
  const clear = [
    [0, 0.12, 0.3],
    [-0.38, 0.2, 0.2],
    [0.06, -0.22, 0.14]
  ];
  if (kind === 'wald') {
    for (const [tx, tz] of [
      [0.52, -0.38],
      [-0.55, -0.25],
      [-0.2, -0.6]
    ])
      pine(cx + tx, 0, cz + tz, 0.8 + rand() * 0.5, rand);
    // Holzstapel und ein paar Pilze
    for (let k = 0; k < 5; k++) {
      const log = add(
        new THREE.CylinderGeometry(0.022, 0.024, 0.17, 8),
        M.wood,
        -0.6 + (k % 3) * 0.047 + (k > 2 ? 0.024 : 0),
        0.024 + (k > 2 ? 0.04 : 0),
        0.38,
        g
      );
      log.rotation.x = Math.PI / 2;
    }
    for (let i = 0; i < 6; i++) {
      const [x, z] = randHex(rand, 0.85),
        sc = 0.8 + rand() * 0.6;
      L.mstem.push({ m: m4(cx + x, 0.012 * sc, cz + z, sc, sc, sc) });
      L.mcap.push({ m: m4(cx + x, 0.024 * sc, cz + z, sc, sc, sc), c: col('#C8402F') });
    }
    tufts(cx, cz, rand, 60, '#4F8F40', clear);
  } else if (kind === 'berg') {
    for (let i = 0; i < 9; i++) {
      const a = 2.6 + i * 0.42,
        d = 0.62 + rand() * 0.2;
      rockAt(cx + Math.cos(a) * d, 0, cz + Math.sin(a) * d, 0.7 + rand() * 1.3, rand);
    }
    // Steinmännchen als Wegzeichen
    for (let k = 0; k < 4; k++) rockAt(cx + 0.5, k * 0.034, cz - 0.05, 0.62 - k * 0.13, rand, 0.7);
    pine(cx - 0.56, 0, cz - 0.28, 0.6, rand);
    pine(cx + 0.5, 0, cz - 0.42, 0.5, rand);
    tufts(cx, cz, rand, 34, '#7A9A5E', clear);
  } else if (kind === 'wasser') {
    // ein Kahn an Land gezogen, daneben Schilf
    const boat = add(new THREE.SphereGeometry(0.1, 14, 8, 0, TAU, 0, Math.PI / 2), M.wood, 0.5, 0.012, -0.34, g);
    boat.scale.set(1.5, 0.5, 0.62);
    boat.rotation.y = 0.5;
    part('woodLight', P, 0.5, 0.062, -0.34, 0.26, 0.008, 0.012, 0.5);
    for (let i = 0; i < 14; i++) {
      const a = 3.4 + rand() * 1.6,
        d = (0.72 + rand() * 0.14) * A,
        h = 0.7 + rand() * 0.8,
        x = Math.cos(a) * d,
        z = Math.sin(a) * d;
      L.reed.push({
        m: m4(cx + x, 0.09 * h, cz + z, 1, h, 1, 0, (rand() - 0.5) * 0.2, (rand() - 0.5) * 0.2),
        c: shade('#6C9A4A', rand, 0.3)
      });
      if (rand() < 0.5) L.cat.push({ m: m4(cx + x, 0.18 * h, cz + z, 1, 1, 1), c: col('#5A3B28') });
    }
    leafTree(cx - 0.55, cz - 0.25, 1 + rand() * 0.3, rand);
    tufts(cx, cz, rand, 70, '#64A349', clear);
    flowers(cx, cz, rand, 10, ['#FFFFFF', '#9CC8F0']);
  } else if (kind === 'wueste') {
    // Rast in einer kleinen Oase: Sand unter dem Lager, Palmen und ein Kaktus
    add(new THREE.CylinderGeometry(0.72, 0.74, 0.008, 28), M.sand, 0, 0.004, 0.05, g, false);
    DCX = cx;
    DCZ = cz;
    palm(g, 0.52, -0.38, 1.1, rand);
    palm(g, -0.55, -0.22, 0.9, rand);
    cactus(g, 0.6, 0.12, 0.7, rand, true);
    // ein Sonnensegel über einem Teppich
    for (const sx of [-0.1, 0.1])
      for (const sz of [-0.075, 0.075])
        part('timber', P, -0.2 + sx, 0.085 + (sx > 0 ? 0.012 : -0.012), -0.42 + sz, 0.01, 0.17 + (sx > 0 ? 0.024 : -0.024), 0.01);
    part('plain', P, -0.2, 0.172, -0.42, 0.25, 0.005, 0.19, 0, 0, 0.12, col('#F6EBD2'));
    part('plain', P, -0.2, 0.1745, -0.42, 0.05, 0.005, 0.192, 0, 0, 0.12, col('#D9573F'));
    part('plain', P, -0.2, 0.012, -0.42, 0.16, 0.004, 0.11, 0, 0, 0, col('#B5523B'));
    tufts(cx, cz, rand, 26, '#A9A25A', [[0, 0.05, 0.74]]);
  } else if (kind === 'feld') {
    for (const [hx, hz, r] of [
      [0.5, -0.36, 0.3],
      [0.62, -0.2, 1.4],
      [-0.56, -0.28, 0.8]
    ])
      add(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 16), M.hay, hx, 0.07, hz, g).rotation.set(0, r, Math.PI / 2);
    leafTree(cx - 0.3, cz - 0.6, 0.9 + rand() * 0.3, rand);
    tufts(cx, cz, rand, 60, '#8FA548', clear);
    flowers(cx, cz, rand, 12, ['#D8362C', '#FFD84D']);
  } else {
    for (const [tx, tz] of [
      [0.52, -0.38],
      [-0.55, -0.25]
    ])
      leafTree(cx + tx, cz + tz, 0.9 + rand() * 0.4, rand);
    if (kind === 'dorf') {
      fence(P, 0.3, -0.62, 0.7, -0.38);
      lamp(P, -0.16, -0.08);
    }
    tufts(cx, cz, rand, 70, '#64A349', clear);
    flowers(
      cx,
      cz,
      rand,
      kind === 'wiese' ? 46 : 16,
      ['#FFFFFF', '#FFD84D', '#F59AC0'].concat(kind === 'wiese' ? ['#B79BF0', '#F25C5C'] : [])
    );
  }
}
/* Die Landschaft reagiert auf ihre Nachbarn: liegt die richtige Landschaft daneben, verwandelt sich eine Kachel. Die erste passende Regel gilt. */
VARIANTS.dorf.push([
  0,
  (g, P, cx, cz, rand) => {
    // Fischerdorf
    const roofs = ['roofA', 'roofB', 'roofC'],
      r0 = Math.floor(rand() * 3),
      clear = [];
    add(new THREE.CylinderGeometry(0.24, 0.25, 0.012, 24), M.path, -0.1, 0.006, -0.05, g, false);
    house(g, P, -0.42, -0.3, 0.4, 0.26, 0.32, 0.2, roofs[r0], rand, true);
    clear.push([-0.42, -0.3, 0.31]);
    house(g, P, 0.3, -0.42, -0.5, 0.24, 0.28, 0.18, 'slate', rand, true);
    clear.push([0.3, -0.42, 0.29]);
    const J = P.clone().multiply(m4(0.44, 0, 0.36, 1, 1, 1, -0.75));
    for (let k = 0; k < 9; k++) part('woodLight', J, -0.17 + k * 0.042, 0.052, 0, 0.036, 0.012, 0.14);
    for (const sx of [-0.17, 0, 0.17]) for (const sz of [-0.065, 0.065]) part('timber', J, sx, 0.03, sz, 0.018, 0.07, 0.018);
    const Bt = P.clone().multiply(m4(-0.22, 0, 0.46, 1, 1, 1, 0.5));
    part('wood', Bt, 0, 0.03, 0, 0.24, 0.04, 0.09);
    part('woodLight', Bt, 0, 0.052, 0, 0.2, 0.008, 0.066);
    part('wood', Bt, 0.125, 0.032, 0, 0.06, 0.036, 0.06, 0.78);
    part('wood', Bt, -0.125, 0.032, 0, 0.06, 0.036, 0.06, 0.78);
    part('woodLight', Bt, 0.02, 0.066, 0, 0.012, 0.012, 0.1);
    const R2 = P.clone().multiply(m4(-0.02, 0, 0.2, 1, 1, 1, 0.25));
    for (const sx of [-0.1, 0.1]) part('woodLight', R2, sx, 0.08, 0, 0.012, 0.16, 0.012);
    part('woodLight', R2, 0, 0.158, 0, 0.23, 0.01, 0.01);
    for (let k = 0; k < 5; k++)
      part('plain', R2, -0.08 + k * 0.04, 0.128, 0, 0.012, 0.046, 0.022, 0, 0, 0, col(k % 2 ? '#AEBBC4' : '#C9D3D9'));
    for (let i = 0; i < 2; i++) add(new THREE.CylinderGeometry(0.03, 0.026, 0.06, 12), M.wood, 0.1 + i * 0.07, 0.03, -0.06, g);
    lamp(P, 0.2, 0.12);
    stonesPath(
      P,
      [
        [-0.1, -0.05],
        [0.3, 0.26]
      ],
      rand
    );
    stonesPath(
      P,
      [
        [-0.1, -0.05],
        [-0.3, -0.16]
      ],
      rand
    );
    clear.push([0.44, 0.36, 0.24], [-0.22, 0.46, 0.18], [-0.02, 0.2, 0.15]);
    villageEnd(cx, cz, rand, clear, [-0.1, -0.05, 0.25]);
  }
]);
/* ---------- Seltene Entdeckungen: sie brauchen eine Konstellation statt eines einzelnen Nachbarn ---------- */
const RV = {},
  matOnce = {},
  tint = hex => matOnce[hex] || (matOnce[hex] = mat(hex, { side: THREE.DoubleSide, flatShading: false }));
const rare = (type, key, build) => {
  RV[key] = VARIANTS[type].length;
  VARIANTS[type].push([0, build]);
};
function logPile(g, x, z, rot, n) {
  for (let i = 0; i < n; i++) {
    const row = i < 3 ? 0 : 1,
      k = row ? i - 3 : i,
      l = add(new THREE.CylinderGeometry(0.028, 0.028, 0.24, 8), M.wood, 0, 0, 0, g);
    l.rotation.set(Math.PI / 2, 0, 0);
    const [ox, oz] = turn((k - (row ? 0.5 : 1)) * 0.058, 0, rot);
    l.position.set(x + ox, 0.03 + row * 0.05, z + oz);
    l.rotation.z = rot;
  }
}
function sheep(cx, cz, x, z, rot, rand, dark) {
  const [hx, hz] = turn(0, 0.062, rot),
    wool = dark ? '#5A5148' : '#F4F1E8';
  L.blob.push({ m: m4(cx + x, 0.06, cz + z, 0.05, 0.042, 0.066, rot), c: shade(wool, rand, 0.08) });
  L.blob.push({ m: m4(cx + x + hx, 0.07, cz + z + hz, 0.022, 0.024, 0.026, rot), c: col('#3A332E') });
  for (const [lx, lz] of [
    [-0.022, -0.03],
    [0.022, -0.03],
    [-0.022, 0.03],
    [0.022, 0.03]
  ]) {
    const [ox, oz] = turn(lx, lz, rot);
    L.blob.push({ m: m4(cx + x + ox, 0.02, cz + z + oz, 0.007, 0.022, 0.007), c: col('#3A332E') });
  }
}
function sailboat(g, x, z, rot, hex, rand) {
  const b = new THREE.Group();
  b.position.set(x, -0.1, z);
  b.rotation.y = rot;
  b.scale.setScalar(1.45);
  g.add(b);
  const box = new THREE.BoxGeometry(1, 1, 1);
  add(box, M.woodLight, 0, 0.03, 0, b).scale.set(0.19, 0.03, 0.064);
  add(box, M.wood, 0.1, 0.034, 0, b).scale.set(0.04, 0.022, 0.04);
  add(new THREE.CylinderGeometry(0.005, 0.007, 0.28, 6), M.timber, 0.02, 0.18, 0, b);
  const sl = new THREE.Shape();
  sl.moveTo(0, 0);
  sl.quadraticCurveTo(-0.03, 0.13, 0, 0.24);
  sl.lineTo(-0.15, 0);
  sl.closePath();
  add(new THREE.ShapeGeometry(sl, 8), tint(hex), 0.014, 0.07, 0, b);
  (W.main ? animated.boats : []).push({ b, ph: rand() * 6 });
}
rare('wald', 'urwald', (g, P, cx, cz, rand) => {
  // Urwald: Baumriesen, dichtes Unterholz
  W.main && addFlies(cx, cz, rand);
  for (let i = 0; i < 6; i++) {
    const [x, z] = randHex(rand, 0.7);
    pine(cx + x, 0, cz + z, 1.55 + rand() * 0.6, rand);
  }
  for (let i = 0; i < 5; i++) {
    const [x, z] = randHex(rand, 0.72);
    leafTree(cx + x, cz + z, 1.9 + rand() * 0.7, rand);
  }
  for (let i = 0; i < 5; i++) {
    const [x, z] = randHex(rand, 0.85);
    pine(cx + x, 0, cz + z, 0.6 + rand() * 0.3, rand);
  }
  part('wood', P, 0.1, 0.04, 0.5, 0.42, 0.07, 0.07, rand() * 3, 0, 0.06);
  scatter(cx, cz, rand, 5, 12, 0.31);
  shrooms(cx, cz, rand, 14);
  tufts(cx, cz, rand, 90, '#3F7F38');
});
rare('wald', 'saege', (g, P, cx, cz, rand) => {
  // Sägewerk: Hütte, Stämme, Stümpfe
  for (let i = 0, n = 0; i < 40 && n < 9; i++) {
    const [x, z] = randHex(rand, 0.88);
    if (Math.hypot(x, z) < 0.5) continue;
    pine(cx + x, 0, cz + z, 0.85 + rand() * 0.6, rand);
    n++;
  }
  add(new THREE.CylinderGeometry(0.4, 0.41, 0.012, 24), M.path, 0, 0.006, 0, g, false);
  house(g, P, -0.16, -0.14, 0.5, 0.26, 0.3, 0.16, 'roofC', rand, true);
  logPile(g, 0.24, -0.02, 0.5, 5);
  logPile(g, 0.1, 0.3, -0.7, 5);
  for (let i = 0; i < 5; i++) {
    const a = 2 + i * 0.9,
      d = 0.32 + rand() * 0.08;
    add(new THREE.CylinderGeometry(0.035, 0.042, 0.04 + rand() * 0.02, 9), M.woodLight, Math.cos(a) * d, 0.022, Math.sin(a) * d, g);
  }
  part('timber', P, -0.02, 0.05, 0.22, 0.16, 0.012, 0.03, 0.4);
  for (const s of [-0.06, 0.06]) {
    const [ox, oz] = turn(s, 0, -0.4);
    part('timber', P, -0.02 + ox, 0.025, 0.22 + oz, 0.012, 0.05, 0.05, 0.4);
  }
  part('wood', P, -0.02, 0.07, 0.22, 0.2, 0.03, 0.03, 0.4);
  tufts(cx, cz, rand, 45, '#4F8F40', [[0, 0, 0.42]]);
  scatter(cx, cz, rand, 2, 3, 0.3);
});
rare('wiese', 'schafe', (g, P, cx, cz, rand) => {
  // Schafweide
  tufts(cx, cz, rand, 55, '#74B352');
  const a0 = rand() * TAU,
    c = [
      [-0.6, -0.36],
      [0.6, -0.36],
      [0.66, 0.3],
      [0, 0.66],
      [-0.66, 0.3]
    ].map(([x, z]) => turn(x, z, a0));
  for (let i = 0; i < 4; i++) fence(P, c[i][0], c[i][1], c[i + 1][0], c[i + 1][1]);
  for (let i = 0; i < 7; i++) {
    const [x, z] = randHex(rand, 0.42);
    const rot = rand() * TAU;
    moving({ kind: 'graze' }, () => sheep(cx, cz, x, z, rot, rand, i === 3));
  }
  const [tx, tz] = turn(-0.3, 0.1, a0);
  part('wood', P, tx, 0.025, tz, 0.16, 0.035, 0.05, a0 + 0.4);
  part('plain', P, tx, 0.045, tz, 0.14, 0.008, 0.034, a0 + 0.4, 0, 0, col('#6FB7D8'));
  const [lx, lz] = turn(0.34, -0.14, a0);
  leafTree(cx + lx, cz + lz, 1.2 + rand() * 0.3, rand);
  flowers(cx, cz, rand, 26, ['#FFFFFF', '#FFD84D']);
  scatter(cx, cz, rand, 2, 1, 0.28);
});
rare('wiese', 'maibaum', (g, P, cx, cz, rand) => {
  // Festwiese mit Maibaum
  tufts(cx, cz, rand, 50, '#74B352', [[0, 0, 0.3]]);
  add(new THREE.CylinderGeometry(0.3, 0.31, 0.012, 24), M.path, 0, 0.006, 0, g, false);
  add(new THREE.CylinderGeometry(0.012, 0.016, 0.86, 8), M.woodLight, 0, 0.43, 0, g);
  const wreath = add(new THREE.TorusGeometry(0.1, 0.016, 6, 18), tint('#4E8F45'), 0, 0.7, 0, g);
  wreath.rotation.x = Math.PI / 2;
  const tones = ['#D8362C', '#F2C94C', '#3F8FC8', '#F4F1E8', '#D8362C', '#F2C94C', '#3F8FC8', '#F4F1E8'];
  tones.forEach((hex, i) => {
    const an = (i * TAU) / 8,
      x = Math.cos(an) * 0.1,
      z = Math.sin(an) * 0.1;
    part('plain', P, x * 1.25, 0.58, z * 1.25, 0.012, 0.22, 0.004, -an, 0, 0, col(hex));
  });
  add(new THREE.ConeGeometry(0.03, 0.07, 6), tint('#4E8F45'), 0, 0.89, 0, g);
  for (const an of [0.6, 2.7, 4.6]) {
    const [x, z] = turn(0.42, 0, an);
    part('wood', P, x, 0.045, z, 0.2, 0.014, 0.06, an + Math.PI / 2);
    for (const s of [-0.07, 0.07]) {
      const [ox, oz] = turn(0, s, an);
      part('timber', P, x + ox, 0.02, z + oz, 0.014, 0.04, 0.05, an + Math.PI / 2);
    }
  }
  for (let i = 0; i < 2; i++) {
    const [x, z] = turn(0.7, 0, 1.6 + i * 3.1);
    leafTree(cx + x, cz + z, 1.05 + rand() * 0.3, rand);
  }
  flowers(cx, cz, rand, 60, ['#F25C5C', '#FFD84D', '#FFFFFF', '#B79BF0']);
  scatter(cx, cz, rand, 1, 2, 0.28);
});
rare('feld', 'wein', (g, P, cx, cz, rand) => {
  // Weinberg: Rebzeilen an Pfählen
  const a = (Math.floor(rand() * 3) * Math.PI) / 3;
  for (let zi = -0.7, row = 0; zi <= 0.71; zi += 0.2, row++) {
    const half = (Math.abs(zi) <= 0.5 ? 0.86 : (0.86 * (1 - Math.abs(zi))) / 0.5) * 0.9;
    if (half < 0.12) continue;
    const [rx, rz] = turn(0, zi, a);
    L.ridge.push({ m: m4(cx + rx, 0.008, cz + rz, half * 2, 1, 1.6, a), c: shade('#7B6A45', rand, 0.14) });
    for (let x = -half + 0.05; x < half - 0.03; x += 0.085) {
      const [px, pz] = turn(x, zi, a),
        X = cx + px,
        Z = cz + pz,
        h = 0.9 + rand() * 0.3;
      L.blob.push({
        m: m4(X, 0.075 * h, Z, 0.034, 0.05 * h, 0.03, a),
        c: new THREE.Color().setHSL(0.26 + rand() * 0.06, 0.5, 0.32 + rand() * 0.08)
      });
      if (rand() < 0.6)
        L.blob.push({ m: m4(X + (rand() - 0.5) * 0.03, 0.045, Z + 0.024, 0.012, 0.016, 0.012), c: shade('#6B3FA0', rand, 0.2) });
    }
    for (const s of [-half, half]) {
      const [px, pz] = turn(s, zi, a);
      part('timber', P, px, 0.07, pz, 0.012, 0.14, 0.012);
    }
  }
  for (const [bx, bz] of [
    [0.02, 0.86],
    [0.11, 0.82]
  ]) {
    const [x, z] = turn(bx, bz, a);
    add(new THREE.CylinderGeometry(0.036, 0.032, 0.075, 12), M.wood, x, 0.04, z, g);
  }
});
rare('feld', 'speicher', (g, P, cx, cz, rand) => {
  // Kornspeicher im Weizen
  field(g, P, cx, cz, rand, 'wheat');
  add(new THREE.CylinderGeometry(0.2, 0.21, 0.02, 20), M.path, 0, 0.01, 0, g, false);
  add(new THREE.CylinderGeometry(0.13, 0.14, 0.36, 18), M.wall, 0, 0.19, 0, g);
  add(new THREE.CylinderGeometry(0.142, 0.142, 0.02, 18), M.timber, 0, 0.26, 0, g);
  add(new THREE.ConeGeometry(0.17, 0.16, 18), M.roofA, 0, 0.45, 0, g);
  part('timber', P, 0, 0.09, 0.135, 0.06, 0.14, 0.012);
  part('wood', P, 0, 0.085, 0.14, 0.044, 0.12, 0.012);
  for (let i = 0; i < 4; i++) {
    const an = 0.8 + i * 1.5,
      b = add(new THREE.CylinderGeometry(0.06, 0.06, 0.09, 16), M.hay, Math.cos(an) * 0.3, 0.065, Math.sin(an) * 0.3, g);
    b.rotation.set(0, an, Math.PI / 2);
  }
  part('wood', P, 0.24, 0.03, 0.02, 0.14, 0.03, 0.08, 0.3);
  for (const s of [-0.05, 0.05]) {
    const w = add(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 10), M.timber, 0.24 + s, 0.026, 0.07, g);
    w.rotation.x = Math.PI / 2;
  }
});
rare('dorf', 'markt', (g, P, cx, cz, rand) => {
  // Marktplatz mit Brunnen und Ständen
  const roofs = ['roofA', 'roofB', 'roofC'],
    r0 = Math.floor(rand() * 3),
    a0 = rand() * TAU,
    clear = [];
  add(new THREE.CylinderGeometry(0.42, 0.43, 0.012, 28), M.path, 0, 0.006, 0, g, false);
  for (let i = 0; i < 3; i++) {
    const an = a0 + (i * TAU) / 3,
      x = Math.sin(an) * 0.6,
      z = Math.cos(an) * 0.6;
    house(
      g,
      P,
      x,
      z,
      Math.atan2(-x, -z),
      0.25 + rand() * 0.04,
      0.3 + rand() * 0.04,
      0.19 + rand() * 0.05,
      roofs[(r0 + i) % 3],
      rand,
      i !== 1
    );
    clear.push([x, z, 0.3]);
  }
  add(new THREE.CylinderGeometry(0.1, 0.11, 0.05, 16), M.plinth, 0, 0.03, 0, g);
  add(new THREE.CylinderGeometry(0.085, 0.085, 0.012, 16), waterMat, 0, 0.056, 0, g, false);
  add(new THREE.CylinderGeometry(0.014, 0.018, 0.13, 8), M.plinth, 0, 0.1, 0, g);
  add(new THREE.SphereGeometry(0.022, 8, 6), M.plinth, 0, 0.17, 0, g);
  [
    ['#D8362C', '#F4F1E8'],
    ['#3F8FC8', '#F4F1E8'],
    ['#F2C94C', '#F4F1E8']
  ].forEach(([c1, c2], i) => {
    const an = a0 + Math.PI / 3 + (i * TAU) / 3,
      S = P.clone().multiply(m4(Math.sin(an) * 0.3, 0, Math.cos(an) * 0.3, 1, 1, 1, an));
    part('wood', S, 0, 0.045, 0, 0.15, 0.012, 0.07);
    for (const [px, pz] of [
      [-0.07, -0.03],
      [0.07, -0.03],
      [-0.07, 0.03],
      [0.07, 0.03]
    ])
      part('timber', S, px, 0.06, pz, 0.008, 0.12, 0.008);
    for (let k = 0; k < 4; k++) part('plain', S, -0.06 + k * 0.04, 0.125, 0, 0.04, 0.006, 0.11, 0, 0.22, 0, col(k % 2 ? c2 : c1));
    for (let k = 0; k < 3; k++)
      L.blob.push({
        m: m4(...at(S, -0.04 + k * 0.04, 0.06, 0).toArray(), 0.012, 0.012, 0.012),
        c: col(['#E0802E', '#D8362C', '#6FAE4E'][(i + k) % 3])
      });
  });
  lamp(P, 0.2, 0.2);
  lamp(P, -0.24, 0.06);
  villageEnd(cx, cz, rand, clear, [0, 0, 0.44]);
});
rare('dorf', 'turm', (g, P, cx, cz, rand) => {
  // Leuchtturm
  const a0 = rand() * TAU,
    [tx, tz] = turn(0.34, 0.2, a0),
    [hx, hz] = turn(-0.36, -0.22, a0),
    clear = [
      [tx, tz, 0.3],
      [hx, hz, 0.34]
    ];
  add(new THREE.CylinderGeometry(0.22, 0.24, 0.05, 14), M.plinth, tx, 0.025, tz, g);
  add(new THREE.CylinderGeometry(0.085, 0.125, 0.62, 16), M.wall, tx, 0.36, tz, g);
  for (const y of [0.22, 0.46])
    add(new THREE.CylinderGeometry(0.105 - (y - 0.22) * 0.065, 0.118 - (y - 0.22) * 0.065, 0.1, 16), M.roofA, tx, y, tz, g);
  add(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 16), M.timber, tx, 0.68, tz, g);
  add(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 10), winMat, tx, 0.73, tz, g, false);
  add(new THREE.ConeGeometry(0.085, 0.09, 12), M.roofC, tx, 0.815, tz, g);
  W.main && addGlow(new THREE.Vector3(cx + tx, 0.73, cz + tz));
  house(g, P, hx, hz, a0 + 0.6, 0.3, 0.36, 0.2, 'roofB', rand, true);
  for (let k = 0; k < 7; k++) {
    const b = k * 0.9 + rand() * 0.4;
    rockAt(cx + tx + Math.cos(b) * 0.27, 0, cz + tz + Math.sin(b) * 0.27, 0.5 + rand() * 0.5, rand, 0.6);
  }
  stonesPath(
    P,
    [
      [hx + 0.16, hz + 0.1],
      [tx - 0.2, tz - 0.08]
    ],
    rand
  );
  lamp(P, 0, -0.02);
  villageEnd(cx, cz, rand, clear, [0, 0, 0.2]);
});
rare('berg', 'huette', (g, P, cx, cz, rand) => {
  // Berghütte
  const a = mountain(
    g,
    cx,
    cz,
    rand,
    [
      [-0.24, -0.34, 0.48, 1.25],
      [0.36, -0.36, 0.34, 0.7],
      [-0.58, 0.14, 0.2, 0.32]
    ],
    8,
    4,
    [0.14, 0.36, 0.32]
  );
  const [lx, lz] = turn(0.14, 0.36, a);
  add(new THREE.CylinderGeometry(0.22, 0.24, 0.02, 16), M.path, lx, 0.01, lz, g, false);
  house(g, P, lx, lz, -a + 0.3, 0.22, 0.26, 0.14, 'roofC', rand, true);
  const [wx, wz] = turn(0.4, 0.3, a);
  logPile(g, wx, wz, 0.4 - a, 5);
  const [fx, fz] = turn(-0.12, 0.56, a);
  part('timber', P, fx, 0.16, fz, 0.01, 0.32, 0.01);
  part('plain', P, fx + 0.04, 0.28, fz, 0.08, 0.05, 0.004, 0, 0, 0, col('#D8362C'));
});
rare('berg', 'fall', (g, P, cx, cz, rand) => {
  // Wasserfall
  const pk = [-0.14, -0.3, 0.56, 1.5],
    pool = [0.2, 0.4];
  const a = mountain(g, cx, cz, rand, [pk, [0.44, -0.3, 0.3, 0.6], [-0.56, 0.2, 0.2, 0.3]], 8, 5, [pool[0], pool[1], 0.32]);
  const [px, pz] = turn(pool[0], pool[1], a),
    [kx, kz] = turn(pk[0], pk[1], a),
    dl = Math.hypot(px - kx, pz - kz),
    dx = (px - kx) / dl,
    dz = (pz - kz) / dl;
  add(new THREE.CylinderGeometry(0.23, 0.23, 0.014, 22), waterMat, px, 0.006, pz, g, false);
  const top = new THREE.Vector3(kx + dx * pk[2] * 0.42, pk[3] * 0.58, kz + dz * pk[2] * 0.42),
    mid = new THREE.Vector3(kx + dx * (pk[2] + 0.02), 0.07, kz + dz * (pk[2] + 0.02)),
    end = new THREE.Vector3(px - dx * 0.12, 0.012, pz - dz * 0.12);
  for (const [p0, p1, w] of [
    [top, mid, 0.075],
    [mid, end, 0.09]
  ]) {
    const d = p1.clone().sub(p0),
      s = add(new THREE.BoxGeometry(w, d.length(), 0.018), M.fall, 0, 0, 0, g, false);
    s.position
      .copy(p0)
      .add(p1)
      .multiplyScalar(0.5)
      .addScaledVector(new THREE.Vector3(dx, 0.4, dz), 0.03);
    s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  }
  CUR.emitters.push(new THREE.Vector3(cx + end.x, 0.03, cz + end.z)); // Gischt steigt am Fuß auf
  for (let k = 0; k < 6; k++)
    L.blob.push({ m: m4(cx + end.x + (rand() - 0.5) * 0.1, 0.02, cz + end.z + (rand() - 0.5) * 0.1, 0.03, 0.02, 0.03), c: col('#FFFFFF') });
  for (let k = 0; k < 10; k++) {
    const b = k * 0.63 + rand() * 0.3;
    rockAt(cx + px + Math.cos(b) * 0.25, 0, cz + pz + Math.sin(b) * 0.25, 0.35 + rand() * 0.45, rand, 0.6);
  }
});
rare('wasser', 'regatta', (g, P, cx, cz, rand) => {
  // Regatta: drei Segel auf offenem Wasser
  shore(cx, cz, rand, 4, 2, 2);
  const a0 = rand() * TAU;
  ['#F4F1E8', '#E9C46A', '#E76F51'].forEach((hex, i) => {
    const [x, z] = turn(0.42, 0, a0 + (i * TAU) / 3);
    sailboat(g, x, z, a0 + (i * TAU) / 3 + 1.9, hex, rand);
  });
  for (let i = 0; i < 3; i++) {
    const [x, z] = turn(0.12, 0, a0 + 1 + (i * TAU) / 3);
    L.blob.push({ m: m4(cx + x, -0.09, cz + z, 0.022, 0.03, 0.022), c: col('#D8362C') });
  }
});
rare('wasser', 'muehle', (g, P, cx, cz, rand) => {
  // Wassermühle auf steinernem Sockel
  shore(cx, cz, rand, 10, 3, 3);
  const x = -0.34,
    z = -0.3;
  add(new THREE.CylinderGeometry(0.33, 0.36, 0.16, 14), M.plinth, x, -0.06, z, g);
  house(g, P.clone().multiply(m4(0, 0.02, 0, 1, 1, 1)), x, z, 0, 0.3, 0.3, 0.2, 'roofB', rand, true);
  const wheel = new THREE.Group();
  wheel.position.set(x, 0.04, z + 0.2);
  g.add(wheel);
  add(new THREE.TorusGeometry(0.15, 0.012, 6, 20), M.timber, 0, 0, 0, wheel);
  add(new THREE.TorusGeometry(0.15, 0.012, 6, 20), M.timber, 0, 0, 0.05, wheel);
  for (let k = 0; k < 8; k++) {
    const an = (k * TAU) / 8,
      p = add(new THREE.BoxGeometry(0.012, 0.3, 0.012), M.wood, 0, 0, 0.025, wheel);
    p.rotation.z = an;
    const s = add(new THREE.BoxGeometry(0.05, 0.012, 0.06), M.woodLight, Math.cos(an) * 0.15, Math.sin(an) * 0.15, 0.025, wheel);
    s.rotation.z = an + Math.PI / 2;
  }
  const ax = add(new THREE.CylinderGeometry(0.016, 0.016, 0.12, 8), M.timber, 0, 0, 0, wheel);
  ax.rotation.x = Math.PI / 2;
  (W.main ? animated.blades : []).push(wheel);
  part('wood', P, 0.1, -0.07, -0.2, 0.5, 0.012, 0.09, 0.2);
  for (const s of [-0.1, 0.12, 0.3]) part('timber', P, s, -0.12, -0.2 - s * 0.2, 0.014, 0.1, 0.014);
});
/* ---------- REACTIONS und RARES: welche Nachbarschaft welche Entdeckung auslöst, mit Namen und Texten ---------- */
const RARES = [
  {
    type: 'wald',
    key: 'saege',
    gift: true,
    name: 'Sägewerk',
    when: n => n.has.dorf && n.has.wasser,
    how: 'Wald neben Dorf und Wasser',
    hint: 'Wo ein Dorf Holz braucht und das Wasser es fortträgt.',
    text: 'Zwischen Dorf und Wasser wird Holz geschlagen, gestapelt und geflößt. Es riecht nach Harz.'
  },
  {
    type: 'wald',
    key: 'urwald',
    name: 'Urwald',
    when: n => n.cnt.wald >= 4,
    how: 'Wald mit vier Wäldern ringsum',
    hint: 'Tief im Wald, wo ringsum nichts als Wald ist.',
    text: 'Wo der Wald sich selbst überlassen bleibt, wachsen Baumriesen, und am Boden wird es nie ganz hell.'
  },
  {
    type: 'wiese',
    key: 'maibaum',
    name: 'Festwiese',
    when: n => n.cnt.dorf >= 2,
    how: 'Wiese zwischen zwei Dörfern',
    hint: 'Zwischen zwei Dörfern wird gefeiert.',
    text: 'Zwei Dörfer teilen sich eine Wiese und stellen einen Maibaum darauf. Wer ihn bewacht, ist jedes Jahr strittig.'
  },
  {
    type: 'wiese',
    key: 'schafe',
    name: 'Schafweide',
    when: n => n.cnt.wiese >= 3,
    how: 'Wiese mit drei Wiesen ringsum',
    hint: 'Viel Wiese braucht jemanden, der sie kurz hält.',
    text: 'Auf weitem Grasland weidet eine kleine Herde. Eines ist immer das schwarze Schaf.'
  },
  {
    type: 'feld',
    key: 'wein',
    name: 'Weinberg',
    when: n => n.has.berg && n.has.wasser,
    how: 'Feld neben Berg und Wasser',
    hint: 'Am Hang über dem Wasser reift etwas Süßeres als Korn.',
    text: 'Zwischen Berg und Wasser ziehen sich Rebzeilen den Hang hinauf. Die Fässer stehen schon bereit.'
  },
  {
    type: 'feld',
    key: 'speicher',
    gift: true,
    name: 'Kornspeicher',
    when: n => n.cnt.feld >= 3,
    how: 'Feld mit drei Feldern ringsum',
    hint: 'So viel Korn will irgendwo bleiben.',
    text: 'Mitten in den Feldern steht ein runder Speicher. Im Herbst ist er bis unters Dach gefüllt.'
  },
  {
    type: 'dorf',
    key: 'markt',
    gift: true,
    name: 'Marktplatz',
    when: n => n.kinds >= 4,
    how: 'Dorf mit vier verschiedenen Landschaften ringsum',
    hint: 'Wo von überall etwas herkommt, wird gehandelt.',
    text: 'Holz, Korn, Fisch und Stein treffen sich an einem Brunnen. Dienstags ist Markt.'
  },
  {
    type: 'dorf',
    key: 'turm',
    name: 'Leuchtturm',
    when: n => n.cnt.wasser >= 2,
    how: 'Dorf mit Wasser auf zwei Seiten',
    hint: 'Wer von zwei Seiten Wasser sieht, zündet ein Licht an.',
    text: 'Auf der Landzunge steht ein Leuchtturm. Nachts wandert sein Licht über die Insel.'
  },
  {
    type: 'berg',
    key: 'fall',
    name: 'Wasserfall',
    when: n => n.has.wasser && n.has.wald,
    how: 'Berg neben Wasser und Wald',
    hint: 'Zwischen Wald und Wasser findet der Berg einen Weg nach unten.',
    text: 'Vom Gipfel stürzt ein Bach in ein Becken zwischen den Bäumen. Man hört ihn, bevor man ihn sieht.'
  },
  {
    type: 'berg',
    key: 'huette',
    name: 'Berghütte',
    when: n => n.has.dorf && n.has.berg,
    how: 'Berg neben Dorf und Berg',
    hint: 'Im Gebirge, aber nicht weit vom Dorf, raucht ein Schornstein.',
    text: 'Wo das Dorf ans Gebirge reicht, steht eine Hütte am Hang. Die Fahne ist bei jedem Wetter draußen.'
  },
  {
    type: 'wasser',
    key: 'muehle',
    gift: true,
    name: 'Wassermühle',
    when: n => n.has.feld && n.has.dorf,
    how: 'Wasser neben Feld und Dorf',
    hint: 'Das Korn vom Feld, das Dorf hat Hunger, das Wasser hat Kraft.',
    text: 'Zwischen Feld und Dorf dreht sich ein Mühlrad. Es hört auch nachts nicht auf.'
  },
  {
    type: 'wasser',
    key: 'regatta',
    name: 'Regatta',
    when: n => n.cnt.wasser >= 3,
    how: 'Wasser mit drei Wassern ringsum',
    hint: 'Erst auf weitem Wasser lohnt sich ein Segel.',
    text: 'Auf offenem Wasser kreuzen drei Segel um die Bojen. Wer gewinnt, ist nicht überliefert.'
  },
  /* Ketten: diese vier entstehen neben einer anderen Entdeckung. Legt man die Kachel, die jene auslöst, ziehen sie im selben Zug nach. */
  {
    type: 'wald',
    key: 'lager',
    chain: true,
    name: 'Holzfällerlager',
    when: n => n.find.saege,
    how: 'Wald neben einem Sägewerk',
    hint: 'Wo gesägt wird, fällt nebenan jemand die Bäume.',
    text: 'Neben dem Sägewerk stehen Zelte zwischen frischen Stümpfen. Die Stämme liegen schon bereit.'
  },
  {
    type: 'feld',
    key: 'mehl',
    chain: true,
    name: 'Mühlenacker',
    when: n => n.find.muehle,
    how: 'Feld neben einer Wassermühle',
    hint: 'Das Korn hat es nicht weit, wenn sich nebenan ein Rad dreht.',
    text: 'Vom Acker geht es geradewegs zur Mühle. Am Feldrand stehen die Säcke schon in der Reihe.'
  },
  {
    type: 'wiese',
    key: 'bienen',
    chain: true,
    name: 'Bienenwiese',
    when: n => n.find.wiese2,
    how: 'Wiese neben einer Obstwiese',
    hint: 'Wo Obstbäume blühen, summt es eine Wiese weiter.',
    text: 'Neben der Obstwiese stehen bunte Bienenkästen im hohen Gras. Den ganzen Sommer über ist hier Betrieb.'
  },
  {
    type: 'dorf',
    key: 'hafen',
    chain: true,
    name: 'Hafen',
    when: n => n.find.turm,
    how: 'Dorf neben einem Leuchtturm',
    hint: 'Wo ein Licht den Weg weist, legen nebenan die Schiffe an.',
    text: 'Im Schutz des Leuchtturms stapeln sich Kisten und Fässer am Kai. Hier kommt an, was die Insel braucht.'
  }
];
const REACTIONS = [
  {
    type: 'wald',
    near: 'dorf',
    v: 2,
    name: 'Lichtung',
    text: 'Wo ein Dorf an den Wald stößt, schlagen die Leute eine Lichtung mit Feuerstelle. Nachts glimmt sie.'
  },
  { type: 'wald', near: 'wasser', v: 3, name: 'Birkenhain', text: 'Am Wasser stehen helle Birken statt dunkler Tannen.' },
  {
    type: 'wald',
    near: 'wiese',
    v: 1,
    name: 'Mischwald',
    text: 'Zur Wiese hin mischen sich Laubbäume unter die Tannen. Der Wald klingt anders, wenn der Wind hindurchgeht.'
  },
  {
    type: 'wiese',
    near: 'berg',
    v: 3,
    name: 'Steinkreis',
    text: 'Am Fuß der Berge hat jemand Steine im Kreis aufgestellt. Niemand weiß mehr, wer.'
  },
  {
    type: 'wiese',
    near: 'dorf',
    v: 2,
    name: 'Obstwiese',
    text: 'Neben dem Dorf wachsen Apfelbäume in loser Runde. Die Kisten stehen schon bereit.'
  },
  {
    type: 'wiese',
    near: 'feld',
    v: 1,
    name: 'Blumenwiese',
    text: 'Am Feldrand blüht es bunt bis zum Rand, und drei Bienenstöcke brummen leise.'
  },
  {
    type: 'feld',
    near: 'dorf',
    v: 3,
    name: 'Gemüsebeete',
    text: 'Am Dorf wird aus dem Acker ein Garten mit Kohl und Kürbis in schnurgeraden Reihen.'
  },
  { type: 'feld', near: 'wasser', v: 4, name: 'Sonnenblumen', text: 'Am Wasser stehen Sonnenblumen und schauen der Sonne nach.' },
  {
    type: 'feld',
    near: 'wiese',
    v: 2,
    name: 'Lavendelfeld',
    text: 'Neben der Wiese ziehen sich violette Reihen, so weit die Kachel reicht. Man riecht es fast.'
  },
  {
    type: 'dorf',
    near: 'wasser',
    v: 3,
    name: 'Fischerdorf',
    gift: true,
    text: 'Am Wasser bauen die Leute einen Steg, ziehen das Boot an Land und hängen den Fang zum Trocknen auf.'
  },
  { type: 'dorf', near: 'feld', v: 1, name: 'Bauernhof', text: 'Neben dem Feld steht ein Hof mit Scheune, Heu und Koppel.' },
  { type: 'dorf', near: 'wiese', v: 2, name: 'Rundling', text: 'An der Wiese rücken vier Häuser um eine Linde zusammen.' },
  { type: 'berg', near: 'wasser', v: 3, name: 'Bergsee', text: 'Am Wasser sammelt sich zwischen den Gipfeln ein stiller See.' },
  {
    type: 'berg',
    near: 'berg',
    v: 2,
    name: 'Grat',
    text: 'Zwei Berge nebeneinander wachsen zu einem Grat zusammen. Von oben sieht man die ganze Insel.'
  },
  { type: 'berg', near: 'wald', v: 1, name: 'Einzelgipfel', text: 'Über dem Wald erhebt sich ein Berg, der ganz für sich steht.' },
  {
    type: 'wasser',
    near: 'dorf',
    v: 1,
    name: 'Ententeich',
    text: 'Am Dorf wird das Wasser zum Teich. Kaum liegt es still, schnattert es schon am Ufer.'
  },
  {
    type: 'wasser',
    near: 'wald',
    v: 2,
    name: 'Insel im See',
    text: 'Am Wald liegt ein Fleck Land im Wasser, gerade groß genug für eine Tanne.'
  }
];

// besondere Entdeckungen: Jahreszeit oder Nacht
RARES.push(
  {
    special: true,
    type: 'wald',
    key: 'gluehen',
    name: 'Glühwürmchenhain',
    when: n => n.night && n.cnt.wald >= 2,
    how: 'Wald neben zwei Wäldern, bei Nacht',
    hint: 'Tief im Wald beginnt es zu leuchten, sobald die Sonne weg ist.',
    text: 'Nachts steigen zwischen den Stämmen kleine Lichter auf, und die Pilze leuchten zurück.'
  },
  {
    special: true,
    type: 'wiese',
    key: 'bluete',
    name: 'Kirschblüte',
    when: n => n.season === 'spring' && n.has.wald,
    how: 'Wiese neben Wald, im Frühling',
    hint: 'Am Waldrand blüht es nur wenige Wochen im Jahr.',
    text: 'Für ein paar Wochen stehen die Bäume in Rosa, und der Boden darunter gleich mit.'
  },
  {
    special: true,
    type: 'feld',
    key: 'ernte',
    name: 'Erntefest',
    when: n => n.season === 'autumn' && n.has.dorf,
    how: 'Feld neben Dorf, im Herbst',
    hint: 'Im Herbst wird am Dorfrand nicht mehr gesät, sondern gefeiert.',
    text: 'Das Korn ist drin, die Kürbisse liegen bereit, und auf dem Stoppelfeld steht eine lange Tafel.'
  },
  {
    special: true,
    type: 'dorf',
    key: 'laternen',
    name: 'Laternenfest',
    when: n => n.night && n.has.dorf,
    how: 'Dorf neben Dorf, bei Nacht',
    hint: 'Wenn es dunkel wird, hängen Nachbardörfer Lichter zwischen die Häuser.',
    text: 'Zwischen den Häusern hängen bunte Laternen. Die Kinder dürfen heute länger aufbleiben.'
  },
  {
    special: true,
    type: 'berg',
    key: 'warte',
    name: 'Sternwarte',
    when: n => n.night && n.has.wald,
    how: 'Berg neben Wald, bei Nacht',
    hint: 'Wer nachts über die Baumwipfel schaut, will den Himmel sehen.',
    text: 'Über dem Wald steht eine Kuppel mit einem Spalt. Wer hineinschaut, sieht weiter als bis zum Inselrand.'
  },
  {
    special: true,
    type: 'wasser',
    key: 'eis',
    name: 'Eisfischer',
    when: n => n.season === 'winter' && n.has.dorf,
    how: 'Wasser neben Dorf, im Winter',
    hint: 'Wenn das Wasser trägt, holt das Dorf sein Abendessen von unten.',
    text: 'Drei Löcher im Eis, drei Hocker, eine Hütte zum Aufwärmen. Geredet wird wenig.'
  },
  {
    special: true,
    type: 'wasser',
    key: 'bad',
    name: 'Badestelle',
    when: n => n.season === 'summer' && n.has.wiese,
    how: 'Wasser neben Wiese, im Sommer',
    hint: 'An heißen Tagen zieht es alle von der Wiese ins Wasser.',
    text: 'Ein Steg, ein Floß, ein Sonnenschirm. Wer zuerst am Floß ist, hat gewonnen.'
  }
);

// Wüste
RARES.push(
  {
    type: 'wueste',
    key: 'duenen',
    name: 'Dünenmeer',
    when: n => n.cnt.wueste >= 3,
    how: 'Wüste mit drei Wüsten ringsum',
    hint: 'Wo nur noch Sand an Sand grenzt, beginnt er zu wandern.',
    text: 'Ringsum nichts als Sand. Der Wind kämmt ihn jeden Tag neu.'
  },
  {
    type: 'wueste',
    key: 'tempel',
    name: 'Felsentempel',
    when: n => n.has.berg && n.has.dorf,
    how: 'Wüste neben Berg und Dorf',
    hint: 'Zwischen Fels und Dorf hat jemand ein Tor in den Stein geschlagen.',
    text: 'Aus dem roten Fels tritt eine Fassade mit vier Säulen. Was dahinter liegt, weiß im Dorf jeder ein bisschen anders.'
  },
  {
    special: true,
    type: 'wueste',
    key: 'karawane',
    name: 'Nachtkarawane',
    when: n => n.night && n.has.dorf,
    how: 'Wüste neben Dorf, bei Nacht',
    hint: 'Wer durch den Sand zieht, wartet, bis die Sonne weg ist.',
    text: 'Drei Kamele, drei Laternen, ein Zelt für die Rast. Gereist wird, wenn es kühl ist.'
  }
);

// Wüste
REACTIONS.push(
  {
    type: 'wueste',
    near: 'wasser',
    v: 1,
    name: 'Oase',
    text: 'Wo die Wüste ans Wasser reicht, wachsen Palmen um einen Teich. Jemand hat schon sein Zelt aufgeschlagen.'
  },
  {
    type: 'wueste',
    near: 'dorf',
    v: 2,
    name: 'Karawanserei',
    gift: true,
    text: 'Am Rand des Dorfs steht ein ummauerter Hof mit Brunnen. Wer durch den Sand kommt, rastet hier.'
  },
  { type: 'wueste', near: 'berg', v: 3, name: 'Tafelberg', text: 'Am Gebirge bleibt vom Fels ein roter Klotz mit flachem Dach stehen.' },
  {
    type: 'wueste',
    near: 'wiese',
    v: 4,
    name: 'Kakteenhain',
    text: 'Zur Wiese hin reicht das bisschen Wasser für Kakteen. Im Frühjahr tragen sie rosa Blüten.'
  }
);

// Fluss
REACTIONS.push(
  {
    type: 'fluss',
    near: 'dorf',
    v: 1,
    name: 'Brücke',
    text: 'Wo ein Dorf am Fluss liegt, schlagen die Leute einen Steg hinüber. Abends brennt dort eine Laterne.'
  },
  {
    type: 'fluss',
    near: 'wald',
    v: 2,
    name: 'Auwald',
    text: 'Am Waldrand treten Weiden und Erlen bis ans Wasser und stehen mit den Füßen im Nassen.'
  },
  {
    type: 'fluss',
    near: 'wiese',
    v: 3,
    name: 'Flussaue',
    text: 'Neben der Wiese läuft der Fluss breit und flach, und die Blumen wachsen bis ans Ufer.'
  }
);
/* ---------- Besondere Entdeckungen: sie hängen an Jahreszeit oder Nacht, also an Umständen, die nicht jede Partie bietet ---------- */
function figure(cx, cz, x, y, z, hex, rand) {
  L.blob.push({ m: m4(cx + x, y + 0.045, cz + z, 0.026, 0.045, 0.023), c: shade(hex, rand, 0.1) });
  L.blob.push({ m: m4(cx + x, y + 0.108, cz + z, 0.019, 0.02, 0.019), c: col('#F1C9A5') });
}
function lantern(cx, cz, x, y, z, hex) {
  L.blob.push({ m: m4(cx + x, y, cz + z, 0.026, 0.032, 0.026), c: col(hex) });
  W.main && addGlow(new THREE.Vector3(cx + x, y, cz + z));
}
rare('wasser', 'eis', (g, P, cx, cz, rand) => {
  // Eisfischer
  shore(cx, cz, rand, 4, 2, 0);
  const a0 = rand() * TAU;
  for (let i = 0; i < 3; i++) {
    const [x, z] = turn(0.34, 0, a0 + i * 2.1);
    add(new THREE.CylinderGeometry(0.085, 0.085, 0.004, 16), tint('#16394F'), x, -0.107, z, g, false);
    add(new THREE.TorusGeometry(0.09, 0.012, 6, 18), tint('#E8F4F8'), x, -0.104, z, g, false).rotation.x = Math.PI / 2;
    const [fx, fz] = turn(0.47, 0, a0 + i * 2.1 + 0.25);
    figure(cx, cz, fx, -0.11, fz, ['#C8402F', '#2F6B9A', '#E9C46A'][i], rand);
    part('wood', P, fx, -0.1, fz + 0.03, 0.05, 0.02, 0.04);
    const R = P.clone().multiply(m4((x + fx) / 2, -0.03, (z + fz) / 2, 1, 1, 1, -(a0 + i * 2.1 + 0.25) + Math.PI / 2, 0, 0.9));
    part('timber', R, 0, 0, 0, 0.006, 0.16, 0.006);
  }
  const [hx, hz] = turn(0.12, 0, a0 + 4.6),
    H = P.clone().multiply(m4(hx, -0.11, hz, 2.3, 2.3, 2.3, a0));
  part('wood', H, 0, 0.06, 0, 0.14, 0.12, 0.12);
  part('plain', H, 0, 0.135, 0, 0.17, 0.03, 0.15, 0, 0, 0, col('#B9503B'));
  part('timber', H, 0, 0.04, 0.062, 0.04, 0.08, 0.006);
  part('wood', H, 0.14, 0.012, 0.02, 0.1, 0.012, 0.04, 0.4);
  lantern(cx, cz, hx, 0.02, hz + 0.1, '#F2A23C');
  // Wimpelmast neben der Hütte: aus der Ferne das Erkennungszeichen
  part('timber', H, -0.1, 0.2, -0.05, 0.012, 0.4, 0.012);
  part('plain', H, -0.06, 0.37, -0.05, 0.08, 0.045, 0.006, 0, 0, 0, col('#D8362C'));
  for (let k = 0; k < 4; k++) {
    const [sx, sz] = turn(0.62 + rand() * 0.12, 0, a0 + 1 + k * 1.5),
      r = 0.07 + rand() * 0.03;
    L.blob.push({ m: m4(cx + sx, -0.1, cz + sz, r, r * 0.55, r), c: col('#F4F9FB') });
  }
});
rare('feld', 'ernte', (g, P, cx, cz, rand) => {
  // Erntefest auf dem Stoppelfeld
  const a = (Math.floor(rand() * 3) * Math.PI) / 3;
  for (let zi = -0.8; zi <= 0.81; zi += 0.13) {
    const half = (Math.abs(zi) <= 0.5 ? 0.86 : (0.86 * (1 - Math.abs(zi))) / 0.5) * 0.93;
    if (half < 0.08) continue;
    const [rx, rz] = turn(0, zi, a);
    L.ridge.push({ m: m4(cx + rx, 0.008, cz + rz, half * 2, 1, 1.1, a), c: shade('#C9A24A', rand, 0.16) });
  }
  for (let i = 0; i < 5; i++) {
    const an = a + 0.5 + i * 1.26,
      b = add(new THREE.CylinderGeometry(0.065, 0.065, 0.095, 16), M.hay, Math.cos(an) * 0.6, 0.068, Math.sin(an) * 0.6, g);
    b.rotation.set(0, an, Math.PI / 2);
  }
  const T = P.clone().multiply(m4(0, 0, 0, 1, 1, 1, a + 0.4));
  part('woodLight', T, 0, 0.07, 0, 0.42, 0.014, 0.1);
  for (const sx of [-0.18, 0.18]) part('timber', T, sx, 0.035, 0, 0.014, 0.07, 0.08);
  for (const sz of [-0.1, 0.1]) {
    part('wood', T, 0, 0.04, sz, 0.4, 0.012, 0.04);
    for (let k = 0; k < 3; k++) {
      const v = at(T, -0.13 + k * 0.13, 0, sz);
      figure(
        cx,
        cz,
        v.x - cx,
        0.045,
        v.z - cz,
        ['#C8402F', '#2F6B9A', '#4E8F45', '#E9C46A', '#8E5BA6', '#D9772E'][k + (sz > 0 ? 3 : 0)],
        rand
      );
    }
  }
  // Erntekrone: ein Mast mit goldenem Kranz und vier Wimpelschnüren, damit das Fest von weitem zu sehen ist
  {
    const [mx, mz] = turn(0.36, 0, a + 2.2);
    part('timber', P, mx, 0.3, mz, 0.022, 0.6, 0.022);
    const crown = add(new THREE.TorusGeometry(0.095, 0.03, 8, 20), tint('#E3B23C'), mx, 0.6, mz, g);
    crown.rotation.x = Math.PI / 2;
    L.blob.push({ m: m4(cx + mx, 0.66, cz + mz, 0.03, 0.03, 0.03), c: col('#D8362C') });
    const flags = ['#D8362C', '#F4F1E4', '#2F6B9A', '#E9C46A', '#4E8F45'];
    for (let line = 0; line < 4; line++) {
      const [ex, ez] = turn(0.5, 0, a + 2.2 + 0.4 + line * 1.57);
      for (let k = 1; k <= 5; k++) {
        const u = k / 6;
        part(
          'plain',
          P,
          mx + ex * u,
          0.58 - 0.5 * u * u,
          mz + ez * u,
          0.04,
          0.034,
          0.008,
          a + line * 1.57,
          0,
          0,
          col(flags[(k + line) % 5])
        );
      }
    }
  }
  for (let k = 0; k < 5; k++) {
    const v = at(T, -0.16 + k * 0.08, 0.085, 0);
    L.blob.push({ m: m4(v.x, v.y, v.z, 0.014, 0.012, 0.014), c: col(k % 2 ? '#E0802E' : '#D8362C') });
  }
  for (let k = 0; k < 9; k++) {
    const [x, z] = randHex(rand, 0.75);
    if (Math.hypot(x, z) < 0.32) continue;
    const r = 0.03 + rand() * 0.016;
    L.blob.push({ m: m4(cx + x, r * 0.7, cz + z, r, r * 0.75, r), c: shade('#E0802E', rand, 0.18) });
  }
  const p1 = at(T, -0.34, 0, -0.26),
    p2 = at(T, 0.34, 0, -0.26);
  for (const p of [p1, p2]) part('timber', P, p.x - cx, 0.15, p.z - cz, 0.012, 0.3, 0.012);
  ['#D8362C', '#F2C94C', '#3F8FC8', '#F4F1E8', '#D8362C', '#F2C94C', '#3F8FC8'].forEach((hex, k) => {
    const t = (k + 0.5) / 7,
      sag = Math.sin(t * Math.PI) * 0.04;
    part(
      'plain',
      P,
      p1.x - cx + (p2.x - p1.x) * t,
      0.275 - sag,
      p1.z - cz + (p2.z - p1.z) * t,
      0.03,
      0.035,
      0.004,
      -(a + 0.4),
      0,
      0,
      col(hex)
    );
  });
});
rare('wiese', 'bluete', (g, P, cx, cz, rand) => {
  // Kirschblüte
  tufts(cx, cz, rand, 60, '#74B352');
  const a0 = rand() * TAU;
  for (let i = 0; i < 5; i++) {
    const [x, z] = turn(i === 4 ? 0.05 : 0.5, 0, a0 + i * 1.57),
      s = 1.15 + rand() * 0.35;
    leafTree(cx + x, cz + z, s, rand);
    for (let k = 0; k < 9; k++) {
      const b = rand() * TAU,
        r = (0.05 + rand() * 0.11) * s;
      L.blob.push({
        m: m4(cx + x + Math.cos(b) * r, (0.27 + rand() * 0.2) * s, cz + z + Math.sin(b) * r, 0.05 * s, 0.045 * s, 0.05 * s, rand() * 3),
        c: shade(rand() < 0.7 ? '#F6B6CC' : '#FFF1F5', rand, 0.1)
      });
    }
    for (let k = 0; k < 14; k++) {
      const b = rand() * TAU,
        r = rand() * 0.24;
      L.flower.push({
        m: m4(cx + x + Math.cos(b) * r, 0.012, cz + z + Math.sin(b) * r, 0.7, 0.5, 0.7),
        c: col(rand() < 0.7 ? '#F6B6CC' : '#FFFFFF')
      });
    }
  }
  const [bx, bz] = turn(0.28, 0, a0 + 0.8);
  part('wood', P, bx, 0.045, bz, 0.2, 0.014, 0.06, a0);
  for (const s of [-0.07, 0.07]) {
    const [ox, oz] = turn(s, 0, -a0);
    part('timber', P, bx + ox, 0.02, bz + oz, 0.014, 0.04, 0.05, a0);
  }
  scatter(cx, cz, rand, 1, 2, 0.28);
});
rare('wasser', 'bad', (g, P, cx, cz, rand) => {
  // Badestelle
  shore(cx, cz, rand, 6, 2, 2);
  const a0 = rand() * TAU,
    [sx, sz] = turn(0.5, 0, a0);
  add(new THREE.CylinderGeometry(0.34, 0.37, 0.1, 18), M.path, sx, -0.07, sz, g);
  const [ux, uz] = turn(0.56, 0.1, a0);
  add(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 6), M.timber, ux, 0.08, uz, g);
  const um = add(new THREE.ConeGeometry(0.13, 0.06, 10), tint('#D8362C'), ux, 0.2, uz, g);
  um.rotation.y = rand();
  add(new THREE.ConeGeometry(0.07, 0.034, 10), tint('#F4F1E8'), ux, 0.216, uz, g);
  for (const [tx, tz, hex] of [
    [0.44, -0.12, '#3F8FC8'],
    [0.62, -0.1, '#F2C94C']
  ]) {
    const [x, z] = turn(tx, tz, a0);
    part('plain', P, x, -0.016, z, 0.06, 0.006, 0.12, -a0 + 0.3, 0, 0, col(hex));
  }
  const J = P.clone().multiply(m4(0, 0, 0, 1, 1, 1, -a0));
  part('wood', J, 0.12, -0.07, 0, 0.36, 0.014, 0.09);
  for (const s of [0, 0.16, -0.04]) part('timber', J, 0.12 + s, -0.12, 0.04, 0.014, 0.1, 0.014);
  const [rx, rz] = turn(-0.34, 0.1, a0);
  part('woodLight', P, rx, -0.095, rz, 0.2, 0.02, 0.2, a0);
  part('timber', P, rx, -0.02, rz, 0.008, 0.14, 0.008);
  part('plain', P, rx + 0.03, 0.03, rz, 0.06, 0.035, 0.004, 0, 0, 0, col('#D8362C'));
  for (let i = 0; i < 4; i++) {
    const [x, z] = turn(-0.05 + rand() * 0.2, -0.3 + i * 0.2, a0);
    L.blob.push({ m: m4(cx + x, -0.1, cz + z, 0.016, 0.016, 0.016), c: col('#F1C9A5') });
  }
  const [fx, fz] = turn(0.4, 0.05, a0);
  figure(cx, cz, fx, -0.02, fz, '#2F9A7A', rand);
});
rare('dorf', 'laternen', (g, P, cx, cz, rand) => {
  // Laternenfest
  VARIANTS.dorf[2][1](g, P, cx, cz, rand);
  const tones = ['#F2A23C', '#E7503C', '#F6D365'],
    a0 = rand() * TAU,
    posts = [0, 1, 2, 3].map(i => turn(0.3, 0, a0 + (i * TAU) / 4));
  for (const [x, z] of posts) part('timber', P, x, 0.13, z, 0.012, 0.26, 0.012);
  posts.forEach(([x, z], i) => {
    const [x2, z2] = posts[(i + 1) % 4];
    for (let k = 1; k <= 3; k++) {
      const t = k / 4;
      lantern(cx, cz, x + (x2 - x) * t, 0.24 - Math.sin(t * Math.PI) * 0.04, z + (z2 - z) * t, tones[(i + k) % 3]);
    }
  });
});
rare('wald', 'gluehen', (g, P, cx, cz, rand) => {
  // Glühwürmchenhain
  VARIANTS.wald[1][1](g, P, cx, cz, rand);
  for (let i = 0; i < 12; i++) {
    const [x, z] = randHex(rand, 0.8);
    W.main && addGlow(new THREE.Vector3(cx + x, 0.08 + rand() * 0.45, cz + z));
  }
  for (let i = 0; i < 9; i++) {
    const [x, z] = randHex(rand, 0.8);
    L.blob.push({ m: m4(cx + x, 0.03, cz + z, 0.018, 0.012, 0.018), c: col('#8FF0DA') });
    L.blob.push({ m: m4(cx + x, 0.014, cz + z, 0.006, 0.014, 0.006), c: col('#E8F6F2') });
  }
});
rare('berg', 'warte', (g, P, cx, cz, rand) => {
  // Sternwarte
  const a = mountain(
    g,
    cx,
    cz,
    rand,
    [
      [-0.26, -0.34, 0.46, 1.15],
      [0.38, -0.38, 0.3, 0.6],
      [-0.58, 0.16, 0.2, 0.3]
    ],
    8,
    4,
    [0.14, 0.36, 0.3]
  );
  const [lx, lz] = turn(0.14, 0.36, a);
  add(new THREE.CylinderGeometry(0.2, 0.22, 0.03, 16), M.plinth, lx, 0.015, lz, g);
  add(new THREE.CylinderGeometry(0.12, 0.13, 0.15, 16), M.wall, lx, 0.1, lz, g);
  add(new THREE.SphereGeometry(0.125, 16, 10, 0, TAU, 0, Math.PI / 2), tint('#E6ECEE'), lx, 0.175, lz, g);
  const S = P.clone().multiply(m4(lx, 0.175, lz, 1, 1, 1, rand() * TAU));
  part('timber', S, 0, 0.07, 0.06, 0.035, 0.14, 0.1, 0, -0.6, 0);
  part('wood', S, 0, 0.12, 0.12, 0.022, 0.022, 0.14, 0, -0.6, 0);
  part('win', P, lx, 0.09, lz + 0.128, 0.04, 0.05, 0.008);
  W.main && addGlow(new THREE.Vector3(cx + lx, 0.1, cz + lz + 0.14));
});
/* ---------- Wüste: die siebte Landschaft, freigeschaltet über das Reisetagebuch. Sie liebt Wasser und Dörfer und lässt Feld und Wald daneben verdorren. ---------- */
M.sand = tmat('#E6C88E', rep(TX.speckle, 2, 2), 0.012);
M.redrock = tmat('#C8754E', rep(TX.speckle, 2, 2), 0.03, { flatShading: true });
addSeason(M.sand, 0);
addSeason(M.redrock, 5);
let DCX = 0,
  DCZ = 0; // Mittelpunkt der Kachel, die gerade entsteht: Dünen, Kakteen und Palmen landen als Instanzen in den gemeinsamen Listen
function dune(g, x, z, r, h, rot) {
  L.blob.push({ m: m4(DCX + x, -0.004, DCZ + z, r, h, r * 0.62, rot), c: col('#E9CD95') });
}
function cactus(g, x, z, s, rand, bloom) {
  const P = m4(DCX + x, 0, DCZ + z, 1, 1, 1, rand() * TAU),
    c = shade('#4E8C58', rand, 0.12);
  part('plain', P, 0, 0.125 * s, 0, 0.05 * s, 0.25 * s, 0.05 * s, 0, 0, 0, c);
  const n = rand() < 0.75 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const d = i ? -1 : 1,
      y = (0.1 + rand() * 0.06) * s;
    part('plain', P, d * 0.045 * s, y, 0, 0.06 * s, 0.03 * s, 0.03 * s, 0, 0, 0, c);
    part('plain', P, d * 0.07 * s, y + 0.04 * s, 0, 0.03 * s, 0.09 * s, 0.03 * s, 0, 0, 0, c);
  }
  if (bloom) L.flower.push({ m: m4(DCX + x, 0.262 * s, DCZ + z, 1.1 * s, 0.9 * s, 1.1 * s), c: col('#F06FA4') });
}
function palm(g, x, z, s, rand) {
  const lean = (rand() - 0.5) * 0.3,
    P = m4(DCX + x, 0, DCZ + z, 1, 1, 1, rand() * TAU, 0, lean),
    green = shade('#3F8A4A', rand, 0.12);
  part('wood', P, 0, 0.17 * s, 0, 0.03 * s, 0.34 * s, 0.03 * s);
  for (let i = 0; i < 7; i++) {
    const F = P.clone().multiply(m4(0, 0.335 * s, 0, 1, 1, 1, (i * TAU) / 7 + rand() * 0.3));
    part('plain', F, 0.09 * s, -0.018 * s, 0, 0.19 * s, 0.008 * s, 0.045 * s, 0, 0, -0.42, green);
  }
  part('plain', P, 0, 0.33 * s, 0, 0.034 * s, 0.03 * s, 0.034 * s, 0, 0, 0, col('#7A5638'));
}
function camel(cx, cz, x, z, rot, rand) {
  const tone = shade('#C9995A', rand, 0.1),
    at2 = (lx, ly, lz) => {
      const [ox, oz] = turn(lx, lz, rot);
      return [cx + x + ox, ly, cz + z + oz];
    };
  L.blob.push({ m: m4(...at2(0, 0.085, 0), 0.036, 0.034, 0.064, rot), c: tone });
  L.blob.push({ m: m4(...at2(0, 0.125, -0.006), 0.022, 0.024, 0.026, rot), c: tone });
  L.blob.push({ m: m4(...at2(0, 0.125, 0.06), 0.012, 0.04, 0.014, rot, 0.5), c: tone });
  L.blob.push({ m: m4(...at2(0, 0.165, 0.082), 0.014, 0.014, 0.022, rot), c: tone });
  for (const [lx, lz] of [
    [-0.02, -0.04],
    [0.02, -0.04],
    [-0.02, 0.04],
    [0.02, 0.04]
  ])
    L.blob.push({ m: m4(...at2(lx, 0.03, lz), 0.007, 0.034, 0.007), c: tone });
  L.blob.push({ m: m4(...at2(0, 0.118, -0.006), 0.03, 0.012, 0.03, rot), c: col('#B8432F') });
}
function dry(cx, cz, rand, n) {
  for (let i = 0; i < n; i++) {
    const [x, z] = randHex(rand, 0.85);
    L.tuft.push({
      m: m4(cx + x, 0.035, cz + z, 1.2, 0.7 + rand() * 0.5, 1.2, rand() * TAU, (rand() - 0.5) * 0.5, (rand() - 0.5) * 0.5),
      c: shade('#C2A862', rand, 0.2)
    });
  }
}
VARIANTS.wueste = [
  [
    1,
    (g, P, cx, cz, rand) => {
      // Dünen
      const a0 = rand() * TAU;
      for (let i = 0; i < 3; i++) {
        const [x, z] = turn(0.36, 0, a0 + i * 2.1 + rand() * 0.4);
        dune(g, x, z, 0.3 + rand() * 0.12, 0.09 + rand() * 0.06, a0 + 0.4);
      }
      const [kx, kz] = turn(0.6, 0, a0 + 1);
      cactus(g, kx, kz, 1 + rand() * 0.3, rand);
      if (rand() < 0.6) {
        const [k2x, k2z] = turn(0.5, 0, a0 + 4.1);
        cactus(g, k2x, k2z, 0.75, rand);
      }
      for (let i = 0; i < 4; i++) {
        const [x, z] = randHex(rand, 0.8);
        rockAt(cx + x, 0, cz + z, 0.4 + rand() * 0.5, rand, 0.7);
      }
      dry(cx, cz, rand, 14);
    }
  ],
  [
    0,
    (g, P, cx, cz, rand) => {
      // Oase
      const a0 = rand() * TAU;
      add(new THREE.CylinderGeometry(0.44, 0.46, 0.012, 22), tint('#8DBB62'), 0, 0.006, 0, g, false);
      add(new THREE.CylinderGeometry(0.27, 0.27, 0.014, 22), waterMat, 0, 0.012, 0, g, false).scale.z = 0.8;
      for (let i = 0; i < 5; i++) {
        const [x, z] = turn(0.36 + rand() * 0.06, 0, a0 + i * 1.26);
        palm(g, x, z, 1 + rand() * 0.45, rand);
      }
      for (let k = 0; k < 8; k++) {
        const b = rand() * TAU;
        L.reed.push({ m: m4(cx + Math.cos(b) * 0.25, 0.06, cz + Math.sin(b) * 0.2, 1, 0.7, 1), c: shade('#6C9A4A', rand, 0.3) });
      }
      const [tx, tz] = turn(0.66, 0, a0 + 0.6);
      const tent = add(new THREE.ConeGeometry(0.11, 0.13, 4), M.sail, tx, 0.065, tz, g);
      tent.rotation.y = a0;
      const [dx, dz] = turn(0.66, 0, a0 + 3.4);
      dune(g, dx, dz, 0.26, 0.08, a0);
      tufts(cx, cz, rand, 40, '#7DB957', [[0, 0, 0.26]]);
      flowers(cx, cz, rand, 14, ['#FFFFFF', '#F59AC0'], undefined, 0.45);
    }
  ],
  [
    0,
    (g, P, cx, cz, rand) => {
      // Karawanserei
      const a0 = (Math.floor(rand() * 6) * Math.PI) / 3,
        Q = P.clone().multiply(m4(0, 0, 0, 1, 1, 1, a0)),
        wall = col('#E9D3A6'),
        roof = col('#D9BE8A');
      add(new THREE.CylinderGeometry(0.62, 0.63, 0.01, 6), M.path, 0, 0.005, 0, g, false);
      for (const [x, z, w, d] of [
        [0, -0.36, 0.78, 0.05],
        [0, 0.36, 0.3, 0.05],
        [-0.31, 0.36, 0.16, 0.05],
        [0.31, 0.36, 0.16, 0.05],
        [-0.39, 0, 0.05, 0.77],
        [0.39, 0, 0.05, 0.77]
      ])
        part('plain', Q, x, 0.075, z, w, 0.15, d, 0, 0, 0, wall);
      for (const [x, z] of [
        [-0.39, -0.36],
        [0.39, -0.36],
        [-0.39, 0.36],
        [0.39, 0.36]
      ])
        part('plain', Q, x, 0.1, z, 0.1, 0.2, 0.1, 0, 0, 0, roof);
      part('plain', Q, -0.22, 0.09, -0.24, 0.26, 0.18, 0.18, 0, 0, 0, wall);
      part('plain', Q, 0.2, 0.07, -0.24, 0.28, 0.14, 0.18, 0, 0, 0, wall);
      const dome = at(Q, -0.22, 0.18, -0.24);
      add(new THREE.SphereGeometry(0.085, 12, 8, 0, TAU, 0, Math.PI / 2), tint('#F3EBD8'), dome.x - cx, dome.y, dome.z - cz, g);
      part('win', Q, -0.22, 0.09, -0.148, 0.04, 0.07, 0.006);
      part('win', Q, 0.2, 0.07, -0.148, 0.04, 0.06, 0.006);
      part('timber', Q, 0, 0.06, 0.362, 0.1, 0.12, 0.02);
      const well = at(Q, 0.12, 0, 0.08);
      add(new THREE.CylinderGeometry(0.05, 0.055, 0.05, 12), M.plinth, well.x - cx, 0.025, well.z - cz, g);
      add(new THREE.CylinderGeometry(0.038, 0.038, 0.01, 12), waterMat, well.x - cx, 0.052, well.z - cz, g, false);
      const c1 = at(Q, -0.14, 0, 0.14);
      camel(cx, cz, c1.x - cx, c1.z - cz, a0 + 1.2, rand);
      for (const [x, z] of [
        [0.6, 0.5],
        [-0.62, 0.42]
      ]) {
        const v = at(Q, x, 0, z);
        palm(g, v.x - cx, v.z - cz, 1.1 + rand() * 0.3, rand);
      }
      W.main && addGlow(at(Q, 0, 0.1, 0.4));
      W.main && CUR.emitters.push(at(Q, 0.2, 0.2, -0.24));
      dry(cx, cz, rand, 8);
    }
  ],
  [
    0,
    (g, P, cx, cz, rand) => {
      // Tafelberg
      const a0 = rand() * TAU;
      const m1 = add(new THREE.CylinderGeometry(0.4, 0.5, 0.42, 7), M.redrock, -0.06, 0.21, -0.1, g);
      m1.rotation.y = a0;
      const m1b = add(new THREE.CylinderGeometry(0.5, 0.62, 0.12, 7), M.redrock, -0.06, 0.06, -0.1, g);
      m1b.rotation.y = a0 + 0.3;
      const [x2, z2] = turn(0.52, 0.34, a0);
      const m2 = add(new THREE.CylinderGeometry(0.15, 0.2, 0.3, 6), M.redrock, x2, 0.15, z2, g);
      m2.rotation.y = a0 + 1;
      const [x3, z3] = turn(-0.5, 0.46, a0);
      add(new THREE.CylinderGeometry(0.06, 0.1, 0.4, 5), M.redrock, x3, 0.2, z3, g);
      for (let i = 0; i < 6; i++) {
        const [x, z] = randHex(rand, 0.85);
        rockAt(cx + x, 0, cz + z, 0.4 + rand() * 0.5, rand, 0.62);
      }
      const [kx, kz] = turn(0.1, 0.66, a0);
      cactus(g, kx, kz, 0.9, rand);
      dry(cx, cz, rand, 10);
    }
  ],
  [
    0,
    (g, P, cx, cz, rand) => {
      // Kakteenhain
      for (let i = 0, n = 0; i < 40 && n < 11; i++) {
        const [x, z] = randHex(rand, 0.8);
        cactus(g, x, z, 0.7 + rand() * 0.8, rand, rand() < 0.7);
        n++;
      }
      for (let i = 0; i < 3; i++) {
        const [x, z] = randHex(rand, 0.8);
        rockAt(cx + x, 0, cz + z, 0.4 + rand() * 0.4, rand, 0.7);
      }
      tufts(cx, cz, rand, 30, '#9DB25E');
      flowers(cx, cz, rand, 22, ['#F06FA4', '#FFD84D', '#FFFFFF']);
      dry(cx, cz, rand, 10);
    }
  ]
];
rare('wueste', 'duenen', (g, P, cx, cz, rand) => {
  // Dünenmeer
  const a0 = rand() * TAU;
  for (let i = 0; i < 6; i++) {
    const [x, z] = turn(i === 5 ? 0.02 : 0.48, 0, a0 + i * 1.26);
    dune(g, x, z, 0.36 + rand() * 0.14, 0.14 + rand() * 0.1, a0 + 0.3 + (rand() - 0.5) * 0.3);
  }
  for (let zi = -0.7; zi <= 0.71; zi += 0.2) {
    const half = Math.abs(zi) <= 0.5 ? 0.8 : (0.8 * (1 - Math.abs(zi))) / 0.5;
    if (half < 0.1) continue;
    const [rx, rz] = turn(0, zi, a0 + 0.3);
    L.ridge.push({ m: m4(cx + rx, 0.004, cz + rz, half * 2, 0.5, 0.5, a0 + 0.3), c: shade('#D9B878', rand, 0.08) });
  }
  const [tx, tz] = turn(0.74, 0, a0 + 0.63);
  part('timber', P, tx, 0.09, tz, 0.014, 0.18, 0.014, 0, 0, 0.2);
  part('timber', P, tx + 0.025, 0.15, tz, 0.01, 0.08, 0.01, 0, 0, -0.9);
});
rare('wueste', 'tempel', (g, P, cx, cz, rand) => {
  // Felsentempel
  const a0 = (Math.floor(rand() * 6) * Math.PI) / 3,
    Q = P.clone().multiply(m4(0, 0, 0, 1, 1, 1, a0)),
    put = (geo, mat2, x, y, z) => {
      const v = at(Q, x, y, z),
        o = add(geo, mat2, v.x - cx, v.y, v.z - cz, g);
      o.rotation.y = a0;
      return o;
    };
  put(new THREE.BoxGeometry(1.05, 0.62, 0.5), M.redrock, 0, 0.31, -0.42);
  put(new THREE.CylinderGeometry(0.3, 0.42, 0.5, 6), M.redrock, -0.5, 0.25, -0.2);
  put(new THREE.CylinderGeometry(0.24, 0.36, 0.4, 6), M.redrock, 0.52, 0.2, -0.16);
  put(new THREE.BoxGeometry(0.56, 0.4, 0.06), M.sand, 0, 0.22, -0.15);
  put(new THREE.BoxGeometry(0.62, 0.05, 0.1), M.sand, 0, 0.44, -0.13);
  put(new THREE.BoxGeometry(0.16, 0.24, 0.04), tint('#3A2A22'), 0, 0.14, -0.118);
  for (const x of [-0.22, -0.1, 0.1, 0.22]) put(new THREE.CylinderGeometry(0.022, 0.026, 0.36, 8), M.sand, x, 0.2, -0.09);
  for (let k = 0; k < 3; k++) put(new THREE.BoxGeometry(0.6 - k * 0.08, 0.025, 0.08), M.sand, 0, 0.0125 + k * 0.025, 0.04 - k * 0.05);
  const p = at(Q, 0.5, 0, 0.5);
  palm(g, p.x - cx, p.z - cz, 1.1, rand);
  const d = at(Q, -0.4, 0, 0.5);
  dune(g, d.x - cx, d.z - cz, 0.3, 0.09, a0);
  for (let i = 0; i < 4; i++) {
    const [x, z] = randHex(rand, 0.85);
    if (z < 0) continue;
    rockAt(cx + x, 0, cz + z, 0.4 + rand() * 0.4, rand, 0.62);
  }
});
rare('wueste', 'karawane', (g, P, cx, cz, rand) => {
  // Nachtkarawane
  const a0 = rand() * TAU;
  for (let i = 0; i < 3; i++) {
    const [x, z] = turn(0.5, 0, a0 + 1.6 + i * 1.5);
    dune(g, x, z, 0.3 + rand() * 0.1, 0.1 + rand() * 0.05, a0);
  }
  for (let i = 0; i < 3; i++) {
    const [x, z] = turn(-0.3 + i * 0.28, -0.12 + Math.sin(i) * 0.05, a0);
    camel(cx, cz, x, z, a0 - Math.PI / 2, rand);
    const [lx, lz] = turn(-0.3 + i * 0.28, -0.12 + Math.sin(i) * 0.05 - 0.07, a0);
    lantern(cx, cz, lx, 0.15, lz, '#F2A23C');
  }
  const [fx, fz] = turn(0.5, -0.1, a0);
  figure(cx, cz, fx, 0, fz, '#2F6B9A', rand);
  const [tx, tz] = turn(0.1, 0.42, a0);
  const tent = add(new THREE.ConeGeometry(0.13, 0.15, 4), M.sail, tx, 0.075, tz, g);
  tent.rotation.y = a0;
  const [cfx, cfz] = turn(-0.16, 0.4, a0);
  for (let k = 0; k < 6; k++) rockAt(cx + cfx + Math.cos(k * 1.05) * 0.06, 0, cz + cfz + Math.sin(k * 1.05) * 0.06, 0.24, rand, 0.6);
  lantern(cx, cz, cfx, 0.03, cfz, '#F2A23C');
  dry(cx, cz, rand, 8);
});
/* ---------- Fluss: die achte Landschaft. Sein Lauf zeigt auf jeden Fluss und jedes Wasser nebenan, deshalb wird er neu gebaut, sobald ein solcher Nachbar dazukommt. ---------- */
// Welche der sechs Seiten (Reihenfolge wie DIRS) der Fluss gerade erreicht; gesetzt beim Aufbau auf der Insel, sonst leer
let riverArms = null;
const joinsRiver = t => !!t && (t.type === 'fluss' || t.type === 'wasser');
// Winkel der sechs Seiten in der Reihenfolge von DIRS; erst beim ersten Bau berechnet, weil DIRS später geladen wird
let riverAngles = null;
const RIVER_ANGLES = () => riverAngles || (riverAngles = DIRS.map(([q, r]) => Math.atan2(1.5 * r, 1.732 * (q + r / 2))));
const RIVER_BANK = '#D8C79A';
// zeichnet Ufer und Wasser und gibt die Winkel der Arme zurück, damit die Varianten ihren Schmuck daneben setzen können
function riverBed(P, cx, cz, rand) {
  let arms = riverArms ? RIVER_ANGLES().filter((a, i) => riverArms[i]) : [RIVER_ANGLES()[0], RIVER_ANGLES()[1]]; // Vorschaubilder: ein gerader Lauf
  const spring = !arms.length;
  if (spring) arms = [RIVER_ANGLES()[Math.floor(rand() * 6)]]; // ohne Anschluss: eine Quelle mit kurzem Bach
  const len = spring ? 0.5 : 0.88 * R;
  for (const a of arms) {
    const x = Math.cos(a) * len * 0.5,
      z = Math.sin(a) * len * 0.5;
    part('plain', P, x, 0.004, z, len, 0.012, 0.36, -a, 0, 0, col(RIVER_BANK));
    part('stream', P, x, 0.01, z, len, 0.014, 0.24, -a);
  }
  const pool = spring ? 0.24 : arms.length > 2 ? 0.2 : 0.15;
  L.blob.push({ m: m4(cx, 0.002, cz, pool + 0.07, 0.014, pool + 0.07), c: col(RIVER_BANK) });
  for (const turnBy of [0, Math.PI / 4]) part('stream', P, 0, 0.01, 0, pool * 1.7, 0.014, pool * 1.7, turnBy);
  // Kiesel am Ufer
  for (const a of arms)
    for (let k = 0; k < 3; k++) {
      const d = 0.2 + rand() * 0.55,
        side = rand() < 0.5 ? 1 : -1,
        [x, z] = [Math.cos(a) * d - Math.sin(a) * 0.2 * side, Math.sin(a) * d + Math.cos(a) * 0.2 * side];
      rockAt(cx + x, 0.012, cz + z, 0.22 + rand() * 0.2, rand, 0.62);
    }
  return arms;
}
// freie Stellen abseits des Wassers
function riverSpots(arms, rand, n, min) {
  const out = [];
  for (let guard = 0; out.length < n && guard < 80; guard++) {
    const [x, z] = randHex(rand, 0.8),
      d = Math.hypot(x, z),
      a = Math.atan2(z, x);
    const near = arms.some(b => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 0.5 / Math.max(d, 0.25));
    if (d < (min || 0.3) || near) continue;
    out.push([x, z]);
  }
  return out;
}
VARIANTS.fluss = [
  [
    1,
    (g, P, cx, cz, rand) => {
      // Flusslauf zwischen Gras und Schilf
      const arms = riverBed(P, cx, cz, rand);
      tufts(cx, cz, rand, 55, '#5FA045', [[0, 0, 0.3]]);
      for (const [x, z] of riverSpots(arms, rand, 2, 0.45)) leafTree(cx + x, cz + z, 0.8 + rand() * 0.3, rand);
      for (const [x, z] of riverSpots(arms, rand, 3)) bush(cx + x, 0, cz + z, 1.1, rand);
    }
  ],
  [
    0,
    (g, P, cx, cz, rand) => {
      // Brücke: ein Holzsteg über den ersten Arm, daneben ein Weg
      const arms = riverBed(P, cx, cz, rand),
        a = arms[0],
        B = P.clone().multiply(m4(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42, 1, 1, 1, -a + Math.PI / 2));
      part('wood', B, 0, 0.06, 0, 0.62, 0.02, 0.16);
      for (const s of [-1, 1]) {
        part('timber', B, 0, 0.11, 0.075 * s, 0.6, 0.012, 0.012);
        for (const px of [-0.28, 0, 0.28]) part('timber', B, px, 0.08, 0.075 * s, 0.014, 0.07, 0.014);
        part('wood', B, 0.36 * s, 0.03, 0, 0.12, 0.02, 0.16, 0, 0, -0.35 * s);
      }
      tufts(cx, cz, rand, 40, '#5FA045', [[0, 0, 0.3]]);
      for (const [x, z] of riverSpots(arms, rand, 2, 0.5)) bush(cx + x, 0, cz + z, 1.2, rand);
      lamp(P, Math.cos(a) * 0.42 - Math.sin(a) * 0.4, Math.sin(a) * 0.42 + Math.cos(a) * 0.4);
    }
  ],
  [
    0,
    (g, P, cx, cz, rand) => {
      // Auwald: Weiden und Erlen dicht am Wasser
      const arms = riverBed(P, cx, cz, rand);
      tufts(cx, cz, rand, 60, '#4F9440', [[0, 0, 0.3]]);
      for (const [x, z] of riverSpots(arms, rand, 6, 0.36)) leafTree(cx + x, cz + z, 0.85 + rand() * 0.45, rand);
      for (const [x, z] of riverSpots(arms, rand, 4)) bush(cx + x, 0, cz + z, 1.2, rand, 0.3);
    }
  ],
  [
    0,
    (g, P, cx, cz, rand) => {
      // Flussaue: Blumen bis ans Ufer
      const arms = riverBed(P, cx, cz, rand);
      tufts(cx, cz, rand, 80, '#6DAE4E', [[0, 0, 0.3]]);
      const spots = riverSpots(arms, rand, 46, 0.26);
      for (const [x, z] of spots)
        L.flower.push({
          m: m4(cx + x, 0.04, cz + z, 1, 1, 1),
          c: col(['#FFD84D', '#FFFFFF', '#F59AC0', '#B79BF0'][Math.floor(rand() * 4)])
        });
      for (const [x, z] of riverSpots(arms, rand, 1, 0.5)) leafTree(cx + x, cz + z, 0.9, rand);
    }
  ]
];
/* ---------- Ketten-Entdeckungen: Kacheln, die neben einer anderen Entdeckung entstehen ---------- */
rare('wald', 'lager', (g, P, cx, cz, rand) => {
  // Holzfällerlager: lichter Wald, Zelte, Stümpfe und Stämme
  for (let i = 0, n = 0; i < 40 && n < 7; i++) {
    const [x, z] = randHex(rand, 0.88);
    if (Math.hypot(x, z) < 0.42) continue;
    pine(cx + x, 0, cz + z, 0.8 + rand() * 0.6, rand);
    n++;
  }
  for (const [x, z, rot, hex] of [
    [-0.12, -0.08, 0.4, '#E9DFC8'],
    [0.16, 0.1, -0.7, '#D9B77A']
  ]) {
    const S = P.clone().multiply(m4(x, 0, z, 1, 1, 1, rot));
    part('plain', S, -0.04, 0.05, 0, 0.012, 0.13, 0.16, 0, 0, 0.62, col(hex));
    part('plain', S, 0.04, 0.05, 0, 0.012, 0.13, 0.16, 0, 0, -0.62, col(hex));
    part('wood', S, 0, 0.055, 0.082, 0.008, 0.11, 0.008);
  }
  logPile(g, 0.02, 0.32, 1.2, 5);
  logPile(g, -0.3, 0.16, 0.2, 3);
  for (let i = 0; i < 6; i++) {
    const a = 0.5 + i * 1.05,
      d = 0.3 + rand() * 0.14;
    add(new THREE.CylinderGeometry(0.034, 0.042, 0.035 + rand() * 0.02, 9), M.woodLight, Math.cos(a) * d, 0.02, Math.sin(a) * d, g);
  }
  tufts(cx, cz, rand, 40, '#4F8F40', [[0, 0, 0.3]]);
  scatter(cx, cz, rand, 2, 3, 0.3);
});
rare('feld', 'mehl', (g, P, cx, cz, rand) => {
  // Mühlenacker: ein Feld, an dessen Rand Säcke und ein Karren warten
  field(g, P, cx, cz, rand, 'wheat');
  const S = P.clone().multiply(m4(0.02, 0, 0.02, 1, 1, 1, rand() * TAU));
  for (let i = 0; i < 5; i++) {
    const v = at(S, -0.1 + i * 0.05, 0.035, (i % 2) * 0.03);
    L.blob.push({ m: m4(v.x, v.y, v.z, 0.026, 0.036, 0.022, rand() * TAU), c: shade('#E3D3A6', rand, 0.1) });
  }
  part('woodLight', S, 0.16, 0.05, 0.02, 0.16, 0.03, 0.1);
  part('wood', S, 0.16, 0.085, 0.02, 0.15, 0.04, 0.09);
  for (const lz of [-0.036, 0.076]) part('timber', S, 0.16, 0.03, lz, 0.06, 0.06, 0.012);
  part('wood', S, 0.28, 0.05, 0.02, 0.1, 0.01, 0.012);
});
rare('wiese', 'bienen', (g, P, cx, cz, rand) => {
  // Bienenwiese: Kästen im hohen Gras, viele Blüten
  beehives(P, -0.2, -0.1, 0.5);
  beehives(P, 0.18, 0.16, -0.9);
  tufts(cx, cz, rand, 120, '#7DB95A');
  flowers(cx, cz, rand, 30, ['#F6EBD2', '#F2A7B5', '#FFD15C', '#B9A6E8']);
  for (let i = 0; i < 2; i++) {
    const [x, z] = randHex(rand, 0.8);
    bush(cx + x, 0, cz + z, 1 + rand() * 0.5, rand, 0.27);
  }
  if (W.main)
    for (let i = 0; i < 4; i++) {
      const [x, z] = randHex(rand, 0.5);
      moving({ kind: 'flutter' }, () => L.flower.push({ m: m4(cx + x, 0.1, cz + z, 0.6, 0.6, 0.6), c: col('#F2C94C') }));
    }
});
rare('dorf', 'hafen', (g, P, cx, cz, rand) => {
  // Hafen: Lagerhaus, Kai aus Bohlen, Kisten und Fässer
  add(new THREE.CylinderGeometry(0.46, 0.47, 0.012, 24), M.path, 0, 0.006, 0, g, false);
  house(g, P, -0.2, -0.16, 0.3, 0.36, 0.3, 0.2, 'roofB', rand, true);
  house(g, P, 0.24, -0.22, -0.5, 0.2, 0.26, 0.16, 'roofC', rand, false);
  for (let i = 0; i < 6; i++) part('woodLight', P, -0.25 + i * 0.1, 0.02, 0.34, 0.09, 0.016, 0.2, 0.05 * (i % 2));
  crates(P, -0.16, 0.2, 0.3, rand, ['#C8402F', '#E9C46A']);
  crates(P, 0.2, 0.14, -0.4, rand, ['#5B8DD9', '#F3EEE2']);
  for (const [x, z] of [
    [0.02, 0.24],
    [0.09, 0.3],
    [0.34, 0.3]
  ]) {
    add(new THREE.CylinderGeometry(0.034, 0.03, 0.07, 10), M.wood, x, 0.035, z, g);
  }
  part('timber', P, 0.36, 0.13, 0.06, 0.012, 0.26, 0.012);
  part('timber', P, 0.3, 0.25, 0.06, 0.14, 0.012, 0.012);
  villageEnd(cx, cz, rand, [[0, 0, 0.5]], true);
});
/* ---------- Übergänge und große Gebiete: was zwischen zwei Kacheln wächst und was ein Gebiet zeigt, wenn es groß geworden ist ---------- */
const SEAM_I = m4(0, 0, 0, 1, 1, 1);
const isWet = type => type === 'wasser' || type === 'fluss';
/* Jede Kante gehört der später gelegten Kachel: sie schmückt ihre Seite zum älteren Nachbarn.
   So entsteht der Übergang beim Legen und sieht nach einem Neuaufbau der Insel genauso aus. */
function seams(t, cx, cz) {
  const me = tiles.indexOf(t);
  if (me < 0 || t.opt === 'home') return;
  const rand = rng((t.seed ^ 0x51ed270b) >>> 0);
  for (const [a, b] of DIRS) {
    const n = map.get(key(t.q + a, t.r + b));
    if (!n || tiles.indexOf(n) > me) continue;
    if (n.type === t.type) {
      // von der Schafweide nebenan ist ein Schaf auf die Wiese herübergekommen
      const NR = !n.opt && RBY[n.type + n.v];
      if (t.type === 'wiese' && NR && NR.key === 'schafe' && !(RBY[t.type + t.v] || {}).key) {
        const [nx0, nz0] = pos(n.q, n.r),
          sx = cx + (nx0 - cx) * 0.3 + (rand() - 0.5) * 0.3,
          sz = cz + (nz0 - cz) * 0.3 + (rand() - 0.5) * 0.3,
          rot = rand() * TAU;
        moving({ kind: 'graze' }, () => sheep(0, 0, sx, sz, rot, rand, false));
      }
      continue;
    }
    const [nx, nz] = pos(n.q, n.r),
      len = Math.hypot(nx - cx, nz - cz),
      ux = (nx - cx) / len,
      uz = (nz - cz) / len,
      spot = (along, side) => [cx + (ux * along - uz * side) * R, cz + (uz * along + ux * side) * R],
      row = (count, along, make) => {
        for (let i = 0; i < count; i++) {
          const [x, z] = spot(along + (rand() - 0.5) * 0.08, (rand() - 0.5) * 0.8);
          make(x, z);
        }
      },
      A = t.type,
      B = n.type;
    if (isWet(B) && !isWet(A)) {
      // Ufer: Schilf und ein paar Steine am Land
      if (A !== 'wueste' && A !== 'berg')
        row(5, 0.8, (x, z) => {
          const h = 0.6 + rand() * 0.7;
          L.reed.push({ m: m4(x, 0.08 * h, z, 1, h, 1, 0, (rand() - 0.5) * 0.2, (rand() - 0.5) * 0.2), c: shade('#6C9A4A', rand, 0.3) });
        });
      row(2, 0.82, (x, z) => rockAt(x, 0, z, 0.35 + rand() * 0.4, rand));
    } else if (A === 'wasser' && !isWet(B)) {
      // im Wasser: Steine vor dem Ufer
      row(2, 0.74, (x, z) => rockAt(x, -0.11, z, 0.5 + rand() * 0.5, rand, 0.5));
    } else if (B === 'wald' && (A === 'wiese' || A === 'feld' || A === 'dorf')) {
      // Waldrand: junge Bäume und Büsche laufen in die Nachbarkachel aus
      row(1, 0.74, (x, z) => pine(x, 0, z, 0.42 + rand() * 0.14, rand));
      row(2, 0.8, (x, z) => bush(x, 0, z, 0.8 + rand() * 0.5, rand));
    } else if (A === 'wald' && (B === 'wiese' || B === 'feld' || B === 'dorf')) {
      row(3, 0.82, (x, z) => bush(x, 0, z, 0.8 + rand() * 0.5, rand));
    } else if ((A === 'feld' && (B === 'wiese' || B === 'dorf')) || (A === 'wiese' && B === 'feld')) {
      // Weidezaun zwischen Feld und Wiese, mit einer Lücke als Durchgang
      const [x1, z1] = spot(0.83, -0.42),
        [x2, z2] = spot(0.83, -0.08),
        [x3, z3] = spot(0.83, 0.12),
        [x4, z4] = spot(0.83, 0.42);
      fence(SEAM_I, x1, z1, x2, z2);
      fence(SEAM_I, x3, z3, x4, z4);
    } else if (B === 'berg' && !isWet(A)) {
      // Geröll am Fuß des Bergs
      row(3, 0.8, (x, z) => rockAt(x, 0, z, 0.5 + rand() * 0.7, rand));
    } else if (A === 'berg' && !isWet(B)) {
      row(2, 0.84, (x, z) => rockAt(x, 0, z, 0.4 + rand() * 0.5, rand));
    }
  }
}
/* Ab dieser Größe zeigt ein Gebiet, dass es groß ist */
const BIG_AT = { wald: 5, wiese: 5, feld: 5, dorf: 4 };
const BIG_NAME = { wald: 'Großer Wald', wiese: 'Weite Wiesen', feld: 'Weites Ackerland', dorf: 'Große Siedlung' };
function grand(t, cx, cz) {
  const rand = rng((t.seed ^ 0x2b1d93c7) >>> 0),
    [ox, oz] = randHex(rand, 0.35),
    x = cx + ox,
    z = cz + oz;
  if (t.type === 'wald') {
    // alte, hohe Bäume überragen den Wald
    pine(x, 0, z, 1.22 + rand() * 0.18, rand);
    if (t.seed & 4)
      for (let i = 0; i < 2; i++) {
        // Vögel kreisen über den Wipfeln
        const bx = x + (i ? 0.12 : -0.1),
          by = 0.8 + i * 0.1,
          rot = rand() * TAU;
        moving({ kind: 'circle' }, () => {
          L.blob.push({ m: m4(bx, by, z, 0.018, 0.012, 0.03, rot), c: col('#2E2A2A') });
          L.blob.push({ m: m4(bx, by + 0.006, z, 0.05, 0.004, 0.016, rot), c: col('#2E2A2A') });
        });
      }
    if (rand() < 0.6) pine(cx - ox * 1.4, 0, cz - oz * 1.4, 1.1 + rand() * 0.15, rand);
  } else if (t.type === 'wiese') {
    if (t.seed & 2) birch(x, z, 1.3 + rand() * 0.2, rand);
    flowers(cx, cz, rand, 10, ['#F6EBD2', '#F2A7B5', '#FFD15C']);
  } else if (t.type === 'feld') {
    if (t.seed & 2) {
      // Vogelscheuche
      const S = m4(x, 0, z, 1, 1, 1, rand() * TAU);
      part('wood', S, 0, 0.11, 0, 0.014, 0.22, 0.014);
      part('wood', S, 0, 0.16, 0, 0.16, 0.012, 0.012);
      part('plain', S, 0, 0.15, 0, 0.07, 0.08, 0.03, 0, 0, 0, col('#C8402F'));
      part('plain', S, 0, 0.225, 0, 0.04, 0.04, 0.04, 0, 0, 0, col('#E9C46A'));
    }
  } else if (t.type === 'dorf') {
    if (t.seed & 2) {
      // Glockenturm
      const S = m4(x, 0, z, 1, 1, 1, rand() * TAU);
      part('plain', S, 0, 0.19, 0, 0.09, 0.38, 0.09, 0, 0, 0, col('#F3EEE2'));
      part('plain', S, 0, 0.4, 0, 0.11, 0.04, 0.11, 0, 0, 0, col('#B5523B'));
      part('plain', S, 0, 0.45, 0, 0.07, 0.07, 0.07, 0, 0, 0, col('#B5523B'));
      part('plain', S, 0, 0.3, 0.047, 0.03, 0.05, 0.004, 0, 0, 0, col('#3A2E24'));
    } else {
      // Fahnenmast auf dem Platz
      const S = m4(x, 0, z, 1, 1, 1, rand() * TAU);
      part('wood', S, 0, 0.14, 0, 0.012, 0.28, 0.012);
      part('plain', S, 0.035, 0.25, 0, 0.07, 0.04, 0.006, 0, 0, 0, col('#E9C46A'));
    }
  }
}

/* Stufe Ultra: jede Kachel bekommt mehr Kleinteile, passend zu ihrer Landschaft */
function lush(t, cx, cz) {
  const rand = rng((t.seed ^ 0x7f4a7c15) >>> 0),
    spot = m => {
      const [x, z] = randHex(rand, m);
      return [cx + x, cz + z];
    };
  if (t.type === 'wiese' || t.type === 'wald' || t.type === 'dorf') {
    tufts(cx, cz, rand, t.type === 'wiese' ? 70 : 40, t.type === 'wald' ? '#4F8F45' : '#7DB95A');
    flowers(cx, cz, rand, t.type === 'wiese' ? 16 : 6, ['#F6EBD2', '#F2A7B5', '#FFD15C', '#B9A6E8']);
    for (let i = 0; i < 3; i++) {
      const [x, z] = spot(0.86);
      rockAt(x, 0, z, 0.2 + rand() * 0.25, rand);
    }
    if (t.type === 'wald') shrooms(cx, cz, rand, 5);
  } else if (t.type === 'feld') {
    flowers(cx, cz, rand, 8, ['#D9573F', '#5B8DD9', '#F6EBD2']); // Mohn und Kornblumen im Feld
  } else if (t.type === 'berg') {
    for (let i = 0; i < 7; i++) {
      const [x, z] = spot(0.9);
      rockAt(x, 0, z, 0.25 + rand() * 0.5, rand);
    }
    tufts(cx, cz, rand, 24, '#7C9A62');
  } else if (t.type === 'wasser') {
    for (let i = 0; i < 4; i++) {
      const [x, z] = spot(0.7),
        r = 0.035 + rand() * 0.03;
      L.lily.push({ m: m4(x, -0.097, z, r, 1, r, rand() * 6) });
    }
  } else if (t.type === 'wueste') {
    for (let i = 0; i < 6; i++) {
      const [x, z] = spot(0.9);
      rockAt(x, 0, z, 0.2 + rand() * 0.35, rand, 0.62);
    }
  }
}
/* ---------- buildTile: setzt eine Kachel aus Sockel, Variante und Drehung zusammen ---------- */
for (const R of RARES) {
  R.v = RV[R.key];
  R.rare = true;
  REACTIONS.push(R);
}
{
  const order = ['wald', 'wiese', 'feld', 'dorf', 'berg', 'wasser', 'fluss', 'wueste'];
  REACTIONS.sort(
    (a, b) => order.indexOf(a.type) - order.indexOf(b.type) || (a.special ? 2 : a.rare ? 1 : 0) - (b.special ? 2 : b.rare ? 1 : 0)
  );
} // je Landschaft erst die einfachen, dann die seltenen, zuletzt die besonderen
const RBY = {};
for (const R of REACTIONS) {
  R.id = R.type + R.v;
  R.isle = R.type === 'fluss' ? 'wasser' : R.type; // auf welcher Insel der Reise die Entdeckung gesammelt wird
  RBY[R.id] = R;
}
/* Die ersten sechs Verwandlungen, eine je Landschaft, gibt es von Anfang an; alles Weitere öffnet die Reise (siehe can) */
{
  const first = new Set(['wald2', 'wiese1', 'feld4', 'dorf3', 'berg1', 'wasser2']);
  for (const R of REACTIONS) R.lv = first.has(R.id) ? 1 : 2;
}
for (const type in VARIANTS)
  BUILD[type] = (g, P, cx, cz, rand, opt) => {
    if (opt && opt[0] === '#') return (VARIANTS[type][+opt.slice(1)] || VARIANTS[type][0])[1](g, P, cx, cz, rand);
    if (opt === 'home') return buildHome(g, P, cx, cz, rand, W.main ? moodKey() : null);
    if (opt) return BASE[type](g, P, cx, cz, rand, opt);
    return VARIANTS[type][0][1](g, P, cx, cz, rand, opt);
  };

const pos = (q, r) => [1.732 * R * (q + r / 2), 1.5 * R * r];
const TURN = new THREE.Matrix4(),
  TMP = new THREE.Matrix4();
/* Bündeln: die vielen Einzelteile einer Kachel (Balken, Heuballen, Wege, Mauern) werden je Material zu einem Mesh verschmolzen.
   Das spart Zeichenaufrufe, im Bild und noch einmal im Schattenlauf. Bewegte Teile (Windräder, Boote, Lichter) bleiben einzeln. */
let fuseOn = true; // für Vergleichsmessungen abschaltbar
const FUSE_M = new THREE.Matrix4(),
  FUSE_I = new THREE.Matrix4();
function fuse(g, live) {
  const sets = new Map(),
    moving = o => {
      for (let p = o; p && p !== g; p = p.parent) if (live.has(p)) return true;
      return false;
    };
  g.updateMatrixWorld(true);
  FUSE_I.copy(g.matrixWorld).invert();
  g.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || o.children.length || !o.visible || moving(o)) return;
    if (o.matrixWorld.determinant() < 0) return; // gespiegelte Teile bleiben, wie sie sind
    const key =
      o.material.uuid + (o.castShadow ? 's' : '') + (o.receiveShadow ? 'r' : '') + (o.geometry.attributes.color ? 'c' : '') + o.renderOrder;
    if (!sets.has(key)) sets.set(key, []);
    sets.get(key).push(o);
  });
  for (const list of sets.values()) {
    if (list.length < 2) continue;
    const parts = list.map(o => {
        const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        geo.applyMatrix4(FUSE_M.multiplyMatrices(FUSE_I, o.matrixWorld));
        if (!geo.attributes.normal) geo.computeVertexNormals();
        return geo;
      }),
      total = parts.reduce((n, p) => n + p.attributes.position.count, 0),
      out = new THREE.BufferGeometry(),
      names = ['position', 'normal', 'uv'].concat(parts[0].attributes.color ? ['color'] : []);
    for (const name of names) {
      const size = name === 'uv' ? 2 : 3,
        arr = new Float32Array(total * size);
      let at = 0;
      for (const p of parts) {
        const src = p.attributes[name];
        if (src && src.itemSize === size) arr.set(src.array.subarray(0, src.count * size), at);
        at += p.attributes.position.count * size;
      }
      out.setAttribute(name, new THREE.BufferAttribute(arr, size));
    }
    const first = list[0],
      mesh = new THREE.Mesh(out, first.material);
    mesh.castShadow = first.castShadow;
    mesh.receiveShadow = first.receiveShadow;
    mesh.renderOrder = first.renderOrder;
    g.add(mesh);
    for (let i = 0; i < list.length; i++) {
      list[i].parent.remove(list[i]);
      list[i].geometry.dispose();
      parts[i].dispose();
    }
  }
}
const cur0 = () => (CUR.movers ? CUR.movers.length : 0);
function buildTile(w, t, cx, cz) {
  useWorld(w);
  const starts = w.pools.map(p => p.im.count),
    rand = rng(t.seed);
  DCX = cx;
  DCZ = cz;
  const g0 = w.main ? glow.n : 0,
    g = baseTile(t.type, cx, cz, rand);
  CUR.movers = w.main ? [] : null;
  const live0 = [animated.blades.length, animated.boats.length, animated.lights.length, animated.homes.length];
  BUILD[t.type](g, m4(cx, 0, cz, 1, 1, 1), cx, cz, rand, t.opt);
  if (t.type === 'dorf' && w.main) {
    // ein Spaziergänger am Dorfrand
    const a = rand() * TAU,
      [x, z] = [Math.cos(a) * 0.66, Math.sin(a) * 0.66];
    const walk = { kind: 'walk', dx: -Math.sin(a), dz: Math.cos(a), amp: 0.2 },
      n0 = cur0();
    moving(walk, () => figure(cx, cz, x, 0, z, ['#C8402F', '#2F6B9A', '#4E8F45', '#E9C46A'][Math.floor(rand() * 4)], rand));
    if (cur0() > n0) {
      // dazu gehören ein Schirm, der nur bei Regen zu sehen ist, und der Schein einer Laterne für die Nacht
      const me = CUR.movers[CUR.movers.length - 1],
        gi = glow.n;
      addGlow(new THREE.Vector3(cx + x, 0.1, cz + z));
      if (glow.n > gi) me.glowI = gi;
      moving(Object.assign({ rainOnly: true }, walk), () => {
        L.mstem.push({ m: m4(cx + x + 0.012, 0.118 - 30, cz + z, 0.5, 4.2, 0.5) });
        L.mcap.push({
          m: m4(cx + x + 0.012, 0.15 - 30, cz + z, 2.7, 1.5, 2.7),
          c: col(['#D9573F', '#EBC24F', '#4FA6D8'][Math.floor(rand() * 3)])
        });
      });
      CUR.movers[CUR.movers.length - 1].ph = me.ph; // Schirm und Träger gehen im Gleichschritt
    }
  }
  if (w.main && fuseOn)
    fuse(
      g,
      new Set([
        ...animated.blades.slice(live0[0]),
        ...animated.boats.slice(live0[1]),
        ...animated.lights.slice(live0[2]),
        ...animated.homes.slice(live0[3]).map(h => h.b)
      ])
    );
  const cur = CUR,
    turns = t.type === 'fluss' ? 0 : (t.seed >>> 4) % 6; // der Fluss zeigt auf seine Nachbarn und darf sich nicht drehen
  if (turns) {
    // dieselbe Landschaft liegt nie zweimal gleich: jede Kachel ist um ein Vielfaches von 60° gedreht, das Sechseck bleibt deckungsgleich
    TURN.makeRotationY((turns * Math.PI) / 3);
    TURN.elements[12] = cx - (TURN.elements[0] * cx + TURN.elements[8] * cz);
    TURN.elements[14] = cz - (TURN.elements[2] * cx + TURN.elements[10] * cz);
    w.pools.forEach((p, i) => {
      const arr = p.im.instanceMatrix.array;
      for (let k = starts[i]; k < p.im.count; k++) {
        TMP.fromArray(arr, k * 16)
          .premultiply(TURN)
          .toArray(arr, k * 16);
      }
    });
    cur.g.rotation.y = (turns * Math.PI) / 3;
    cur.wg.position.set(TURN.elements[12], 0, TURN.elements[14]);
    cur.wg.rotation.y = (turns * Math.PI) / 3;
    for (const e of cur.emitters) e.applyMatrix4(TURN);
    if (w.main) {
      const at = glow.p.geometry.attributes.position,
        v = new THREE.Vector3();
      for (let k = g0; k < glow.n; k++) {
        v.fromBufferAttribute(at, k).applyMatrix4(TURN);
        at.setXYZ(k, v.x, v.y, v.z);
      }
      at.needsUpdate = true;
    }
  }
  // Übergänge zu den Nachbarn und Zeichen großer Gebiete liegen in Weltlage: sie kommen nach der Drehung dazu
  if (w.main && t.src) {
    seams(t.src, cx, cz);
    if (t.src.big) grand(t.src, cx, cz);
    if (quality.lush && !t.src.opt) lush(t.src, cx, cz);
  }
  if (w.main) cur.emitters.forEach(addSmoke);
  const ranges = [];
  w.pools.forEach((p, i) => {
    const s = starts[i],
      e = p.im.count;
    if (e > s) ranges.push({ p, s, base: p.im.instanceMatrix.array.slice(s * 16, e * 16) });
  });
  // Ruhelage der bewegten Kleinteile, nach der Drehung der Kachel
  for (const mv of cur.movers || [])
    for (const rg of mv.ranges) rg.base = rg.p.im.instanceMatrix.array.slice(rg.s * 16, (rg.s + rg.n) * 16);
  return { g: cur.g, wg: cur.wg, ranges, movers: cur.movers || [] };
}
const MAIN = makeWorld(scene, 1, true);
renderer.shadowMap.autoUpdate = false;
/* ---------- Atmosphäre: Himmel mit Sonne und Mond, Spiegelungen, Wolkenmeer, Schwebeteilchen, Laternenschein ---------- */
const skyU = {
  top: { value: new THREE.Color() },
  bottom: { value: new THREE.Color() },
  sunDir: { value: new THREE.Vector3(0, 1, 0) },
  sunCol: { value: new THREE.Color() },
  cloudCol: { value: new THREE.Color('#ffffff') },
  camP: { value: camera.position },
  uT: { value: 0 },
  uClouds: { value: 1 }
};
/* Der Himmel malt Dunst am Horizont und ein weiches Wolkenmeer tief unter der Insel in einem einzigen Durchgang */
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(150, 24, 16),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: skyU,
    vertexShader:
      'varying vec3 vDir;\nvoid main() {\n  vDir = position;\n  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n}',
    fragmentShader:
      'uniform vec3 top;\nuniform vec3 bottom;\nuniform vec3 sunDir;\nuniform vec3 sunCol;\nuniform vec3 cloudCol;\nuniform vec3 camP;\nuniform float uT;\nuniform float uClouds;\nvarying vec3 vDir;\nfloat hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\nvec2 hash2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }\nfloat noise(vec2 p) {\n  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);\n  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);\n}\n// Haufenwolken aus runden Ballen: jede Zelle tr\u00e4gt einen Ballen, die Vereinigung ergibt den gebauschten Umriss\nfloat puffs(vec2 p) {\n  vec2 i = floor(p), f = fract(p); float m = 0.0;\n  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {\n    vec2 g = vec2(float(x), float(y)), o = hash2(i + g);\n    m = max(m, 1.0 - length(g + o - f) / (0.5 + 0.4 * o.x));\n  }\n  return m;\n}\nvec4 layer(vec3 d, float depth, float scale, vec2 drift, float fine) {\n  float t = (camP.y + depth) / -d.y;\n  vec2 p = (camP.xz + d.xz * t) * scale + drift;\n  float open = smoothstep(0.38, 0.66, noise(p * 0.3 + 3.1));\n  float v = puffs(p) * 0.72 - open * 0.75;\n  if (fine > 0.5) v += puffs(p * 2.3 + 7.3) * 0.34; else v += 0.12;\n  float cover = smoothstep(0.3, 0.42, v);\n  vec3 col = mix(cloudCol * vec3(0.74, 0.83, 0.96), cloudCol, smoothstep(0.36, 0.78, v));\n  return vec4(col, cover);\n}\nvoid main() {\n  vec3 d = normalize(vDir);\n  vec3 sd = normalize(sunDir);\n  float s = max(dot(d, sd), 0.0);\n  vec3 haze = mix(bottom, vec3(1.0), 0.18) + sunCol * 0.05;\n  float low = (1.0 - smoothstep(0.05, 0.5, sd.y)) * smoothstep(-0.25, 0.05, sd.y); // tiefe Sonne: Abend und Morgen\n  vec3 deep = mix(bottom * vec3(0.44, 0.67, 1.0), bottom * vec3(0.95, 0.62, 0.66), low * 0.55);\n  vec3 c = d.y >= 0.0 ? mix(haze, top, smoothstep(0.0, 0.8, d.y)) : mix(haze, deep, smoothstep(0.0, -0.3, d.y));\n  c += sunCol * (pow(s, 700.0) * 2.2 + pow(s, 14.0) * 0.2 + pow(s, 3.0) * 0.06);\n  if (uClouds > 0.5 && d.y < -0.02) {\n    float far = smoothstep(-0.02, -0.3, d.y);\n    if (uClouds > 1.5) {\n      vec4 a = layer(d, 70.0, 0.05, vec2(uT * 0.0035, uT * 0.002), 0.0);\n      c = mix(c, mix(a.rgb, deep, 0.5), a.a * far * 0.6);\n    }\n    vec4 b = layer(d, 30.0, 0.075, vec2(uT * 0.008, uT * 0.0045) + 11.0, 1.0);\n    c = mix(c, mix(b.rgb, b.rgb * vec3(1.12, 0.86, 0.74) + sunCol * 0.1, low) + sunCol * 0.06, b.a * far * 0.94);\n    c = mix(c, haze, (1.0 - far) * 0.45);\n  }\n  gl_FragColor = vec4(c, 1.0);\n  #include <tonemapping_fragment>\n  #include <encodings_fragment>\n}\n'
  })
);
sky.renderOrder = -10;
sky.frustumCulled = false;
scene.add(sky);
const fillLight = new THREE.DirectionalLight('#A9C8FF', 0.16);
scene.add(fillLight);
function makeEnv(r) {
  const pm = new THREE.PMREMGenerator(r),
    es = new THREE.Scene(),
    g = new THREE.SphereGeometry(10, 24, 16),
    p = g.attributes.position,
    colors = new Float32Array(p.count * 3),
    c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / 10;
    if (t > 0) c.setRGB(0.55 + 0.35 * (1 - t), 0.72 + 0.22 * (1 - t), 0.95);
    else c.setRGB(0.3 + 0.2 * (1 + t), 0.38 + 0.2 * (1 + t), 0.3 + 0.15 * (1 + t));
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  es.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true })));
  const tex = pm.fromScene(es, 0.04).texture;
  pm.dispose();
  g.dispose();
  return tex;
}
let envMain = null;
const sea = { visible: true };
const motes = (() => {
  const rand = rng(53),
    n = 170,
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const an = rand() * TAU,
      d = Math.sqrt(rand()) * 4.5;
    a[i * 3] = Math.cos(an) * d;
    a[i * 3 + 1] = 0.15 + rand() * 2.6;
    a[i * 3 + 2] = Math.sin(an) * d;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3));
  const p = new THREE.Points(
    g,
    new THREE.PointsMaterial({ color: '#FFF6DC', size: 0.03, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false })
  );
  p.frustumCulled = false;
  scene.add(p);
  return p;
})();
const GLOWCAP = 160;
const glow = (() => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(GLOWCAP * 3), 3));
  g.setDrawRange(0, 0);
  const p = new THREE.Points(
    g,
    new THREE.PointsMaterial({
      map: radialCanvas(64, [
        [0, 'rgba(255,255,255,1)'],
        [0.25, 'rgba(255,255,255,0.45)'],
        [1, 'rgba(255,255,255,0)']
      ]),
      color: '#FFC870',
      size: 0.7,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  p.frustumCulled = false;
  scene.add(p);
  return { p, n: 0, cap: Infinity };
})();
function addGlow(v) {
  if (glow.n >= GLOWCAP) return;
  const at = glow.p.geometry.attributes.position;
  at.setXYZ(glow.n++, v.x, v.y, v.z);
  at.needsUpdate = true;
  glow.p.geometry.setDrawRange(0, glow.n);
}
function setGlow(n) {
  glow.n = n;
  glow.p.geometry.setDrawRange(0, n);
}
const sunV = new THREE.Vector3();
function updateAtmosphere() {
  sunV.copy(sun.position).sub(sun.target.position).normalize();
  skyU.sunDir.value.copy(sunV);
  skyU.bottom.value.copy(scene.background);
  skyU.top.value.copy(scene.background).multiplyScalar(0.6);
  skyU.sunCol.value.copy(sun.color).multiplyScalar(Math.min(1.3, sun.intensity + 0.2));
  sky.position.copy(camera.position);
  fillLight.position.copy(sun.target.position).addScaledVector(sunV, -20);
  fillLight.position.y = 9;
  fillLight.target.position.copy(sun.target.position);
  fillLight.target.updateMatrixWorld();
  const day = 1 - nightK;
  waterMat.envMapIntensity = 0.2 + 0.8 * day;
  winMat.envMapIntensity = 0.5 * day;
  glow.p.material.opacity = nightK * 0.9;
  // in der Dämmerung gehen die Lichter nacheinander an; im Zeitraffer nur die der schon gebauten Kacheln
  glow.p.geometry.setDrawRange(0, Math.min(glow.cap, Math.ceil(glow.n * Math.max(0, Math.min(1, (nightK - 0.15) / 0.6)))));
  // Grundton und Dichte kommen von der Insel, Jahreszeiten legen Schnee, Laub oder Blüten darüber
  const season = Math.max(lookNow.snow, lookNow.leaves, lookNow.petals),
    [ar, ag, ab] = moodNow.air;
  motes.material.opacity = Math.max(moodNow.airOp * day, 0.95 * lookNow.snow, 0.9 * lookNow.leaves, 0.9 * lookNow.petals);
  motes.material.size = moodNow.airSize + 0.045 * lookNow.snow + 0.04 * lookNow.leaves + 0.03 * lookNow.petals;
  motes.material.color.setRGB(
    ar + (1 - 0.1 * lookNow.leaves - ar) * season,
    ag + (0.965 - 0.42 * lookNow.leaves - 0.2 * lookNow.petals - ag) * season,
    ab + (0.86 - 0.68 * lookNow.leaves - 0.06 * lookNow.petals - ab) * season
  ); // im Herbst treibt Laub, im Winter Schnee
  motes.position.set(
    isle.c.x + Math.sin(T * 0.17) * moodNow.wind * 3,
    Math.sin(T * 0.3) * 0.12,
    isle.c.z + Math.cos(T * 0.13) * moodNow.wind * 2
  ); // je windiger die Insel, desto weiter treibt es
  motes.rotation.y = T * 0.02;
  const k = isle.ext / 4;
  motes.scale.set(k, 1, k);
  // das Wolkenmeer füllt das halbe Bild: es nimmt den Ton der Insel doppelt so deutlich an wie der Himmel
  skyU.cloudCol.value.setRGB(
    (0.2 + 0.78 * day) * (moodNow.sky[0] * wxSky[0]) ** 2,
    (0.24 + 0.74 * day) * (moodNow.sky[1] * wxSky[1]) ** 2,
    (0.36 + 0.62 * day) * (moodNow.sky[2] * wxSky[2]) ** 2
  ); // auch das Wolkenmeer nimmt den Ton der Insel an
  if (gale > 0.01) skyU.cloudCol.value.multiplyScalar(1 - 0.52 * gale); // im Sturm liegt es schwer und dunkel unter der Insel
  skyU.uT.value = T;
  skyU.uClouds.value = !sea.visible ? 0 : quality.level >= 2 ? 2 : 1;
}
/* ---------- Wetter: kurze Episoden ohne Einfluss auf Regeln oder Punkte. Regen mit Regenbogen danach, Schneefall, Sonnenstrahlen. In den Einstellungen abschaltbar. ---------- */
/* Jede Art hat eine eigene Stärke von 0 bis 1, die weich ein- und ausblendet; das Licht folgt ihr (wxSky, wxSun) */
const wx = { kind: null, hold: 0, wait: 70 + Math.random() * 60, bowHold: 0, rain: 0, snow: 0, rays: 0, bow: 0, forced: false };
const wxSky = [1, 1, 1];
let wxSun = 1;
const WX_N = 1200; // Regentropfen und Schneeflocken in voller Stärke; kleinere Stufen zeichnen weniger
const wxU = {
  uT: { value: 0 },
  uC: { value: new THREE.Vector3() },
  uHalf: { value: 6 },
  uK: { value: 0 },
  uPx: { value: 600 },
  uSun: { value: new THREE.Vector3(0, 1, 0) }
};
const wxSeeds = (() => {
  const rand = rng(4711),
    a = new Float32Array(WX_N * 4);
  for (let i = 0; i < a.length; i++) a[i] = rand();
  return a;
})();
/* Regen: feine, leicht schräge Fäden. Jeder Tropfen ist eine kurze Linie, die im Shader fällt und oben wieder beginnt. */
const wxRain = (() => {
  const g = new THREE.BufferGeometry(),
    seed = new Float32Array(WX_N * 2 * 4),
    end = new Float32Array(WX_N * 2);
  for (let i = 0; i < WX_N; i++)
    for (let e = 0; e < 2; e++) {
      seed.set(wxSeeds.subarray(i * 4, i * 4 + 4), (i * 2 + e) * 4);
      end[i * 2 + e] = e;
    }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(WX_N * 2 * 3), 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  g.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
  const m = new THREE.LineSegments(
    g,
    new THREE.ShaderMaterial({
      uniforms: { uT: wxU.uT, uC: wxU.uC, uHalf: wxU.uHalf, uK: wxU.uK },
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float uT; uniform vec3 uC; uniform float uHalf;
attribute vec4 aSeed; attribute float aEnd; varying float vA;
void main() {
  const float H = 7.5;
  vec3 dir = normalize(vec3(0.16, -1.0, 0.07));
  float sp = 8.5 + aSeed.w * 4.0;
  float s = mod(aSeed.z * H + uT * sp, H) - aEnd * (0.16 + aSeed.w * 0.14);
  vec3 p = vec3(uC.x + (aSeed.x * 2.0 - 1.0) * uHalf, 6.0, uC.z + (aSeed.y * 2.0 - 1.0) * uHalf) + dir * s;
  // nach außen hin, ganz oben und kurz über dem Boden blendet der Tropfen aus
  float edge = 1.0 - smoothstep(0.75, 1.0, max(abs(aSeed.x * 2.0 - 1.0), abs(aSeed.y * 2.0 - 1.0)));
  vA = edge * smoothstep(0.0, 1.2, s) * (1.0 - smoothstep(H - 1.6, H, s)) * (0.45 + 0.55 * aSeed.w) * (1.0 - aEnd * 0.75);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`,
      fragmentShader: `uniform float uK; varying float vA;
void main() { gl_FragColor = vec4(0.9, 0.95, 1.0, vA * uK * 0.62); }`
    })
  );
  m.frustumCulled = false;
  m.visible = false;
  m.renderOrder = 6;
  scene.add(m);
  return m;
})();
/* Schnee: weiche, runde Flocken, die langsam fallen und seitlich pendeln */
const wxSnow = (() => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(WX_N * 3), 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(wxSeeds, 4));
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: { uT: wxU.uT, uC: wxU.uC, uHalf: wxU.uHalf, uK: wxU.uK, uPx: wxU.uPx },
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float uT; uniform vec3 uC; uniform float uHalf; uniform float uPx;
attribute vec4 aSeed; varying float vA;
void main() {
  const float H = 7.0;
  float sp = 0.55 + aSeed.w * 0.5;
  float s = mod(aSeed.z * H + uT * sp, H);
  float ph = aSeed.z * 40.0;
  vec3 p = vec3(uC.x + (aSeed.x * 2.0 - 1.0) * uHalf + sin(uT * 0.7 + ph) * 0.22 + s * 0.08,
                5.6 - s,
                uC.z + (aSeed.y * 2.0 - 1.0) * uHalf + cos(uT * 0.5 + ph * 1.3) * 0.18);
  float edge = 1.0 - smoothstep(0.75, 1.0, max(abs(aSeed.x * 2.0 - 1.0), abs(aSeed.y * 2.0 - 1.0)));
  vA = edge * smoothstep(0.0, 0.8, s) * (1.0 - smoothstep(H - 0.9, H, s)) * (0.55 + 0.45 * aSeed.w);
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_PointSize = max(1.5, (0.026 + aSeed.w * 0.034) * uPx / -mv.z);
  gl_Position = projectionMatrix * mv;
}`,
      fragmentShader: `uniform float uK; varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.12, d);
  if (a < 0.01) discard;
  gl_FragColor = vec4(1.0, 1.0, 1.0, a * vA * uK * 0.9);
}`
    })
  );
  m.frustumCulled = false;
  m.visible = false;
  m.renderOrder = 6;
  scene.add(m);
  return m;
})();
/* Sonnenstrahlen: wenige breite, sehr zarte Lichtbahnen entlang der Sonnenrichtung. Jede Bahn dreht sich um ihre Achse zur Kamera, hat weiche Ränder und atmet langsam. */
const wxRays = (() => {
  const N = 5,
    rand = rng(99),
    base = [],
    uv = [],
    par = [],
    idx = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU + rand() * 0.6,
      d = 0.25 + rand() * 0.75,
      w = 0.5 + rand() * 0.6,
      ph = rand() * TAU;
    for (const [sx, sy] of [
      [-1, 0],
      [1, 0],
      [-1, 1],
      [1, 1]
    ]) {
      base.push(Math.cos(a) * d, 0, Math.sin(a) * d);
      uv.push(sx, sy);
      par.push(w, ph);
    }
    idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(base, 3));
  g.setAttribute('aUv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aPar', new THREE.Float32BufferAttribute(par, 2));
  g.setIndex(idx);
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { uT: wxU.uT, uC: wxU.uC, uHalf: wxU.uHalf, uK: wxU.uK, uSun: wxU.uSun },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `uniform float uT; uniform vec3 uC; uniform float uHalf; uniform vec3 uSun;
attribute vec2 aUv; attribute vec2 aPar; varying vec2 vUv; varying float vPh;
void main() {
  vec3 foot = vec3(uC.x + position.x * uHalf * 0.8, -0.4, uC.z + position.z * uHalf * 0.8);
  vec3 p = foot + uSun * (aUv.y * 11.0);
  vec3 side = normalize(cross(uSun, cameraPosition - p));
  p += side * aUv.x * aPar.x * (0.8 + aUv.y * 1.6); // nach oben hin breiter, wie ein Lichtkegel aus einer Wolkenlücke
  vUv = aUv; vPh = aPar.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`,
      fragmentShader: `uniform float uT; uniform float uK; varying vec2 vUv; varying float vPh;
void main() {
  float x = 1.0 - abs(vUv.x);
  float across = x * x * (3.0 - 2.0 * x); // weiche Flanken ohne Kante
  // am Boden am hellsten, nach oben verliert sich die Bahn im Himmel
  float along = smoothstep(0.0, 0.1, vUv.y) * pow(1.0 - vUv.y, 1.2);
  float breathe = 0.65 + 0.35 * sin(uT * 0.35 + vPh);
  gl_FragColor = vec4(vec3(1.0, 0.92, 0.72) * across * along * breathe * uK * 0.12, 1.0);
}`
    })
  );
  m.frustumCulled = false;
  m.visible = false;
  m.renderOrder = 5;
  scene.add(m);
  return m;
})();
/* Regenbogen: ein weicher Bogen gegenüber der Sonne, der nach einem Schauer eine Weile stehen bleibt */
const wxBow = (() => {
  const R = 11,
    m = new THREE.Mesh(
      new THREE.RingGeometry(R - 0.8, R, 128, 1, 0, Math.PI),
      new THREE.ShaderMaterial({
        uniforms: { uK: { value: 0 } },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        vertexShader: `varying float vR; varying float vAng;
void main() {
  vR = (length(position.xy) - ${(R - 0.8).toFixed(1)}) / 0.8;
  vAng = atan(position.y, position.x) / 3.14159265;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
        fragmentShader: `uniform float uK; varying float vR; varying float vAng;
void main() {
  float h = mix(0.8, 0.0, vR); // innen Violett, außen Rot
  vec3 c = clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
  c = mix(vec3(1.0), c, 0.72);
  float a = smoothstep(0.0, 0.3, vR) * smoothstep(1.0, 0.7, vR) * smoothstep(0.02, 0.3, vAng) * smoothstep(0.98, 0.7, vAng);
  gl_FragColor = vec4(c, a * uK * 0.42);
}`
      })
    );
  m.frustumCulled = false;
  m.visible = false;
  m.renderOrder = -5;
  scene.add(m);
  return m;
})();
/* Welches Wetter passt gerade: Schnee im Winter und am Berg, in der Wüste nur Sonne, nachts keine Strahlen */
function pickWeather() {
  const night = nightK > 0.5,
    isleNow = moodKey(),
    season = shownSeason ? shownSeason.key : '';
  if (isleNow === 'wueste') return night ? null : 'rays';
  if (isWinter()) return 'snow';
  if (isleNow === 'berg' && season !== 'summer' && Math.random() < 0.5) return 'snow';
  if (night) return 'rain';
  return Math.random() < 0.5 ? 'rain' : 'rays';
}
function startWeather(kind, forced) {
  wx.kind = kind;
  wx.forced = !!forced;
  wx.hold = 40 + Math.random() * 30;
}
function stepWeather(dt) {
  const allowed = settings.weather && !RM && !demo && tiles.length > 0 && quality.level >= 1;
  if (!allowed && !wx.forced) {
    wx.kind = null;
    wx.bowHold = 0;
  } else if (wx.kind) {
    wx.hold -= dt;
    if (wx.hold <= 0) {
      if (wx.kind === 'rain' && nightK < 0.3) wx.bowHold = 38;
      wx.kind = null;
      wx.forced = false;
      wx.wait = 100 + Math.random() * 140;
    }
  } else if ((!over || calm === 'watch') && !photo && calm !== 'lapse') {
    wx.wait -= dt;
    if (wx.wait <= 0) {
      const kind = pickWeather();
      if (kind) startWeather(kind);
      else wx.wait = 60;
    }
  }
  if (!wx.kind && wx.bowHold <= 0 && wx.rain + wx.snow + wx.rays + wx.bow < 0.004) {
    // nichts am Himmel: die meiste Zeit endet der Schritt hier
    if (wxRain.visible || wxSnow.visible || wxRays.visible || wxBow.visible)
      wxRain.visible = wxSnow.visible = wxRays.visible = wxBow.visible = false;
    wx.rain = wx.snow = wx.rays = wx.bow = 0;
    wxSky[0] = wxSky[1] = wxSky[2] = wxSun = 1;
    return;
  }
  wx.bowHold = Math.max(0, wx.bowHold - dt);
  const k = Math.min(1, dt * 0.3);
  wx.rain += ((wx.kind === 'rain' ? 1 : 0) - wx.rain) * k;
  wx.snow += ((wx.kind === 'snow' ? 1 : 0) - wx.snow) * k;
  wx.rays += ((wx.kind === 'rays' ? 1 : 0) - wx.rays) * k;
  wx.bow += ((wx.bowHold > 0 && nightK < 0.4 ? 1 : 0) - wx.bow) * k * 0.6;
  // Licht: Regen dämpft und kühlt, Schnee hellt leicht auf, Sonnenstrahlen wärmen
  wxSky[0] = 1 - 0.36 * wx.rain - 0.1 * wx.snow + 0.04 * wx.rays;
  wxSky[1] = 1 - 0.33 * wx.rain - 0.08 * wx.snow + 0.01 * wx.rays;
  wxSky[2] = 1 - 0.28 * wx.rain - 0.05 * wx.snow - 0.05 * wx.rays;
  wxSun = 1 - 0.42 * wx.rain - 0.2 * wx.snow + 0.08 * wx.rays;
  const n = quality.level >= 3 ? WX_N : quality.level === 2 ? 760 : 380;
  wxU.uT.value = T;
  wxU.uC.value.copy(isle.c);
  wxU.uHalf.value = isle.ext + 3.5;
  wxU.uPx.value = (canvas.height || 600) / (2 * Math.tan((camera.fov * Math.PI) / 360));
  wxRain.visible = wx.rain > 0.01;
  wxSnow.visible = wx.snow > 0.01;
  wxRays.visible = wx.rays > 0.01 && nightK < 0.6 && quality.level >= 2; // große, durchscheinende Flächen: auf der Stufe Niedrig bleibt nur das wärmere Licht
  wxBow.visible = wx.bow > 0.01;
  if (wxRain.visible) {
    wxU.uK.value = wx.rain;
    wxRain.geometry.setDrawRange(0, n * 2);
  }
  if (wxSnow.visible) {
    wxU.uK.value = wx.snow;
    wxSnow.geometry.setDrawRange(0, n);
  }
  if (wxRays.visible) {
    // Regen, Schnee und Strahlen teilen sich uK nie: es läuft immer nur eine Episode, beim Überblenden gewinnt die neue
    if (!wxRain.visible && !wxSnow.visible) wxU.uK.value = wx.rays * (1 - nightK) * Math.min(1, Math.max(0, sunV.y * 2.5));
    else wxRays.visible = false;
    wxU.uSun.value.copy(sunV);
  }
  if (wxBow.visible) {
    // ein Regenbogen steht immer dem Betrachter gegenüber: er bleibt hinter der Insel und spannt sich über sie, die Füße verlieren sich im Wolkenmeer
    const cp = camera.position,
      dx = controls.target.x - cp.x,
      dy = controls.target.y - cp.y,
      dz = controls.target.z - cp.z,
      dl = Math.hypot(dx, dy, dz) || 1,
      far = dl + 9,
      size = (far * Math.tan((camera.fov * Math.PI) / 360)) / 8; // füllt in jeder Entfernung denselben Teil des Bildes
    wxBow.position.set(cp.x + (dx / dl) * far, cp.y + (dy / dl) * far - 1.2 * size, cp.z + (dz / dl) * far);
    wxBow.scale.setScalar(size * 0.8);
    wxBow.lookAt(cp.x, wxBow.position.y, cp.z);
    wxBow.material.uniforms.uK.value = wx.bow;
  }
}
/* ---------- Besucher: ab und zu zieht etwas vorbei, das mit dem Spiel nichts zu tun hat. Ein zweiter Ballon in der Ferne, ein Vogelzug, nachts Himmelslaternen. ---------- */
const visit = { kind: null, t: 0, dur: 0, wait: 50 + Math.random() * 60, a: new THREE.Vector3(), b: new THREE.Vector3(), g: null };
/* Die Figuren entstehen erst, wenn der erste Besucher kommt: das spart Arbeit beim Start */
let visitors = null;
function makeVisitors() {
  // ein fremder Ballon: blau-weiß, damit er nicht mit dem eigenen verwechselt wird
  const balloon = new THREE.Group(),
    eg = new THREE.SphereGeometry(0.42, 16, 12),
    ep = eg.attributes.position,
    ec = [],
    c1 = col('#3F7FB5'),
    c2 = col('#F6EBD2');
  for (let i = 0; i < ep.count; i++) {
    const c = Math.floor((Math.atan2(ep.getZ(i), ep.getX(i)) / TAU + 0.5) * 8 + 0.001) % 2 ? c1 : c2,
      y = ep.getY(i);
    if (y < 0) {
      const k = 1 + (y / 0.42) * 0.45; // nach unten läuft die Hülle zu
      ep.setX(i, ep.getX(i) * k);
      ep.setZ(i, ep.getZ(i) * k);
      ep.setY(i, y * 1.25);
    }
    ec.push(c.r, c.g, c.b);
  }
  eg.setAttribute('color', new THREE.Float32BufferAttribute(ec, 3));
  eg.computeVertexNormals();
  const env = new THREE.Mesh(eg, M.balloon),
    basket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.16), M.wood);
  env.position.y = 0.55;
  basket.position.y = -0.2;
  balloon.add(env, basket);
  // ein Vogelzug in Keilform
  const flock = new THREE.Group(),
    wing = birds[0].l.geometry,
    fm = new THREE.MeshStandardMaterial({ color: '#2B3440', side: THREE.DoubleSide, roughness: 1 }),
    wings = [];
  for (let i = 0; i < 7; i++) {
    const b = new THREE.Group(),
      l = new THREE.Mesh(wing, fm),
      r = new THREE.Mesh(wing, fm),
      row = Math.ceil(i / 2),
      sideOf = i % 2 ? 1 : -1;
    r.scale.x = -1;
    b.add(l, r);
    b.position.set(sideOf * row * 0.34, 0, row * 0.4);

    flock.add(b);
    wings.push({ l, r, ph: i * 0.9 });
  }
  // Himmelslaternen: kleine warme Papierlichter, die nachts aufsteigen
  const lanterns = new THREE.Group(),
    lm = new THREE.MeshBasicMaterial({ color: '#FFC56B', fog: false }),
    halo = new THREE.SpriteMaterial({
      map: glow.p.material.map,
      color: '#FFB45A',
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false
    }),
    lights = [];
  for (let i = 0; i < 3; i++) {
    const one = new THREE.Group(),
      body = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.026, 0.07, 8), lm),
      sp = new THREE.Sprite(halo);
    sp.scale.setScalar(0.42);
    one.add(body, sp);
    lanterns.add(one);
    lights.push({ one, ph: i * 2.1, dx: (i - 1) * 0.28, lag: i * 0.12 });
  }
  for (const g of [balloon, flock, lanterns]) {
    g.visible = false;
    scene.add(g);
  }
  visitors = { balloon, flock, lanterns, wings, lights };
}
const viewTmp = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
/* Punkt in der Welt, der bei Abstand D an der Bildstelle (xn, yn) liegt; beide von -1 bis 1 */
function viewPoint(xn, yn, D, out) {
  const [fwd, right, up] = viewTmp,
    h = D * Math.tan((camera.fov * Math.PI) / 360);
  camera.getWorldDirection(fwd);
  right.crossVectors(fwd, camera.up).normalize();
  up.crossVectors(right, fwd);
  return out
    .copy(camera.position)
    .addScaledVector(fwd, D)
    .addScaledVector(right, xn * h * camera.aspect)
    .addScaledVector(up, yn * h);
}
function startVisitor(kind) {
  const hx = isle.c.x - camera.position.x,
    hz = isle.c.z - camera.position.z,
    dir = Math.random() < 0.5 ? 1 : -1;
  if (!visitors) makeVisitors();
  visit.kind = kind;
  visit.t = 0;
  if (kind === 'lanterns') {
    const homes = tiles.filter(t => t.type === 'dorf'),
      from = homes.length ? homes[Math.floor(Math.random() * homes.length)] : tiles[0],
      [x, z] = pos(from.q, from.r);
    visit.a.set(x, 0.35, z);
    visit.b.set(x + 0.8, 6.5, z + 0.5);
    visit.dur = 34;
    visit.g = visitors.lanterns;
  } else {
    // Die Bahn wird im Bild gelegt, nicht in der Welt: quer durch das obere Drittel, hinter der Mitte der Insel.
    // Weiter draußen läge sie bei der üblichen Sicht von schräg oben über dem Bildrand.
    const D = Math.hypot(hx, hz, isle.c.y - camera.position.y) + isle.ext * (kind === 'balloon' ? 0.75 : 0.2),
      yn = kind === 'balloon' ? 0.6 : 0.5;
    viewPoint(-1.25 * dir, yn, D, visit.a);
    viewPoint(1.25 * dir, yn + (kind === 'balloon' ? 0.08 : 0), D, visit.b);
    visit.a.y = Math.max(visit.a.y, 1.1);
    visit.b.y = Math.max(visit.b.y, 1.3);
    visit.dur = kind === 'balloon' ? 70 : 17;
    visit.g = visitors[kind];
    visit.g.rotation.y = Math.atan2(visit.b.x - visit.a.x, visit.b.z - visit.a.z) + (kind === 'flock' ? Math.PI : 0);
  }
  visit.g.visible = true;
}
function stepVisitors(dt) {
  if (!visit.kind) {
    if (RM || demo || !tiles.length || quality.level < 1 || calm === 'lapse' || photo) return;
    visit.wait -= dt;
    if (visit.wait > 0) return;
    visit.wait = 90 + Math.random() * 120;
    const autumn = shownSeason && shownSeason.key === 'autumn';
    startVisitor(nightK > 0.6 ? 'lanterns' : Math.random() < (autumn ? 0.75 : 0.4) ? 'flock' : 'balloon');
    return;
  }
  visit.t += dt;
  const k = visit.t / visit.dur,
    g = visit.g,
    fade = Math.min(1, k * 8, (1 - k) * 8); // erscheint und verschwindet weich
  if (k >= 1 || demo || (visit.kind === 'lanterns' && nightK < 0.4)) {
    g.visible = false;
    visit.kind = null;
    return;
  }
  if (visit.kind === 'lanterns') {
    g.position.set(0, 0, 0);
    for (const l of visitors.lights) {
      const kk = Math.max(0, Math.min(1, k * 1.15 - l.lag)),
        up = 1 - Math.pow(1 - kk, 1.6);
      l.one.position.set(
        visit.a.x + (visit.b.x - visit.a.x) * kk + l.dx + Math.sin(T * 0.6 + l.ph) * 0.12,
        visit.a.y + (visit.b.y - visit.a.y) * up,
        visit.a.z + (visit.b.z - visit.a.z) * kk + Math.cos(T * 0.5 + l.ph) * 0.12
      );
      l.one.scale.setScalar(Math.max(0.001, Math.min(1, kk * 10, (1 - kk) * 3)));
    }
    return;
  }
  g.position.lerpVectors(visit.a, visit.b, k);
  g.scale.setScalar(Math.max(0.001, fade) * (visit.kind === 'balloon' ? 0.8 : 1)); // kleiner als der eigene Ballon: er wirkt weiter weg
  if (visit.kind === 'balloon') g.position.y += Math.sin(T * 0.5) * 0.08;
  else
    for (const w of visitors.wings) {
      const f = Math.sin(T * 7 + w.ph) * 0.55;
      w.l.rotation.z = f;
      w.r.rotation.z = -f;
    }
}
on('newGame', () => {
  if (visit.g) visit.g.visible = false;
  visit.kind = null;
});
/* ---------- Nachts glitzert Mondlicht auf dem Wasser: einzelne Funken, die aufblinken und vergehen ---------- */
const glitter = (() => {
  const CAP = 360,
    g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(CAP * 3), 3));
  g.setAttribute('aPh', new THREE.BufferAttribute(new Float32Array(CAP), 1));
  g.setDrawRange(0, 0);
  const p = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uK: { value: 0 }, uPx: wxU.uPx },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `uniform float uT; uniform float uPx; attribute float aPh; varying float vA;
void main() {
  vA = pow(max(0.0, sin(uT * (0.7 + aPh * 0.9) + aPh * 40.0)), 8.0);
  vec4 mv = viewMatrix * vec4(position, 1.0);
  gl_PointSize = max(2.0, 0.085 * uPx / -mv.z);
  gl_Position = projectionMatrix * mv;
}`,
      fragmentShader: `uniform float uK; varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5);
  gl_FragColor = vec4(vec3(0.9, 0.95, 1.0) * smoothstep(0.5, 0.0, d) * vA * uK * 1.3, 1.0);
}`
    })
  );
  p.frustumCulled = false;
  p.visible = false;
  scene.add(p);
  return { p, CAP, sig: '', fc: 0 };
})();
function stepGlitter() {
  const on = nightK > 0.3 && !isWinter() && !RM && quality.level >= 1 && !demo;
  glitter.p.visible = on;
  if (!on) return;
  glitter.p.material.uniforms.uT.value = T;
  glitter.p.material.uniforms.uK.value = (nightK - 0.3) / 0.7;
  if (glitter.fc++ % 30) return;
  // nur neu verteilen, wenn sich die Wasserflächen geändert haben
  const water = tiles.filter(t => t.type === 'wasser' && !(t.built && anims.includes(t.built))),
    sig = water.length + ':' + tiles.length;
  if (sig === glitter.sig) return;
  glitter.sig = sig;
  const at = glitter.p.geometry.attributes.position,
    ph = glitter.p.geometry.attributes.aPh,
    per = Math.max(2, Math.min(7, Math.floor(glitter.CAP / Math.max(1, water.length))));
  let n = 0;
  for (const t of water) {
    const rand = rng(t.seed + 77),
      [cx, cz] = pos(t.q, t.r);
    for (let i = 0; i < per && n < glitter.CAP; i++) {
      const [x, z] = randHex(rand, 0.8);
      at.setXYZ(n, cx + x, -0.095, cz + z);
      ph.setX(n++, rand());
    }
  }
  at.needsUpdate = ph.needsUpdate = true;
  glitter.p.geometry.setDrawRange(0, n);
}
/* ---------- Kleine gerenderte Bilder: Ablage, Aufträge und Entdeckungen ---------- */
/* Vorschau der nächsten Kachel in der Ablage */
const pv = (() => {
  const cv = $('cur');
  try {
    const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
    r.outputEncoding = THREE.sRGBEncoding;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.0;
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    r.setSize(cv.clientWidth, cv.clientHeight, false);
    const s = new THREE.Scene();
    s.add(new THREE.HemisphereLight('#E6F1F5', '#8A7A5C', 0.6));
    const d = new THREE.DirectionalLight('#ffffff', 1.3);
    d.position.set(3, 6, 4);
    s.add(d);
    const cam = new THREE.PerspectiveCamera(22, cv.clientWidth / cv.clientHeight, 0.1, 60);
    cam.position.set(4.2, 4.4, 5.4);
    cam.lookAt(0, 0.12, 0);
    return { r, s, cam, w: makeWorld(s, 0.045, false), env: null };
  } catch (e) {
    return null;
  }
})();
try {
  const a = makeEnv(renderer),
    b = pv ? makeEnv(pv.r) : null;
  if (a && (!pv || b)) {
    envMain = a;
    if (pv) pv.env = b;
    waterMat.envMap = a;
    winMat.envMap = a;
  }
} catch (e) {
  envMain = null;
}
const thumbs = {},
  thumbWorld = pv ? makeWorld(pv.s, 0.42, false) : null;
if (thumbWorld) thumbWorld.root.visible = false;
const thumb = plainly(function thumb(kind, type) {
  const id = kind + (type || '');
  if (thumbs[id] !== undefined) return thumbs[id];
  thumbs[id] = '';
  if (!pv || !thumbWorld || kind === 'score') return '';
  const cells =
    kind === 'var'
      ? [[0, 0, type.split('#')[0], '#' + type.split('#')[1]]]
      : kind === 'area'
        ? [
            [0, 0, type],
            [1, 0, type],
            [0, 1, type]
          ]
        : kind === 'count'
          ? [[0, 0, type]]
          : kind === 'join'
            ? [
                [-1, 0, 'feld'],
                [0, 0, 'feld'],
                [1, 0, 'feld'],
                [1, -1, 'feld']
              ]
            : kind === 'four'
              ? [
                  [0, 0, 'wiese'],
                  [1, -1, 'wald'],
                  [-1, 0, 'wasser'],
                  [0, 1, 'feld'],
                  [1, 0, 'berg']
                ]
              : kind === 'big'
                ? [
                    [0, 0, 'wald'],
                    [1, -1, 'wald'],
                    [-1, 0, 'wald'],
                    [0, 1, 'wald'],
                    [1, 0, 'wald']
                  ]
                : kind === 'mix'
                  ? [
                      [0, 0, 'dorf'],
                      [1, -1, 'wald'],
                      [-1, 0, 'wasser'],
                      [0, 1, 'feld']
                    ]
                  : [
                      [1, -1, 'wiese'],
                      [1, 0, 'wald'],
                      [0, 1, 'feld'],
                      [-1, 1, 'wasser']
                    ];
  try {
    clearWorld(thumbWorld);
    let cx = 0,
      cz = 0;
    cells.forEach(([q, r, t, o], i) => {
      const [x, z] = pos(q, r);
      cx += x / cells.length;
      cz += z / cells.length;
      buildTile(thumbWorld, { type: t, opt: o, seed: 4711 + i * 131 + t.length * 17 }, x, z);
    });
    if (kind === 'fill') {
      cx = 0;
      cz = 0;
    }
    flush(thumbWorld);
    const k = cells.length > 1 ? 2.15 : kind === 'var' ? 0.82 : 1,
      keep = pv.cam.position.clone();
    pv.w.root.visible = false;
    thumbWorld.root.visible = true;
    pv.cam.position.set(cx + 4.2 * k, 4.4 * k, cz + 5.4 * k);
    pv.cam.lookAt(cx, 0.12, cz);
    if (envMain) {
      waterMat.envMap = pv.env;
      winMat.envMap = pv.env;
    }
    pv.r.render(pv.s, pv.cam);
    const url = pv.r.domElement.toDataURL('image/png');
    if (typeof url === 'string' && url.length > 200) thumbs[id] = url;
    thumbWorld.root.visible = false;
    pv.w.root.visible = true;
    clearWorld(thumbWorld);
    pv.cam.position.copy(keep);
    pv.cam.lookAt(0, 0.12, 0);
    pv.r.render(pv.s, pv.cam);
    if (envMain) {
      waterMat.envMap = envMain;
      winMat.envMap = envMain;
    }
  } catch (e) {
    if (thumbWorld) thumbWorld.root.visible = false;
    pv.w.root.visible = true;
  }
  return thumbs[id];
});
function showPreview(item) {
  if (!pv) return;
  clearWorld(pv.w);
  if (item) buildTile(pv.w, item, 0, 0);
  flush(pv.w);
  if (envMain) {
    waterMat.envMap = pv.env;
    winMat.envMap = pv.env;
  }
  pv.r.render(pv.s, pv.cam);
  if (envMain) {
    waterMat.envMap = envMain;
    winMat.envMap = envMain;
  }
}
/* ---------- Spielregeln ---------- */
const TYPES = {
  wald: { name: 'Wald', rule: '+10 je Wald nebenan', w: 24, ms: [4, 8, 12, 16], dot: '#3A8051' },
  feld: { name: 'Feld', rule: '+10 je Feld, +5 je Dorf nebenan', w: 20, ms: [4, 8, 12, 16], dot: '#D9B24A' },
  wasser: { name: 'Wasser', rule: '+10 je Wasser nebenan', w: 18, ms: [4, 8, 12, 16], dot: '#3FA0CE' },
  wiese: { name: 'Wiese', rule: '+5 je Nachbar, egal welcher', w: 16, ms: [5, 10], dot: '#8FC764' },
  dorf: { name: 'Dorf', rule: '+5 je Landschaftsart nebenan', w: 14, ms: [3, 6, 9], dot: '#C2513E' },
  berg: { name: 'Berg', rule: '+15 je Berg nebenan', w: 10, ms: [3, 6, 9], dot: '#8C948E' },
  wueste: { name: 'Wüste', rule: '+10 je Wasser und Dorf, +5 je Wüste, −5 je Wald und Feld nebenan', w: 8, ms: [3, 6, 9], dot: '#E2B872' },
  fluss: { name: 'Fluss', rule: '+10 je Fluss und Wasser, +5 je Feld nebenan', w: 8, ms: [3, 6, 9], dot: '#62B8E2' }
};
CAPCOL.wueste = col('#E3C489');
CAPCOL.fluss = col('#86BF5E');
/* Die Wüste gibt es erst, wenn das Reisetagebuch weit genug gefüllt ist; die Insel des Tages bleibt für alle gleich und kommt ohne sie aus */
const desertOpen = () => reached('wueste');
let desertGame = false;
/* Der Fluss kommt mit der ersten Etappe der Seeninsel dazu. Er verbindet sich sichtbar mit Flüssen und Wasser nebenan. */
const riverOpen = () => campDone('wasser', 0);
let riverGame = false;
const typesNow = () => ORDER.filter(t => (t !== 'wueste' || desertGame) && (t !== 'fluss' || riverGame));
const ORDER = Object.keys(TYPES);
const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, -1],
  [-1, 1]
];
/* Spielarten: gleiche Kacheln und Wertung, andere Rahmenbedingungen */
const MODES = {
  free: {
    name: 'Freie Insel',
    info: 'Zufällige Kacheln, Aufträge bringen Nachschub',
    deck: 26,
    quests: 3,
    bonus: true,
    medals: [750, 550, 350]
  },
  daily: {
    need: 1,
    name: 'Insel des Tages',
    info: 'Für alle dieselben Kacheln und Aufträge, jeden Tag mit einer anderen Sonderregel',
    hint: 'Heute bauen alle dieselbe Insel. Jeden Tag gilt eine andere Sonderregel, sie steht oben links: Tippe darauf für die Erklärung.',
    deck: 26,
    quests: 3,
    bonus: true,
    medals: [750, 550, 350]
  },
  storm: {
    need: 6,
    name: 'Stürmische Insel',
    info: 'Alle 6 Kacheln zieht ein Sturm auf und reißt die ungeschützteste Randkachel fort',
    deck: 28,
    quests: 3,
    bonus: true,
    medals: [700, 500, 300],
    hint: 'Alle 6 Kacheln zieht ein Sturm auf. Er reißt die Kachel fort, die am weitesten ins Freie ragt. Berge und Wälder brechen den Wind: Eine Kachel neben einem Berg oder neben zwei Wäldern bleibt liegen, ebenso der Ankerplatz. Jede verlorene Kachel kostet 25 Punkte. Findet der Sturm nichts, gibt es 30 Punkte dazu.'
  },
  seasons: {
    hidden: true,
    name: 'Jahreszeiten',
    info: 'Alle 7 Kacheln wechselt die Jahreszeit und belohnt eine andere Landschaft',
    deck: 28,
    quests: 3,
    bonus: true,
    medals: [1050, 850, 650],
    hint: 'Alle 7 Kacheln wechselt die Jahreszeit. Jede verdoppelt eine Landschaft: Frühling Wiese, Sommer Feld, Herbst Wald, Winter Berg. Im Winter ist das Wasser gefroren und bringt jeder Kachel nebenan +5.'
  },
  short: {
    hidden: true,
    name: 'Ankunft',
    info: '12 Kacheln, eine Partie in zwei Minuten',
    deck: 12,
    quests: 2,
    bonus: true,
    medals: [220, 170, 120]
  },
  tight: {
    hidden: true,
    name: 'Enge Insel',
    info: 'Ein festes Sechseck füllen, jede Kachel zählt',
    deck: 34,
    quests: 3,
    bonus: false,
    radius: 3,
    medals: [900, 750, 600],
    hint: 'Fülle das ganze Sechseck. Es gibt keine Bonuskacheln: Aufträge und geschlossene Lücken bringen stattdessen Punkte.'
  },
  zen: {
    need: 4,
    name: 'Zen',
    info: 'Ohne Punkte und ohne Ende, du wählst jede Kachel',
    deck: Infinity,
    quests: 0,
    bonus: false,
    hint: 'Wähle unten eine Landschaft und baue ohne Punkte und ohne Ende. Die Tageszeit stellst du selbst.'
  }
};
const MEDAL_NAMES = ['Gold', 'Silber', 'Bronze'];
const HINT =
  'Tippe auf ein markiertes Feld, um die Kachel zu legen. Ziehen dreht die Insel. Felder mit ★ erfüllen einen Auftrag oder schließen eine Lücke. Landschaften verwandeln sich, wenn die richtige Nachbarin daneben liegt.';
const ZEN_U = [0.08, 0.35, 0.68, 1],
  ZEN_DAY = ['Morgen', 'Mittag', 'Abend', 'Nacht'],
  ZEN_MAX = 90;
const cfg = () => MODES[mode];
const hexDist = (q, r) => (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2;
function shapeCells(rad) {
  const out = [];
  for (let q = -rad; q <= rad; q++) for (let r = Math.max(-rad, -q - rad); r <= Math.min(rad, -q + rad); r++) out.push([q, r]);
  return out;
}
const key = (q, r) => q + ',' + r;
/* ---------- Zustand der laufenden Insel, Einstellungen und gespeicherter Fortschritt ---------- */
let tiles = [],
  map = new Map(),
  queue = [],
  frontier = new Map();
let remaining = 26,
  score = 0,
  runTime = 0, // gespielte Sekunden auf dieser Insel
  gifted = {}, // welche Werkstätten auf dieser Insel ihre Kachel schon geschenkt haben
  pts = { tile: 0, find: 0, quest: 0, gap: 0, meet: 0, storm: 0, best: 0 }, // woher die Punkte dieser Insel kommen
  placed = 0,
  over = false,
  hover = null,
  kb = -1;
let mode = 'free',
  quests = [],
  questsDone = 0,
  questLv = {}; // wie oft jede Auftragssorte auf dieser Insel schon erfüllt wurde
const tileSt = { s: 1 },
  questSt = { s: 2 };
let demo = false,
  demoTimer = 0,
  dialP = 0,
  zenType = 'wald',
  zenDay = 0;
/* Einstellungen liegen wie die Rekorde nur in diesem Browser */
const settings = {
  sound: true,
  music: true,
  numbers: true,
  spin: false,
  weather: true,
  tilt: false,
  quality: 'auto',
  cap30: false,
  big: false,
  fps: false,
  autoLevel: -1
};
try {
  Object.assign(settings, JSON.parse(localStorage.getItem('diorama-settings') || '{}'));
} catch (e) {}
let runBase = 0;
let anims = [],
  uDay = 0.06,
  dayMax = 0.06,
  autoDist = true,
  lastMove = null,
  fc = 0;
/* Rekorde und Serie liegen nur in diesem Browser */
const stats = {
  journey: 0,
  found: {},
  best: 0,
  games: 0,
  quests: 0,
  dailyDate: '',
  dailyBest: 0,
  streak: 0,
  lastDaily: '',
  bestBy: {}
};
try {
  Object.assign(stats, JSON.parse(localStorage.getItem('diorama-stats') || '{}'));
  delete stats.gallery; // die frühere Bildergalerie gibt es nicht mehr: ihre Bilder verlassen den Spielstand beim nächsten Speichern
  stats.best = Math.max(stats.best, +localStorage.getItem('diorama-best') || 0);
} catch (e) {}
if (!stats.bestBy || typeof stats.bestBy !== 'object') stats.bestBy = {};
const saveStats = () => {
  try {
    localStorage.setItem('diorama-stats', JSON.stringify(stats));
  } catch (e) {}
};
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const today = () => ymd(new Date());
const dayBefore = s => {
  const [y, m, d] = s.split('-').map(Number);
  return ymd(new Date(y, m - 1, d - 1));
};
/* Zufall mit merkbarem Zustand: die Insel des Tages zieht für alle dieselben Kacheln */
function next(st) {
  st.s = (st.s + 0x6d2b79f5) | 0;
  let t = Math.imul(st.s ^ (st.s >>> 15), 1 | st.s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
/* Spielzeit lesbar: unter einer Stunde in Minuten, darüber in Stunden und Minuten */
const fmtTime = sec => {
  const m = Math.floor((sec || 0) / 60);
  return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min';
};
/* ---------- Sonderregel der laufenden Insel: Etappen der Reise und die Insel des Tages spielen in fester Jahreszeit oder bei Nacht und bevorzugen eine Landschaft ---------- */
const DAILY_SKIES = ['spring', 'summer', 'autumn', 'winter', 'night', null];
const DAILY_MORE = ['wald', 'feld', 'wasser', 'wiese', 'dorf', 'berg', null, null];
const MORE_NAMES = {
  wald: 'mehr Wald',
  feld: 'mehr Felder',
  wasser: 'mehr Wasser',
  wiese: 'mehr Wiesen',
  dorf: 'mehr Dörfer',
  berg: 'mehr Berge'
};
const dailyRules = new Map();
// Die Regel des Tages folgt allein aus dem Datum, damit sie für alle gleich ist
function dailyRule(day) {
  if (dailyRules.has(day)) return dailyRules.get(day);
  const h = Math.imul(day ^ 0x5bd1e995, 2654435761) >>> 0,
    sky = DAILY_SKIES[h % DAILY_SKIES.length],
    more = DAILY_MORE[(h >>> 8) % DAILY_MORE.length],
    S = sky && sky !== 'night' ? SEASONS.find(x => x.key === sky) : null,
    parts = [sky === 'night' ? 'Nacht' : S ? `${S.name}: ${S.note}` : '', more ? MORE_NAMES[more] : ''].filter(Boolean),
    rule = {
      season: S ? sky : null,
      night: sky === 'night',
      more,
      short:
        [sky === 'night' ? '☾ Nacht' : S ? `${S.glyph} ${S.name}` : '', more ? MORE_NAMES[more] : ''].filter(Boolean).join(' · ') ||
        'ohne Sonderregel',
      label: parts.join(' · ') || 'ohne Sonderregel'
    };
  dailyRules.set(day, rule);
  return rule;
}
const todayNumber = () => parseInt(today().replace(/-/g, ''), 10);
const campRules = new Map();
function gameRule() {
  if (mode === 'camp' && camp) {
    const id = camp.type + camp.i;
    let rule = campRules.get(id);
    if (!rule) {
      const st = STAGES[camp.type][camp.i];
      rule = { season: st.season || null, night: !!st.night, more: camp.type };
      campRules.set(id, rule); // die Bildschleife fragt in jedem Bild
    }
    return rule;
  }
  return mode === 'daily' ? dailyRule(runBase) : null;
}
/* ---------- Kachelbeutel: gemischte Ziehung ohne lange Serien ---------- */
/* Kacheln kommen aus einem gemischten Beutel statt aus reinem Würfeln: in je 12 Kacheln steckt jede Landschaft, und nie liegt dreimal dieselbe hintereinander */
const BAGMIX = ['wald', 'wald', 'wald', 'feld', 'feld', 'wasser', 'wasser', 'wiese', 'wiese', 'dorf', 'dorf', 'berg'];
let bag = [],
  lastTypes = [];
/* In einer Etappe der Reise kommt die Landschaft des Reiseziels deutlich häufiger: auf der Waldinsel vor allem Wald */
function bagMix() {
  const b = BAGMIX.slice();
  if (desertGame) b.push('wueste');
  if (riverGame) b.push('fluss');
  const more = (gameRule() || {}).more;
  if (more) for (let k = 0; k < 5; k++) b.push(more);
  return b;
}
function freshBag() {
  const b = bagMix();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(next(tileSt) * (i + 1)),
      t = b[i];
    b[i] = b[j];
    b[j] = t;
  }
  return b;
}
function drawType() {
  if (!bag.length) bag = freshBag();
  let i = bag.length - 1;
  if (lastTypes[0] === bag[i]) {
    const triple = lastTypes[1] === bag[i];
    if (triple && !bag.some(t => t !== bag[i])) {
      bag = freshBag().concat(bag);
      i = bag.length - 1;
    } // nur noch dieselbe Landschaft im Beutel: den nächsten dazunehmen
    let j = -1;
    for (let k = bag.length - 1; k >= 0; k--)
      if (bag[k] !== bag[i]) {
        j = k;
        break;
      }
    if (j >= 0 && (triple || next(tileSt) < 0.5)) i = j;
  }
  const t = bag.splice(i, 1)[0];
  lastTypes = [t, lastTypes[0]];
  return t;
}
function newItem(type) {
  if (!type) type = drawType();
  const x = next(tileSt);
  const opt =
    type === 'dorf' && x < 0.35 ? 'church' : type === 'feld' && x < 0.3 ? 'mill' : type === 'wasser' && x < 0.35 ? 'boat' : undefined;
  return { type, opt, seed: Math.floor(next(tileSt) * 2 ** 31) };
}
/* Mit wie vielen Kacheln einer Landschaft bis zum Ende der Insel zu rechnen ist: die schon gezogenen in der Ablage, der Rest des
   angebrochenen Beutels, jeder volle Beutel danach und vom letzten, nur noch angebrochenen Beutel der Anteil, der im Mittel kommt.
   Das ist bewusst keine Garantie: Aufträge sollen fordern dürfen, aber nicht aussichtslos sein. */
function comingTiles(type) {
  if (!isFinite(remaining)) return Infinity;
  let left = remaining,
    n = 0;
  for (const it of queue) {
    if (left <= 0) break;
    left--;
    if (it.type === type) n++;
  }
  const rest = bag.slice(Math.max(0, bag.length - left));
  n += rest.filter(t => t === type).length;
  left = Math.max(0, left - rest.length);
  const mix = bagMix(),
    per = mix.filter(t => t === type).length;
  return n + Math.floor(left / mix.length) * per + Math.round(((left % mix.length) * per) / mix.length);
}
/* ---------- Aufträge: mehrere laufen gleichzeitig, jeder erfüllte bringt Punkte und eine Kachel Nachschub ---------- */
const QMIN = { wald: 3, feld: 3, wasser: 3, wiese: 3, dorf: 2, berg: 2, wueste: 2, fluss: 2 };
function largest(type) {
  let m = 0;
  const seen = new Set();
  for (const t of tiles) if (t.type === type && !seen.has(key(t.q, t.r))) m = Math.max(m, groupSize(t.q, t.r, seen));
  return m;
}
/* Erklärung zu einem Auftrag: was zählt, wie weit man ist, was es bringt */
function showQuest(qu) {
  const N = qu.type ? TYPES[qu.type].name : '',
    C = cfg();
  let text,
    prog = '';
  if (qu.kind === 'area') {
    const cur = largest(qu.type);
    text = `Lege ${N}-Kacheln so, dass ${qu.n} davon ein zusammenhängendes Gebiet bilden. Zusammenhängend heißt: Die Kacheln berühren sich an einer Kante. Erfüllt ist der Auftrag mit der Kachel, die das Gebiet auf ${qu.n} bringt.`;
    prog = `Dein größtes ${N}-Gebiet hat gerade ${cur} ${cur === 1 ? 'Kachel' : 'Kacheln'}.`;
  } else if (qu.kind === 'count') {
    text = `Lege ${qu.n} ${N}-Kacheln. Wohin, ist egal, sie müssen sich nicht berühren. Gezählt wird ab dem Moment, in dem der Auftrag erschienen ist.`;
    prog = `Bisher ${Math.min(qu.p, qu.n)} von ${qu.n}.`;
  } else if (qu.kind === 'score')
    text = `Lege eine Kachel, die mit einem einzigen Zug mindestens ${qu.n} Punkte bringt. Die Zahl auf jedem freien Feld zeigt, wie viele Punkte die aktuelle Kachel dort gibt. Viele gleiche Nachbarn bringen am meisten.`;
  else if (qu.kind === 'turn')
    text =
      'Lege eine Kachel so, dass sich etwas verwandelt: sie selbst oder eine Nachbarin. Welche Nachbarschaften das auslösen, steht in der Ablage unter der Kachel. Hier zeigt kein Stern das passende Feld, das findest du selbst.';
  else if (qu.kind === 'join')
    text =
      'Lege eine Kachel zwischen zwei getrennte Gebiete derselben Landschaft, sodass sie zu einem zusammenwachsen. Zum Beispiel einen Wald in die Lücke zwischen zwei Wäldern.';
  else if (qu.kind === 'four')
    text =
      'Lege eine Kachel auf ein Feld, das an mindestens 4 verschiedene Landschaften grenzt. Solche Felder entstehen, wenn du die Insel bunt mischst statt große Gebiete zu bauen.';
  else if (qu.kind === 'fill')
    text = `Lege eine Kachel auf ein freies Feld, das schon an ${qu.n === 6 ? 'sechs Kacheln grenzt, also ringsum eingeschlossen ist' : 'mindestens ' + qu.n + ' Kacheln grenzt'}. Solche Felder entstehen in Buchten und Lücken der Insel.`;
  else
    text = `Lege ein Dorf auf ein Feld, das an mindestens ${qu.n} verschiedene Landschaften grenzt, zum Beispiel an Wald, Feld und Wasser. Andere Dörfer zählen als eigene Landschaft mit.`;
  showInfo(
    '★ ' + qu.text,
    text,
    prog,
    'Belohnung: ' +
      (C.bonus ? '1 zusätzliche Kachel und 30 Punkte.' : '60 Punkte.') +
      ' Felder mit ★ erfüllen mit der aktuellen Kachel einen Auftrag. Danach kommt sofort ein neuer.',
    qu.kind === 'score' || questBadge(qu) ? '' : thumb(qu.kind, qu.type)
  );
}
function showInfo(title, text, prog, foot, img) {
  $('qiTitle').textContent = title;
  $('qiText').textContent = text;
  $('qiProg').textContent = prog || '';
  $('qiProg').hidden = !prog;
  $('qiReward').textContent = foot || '';
  $('qiReward').hidden = !foot;
  $('qiImg').hidden = !img;
  if (img) $('qiImg').src = img;
  menu.hidden = true;
  $('settings').hidden = true;
  $('questInfo').hidden = false;
  $('qiClose').focus();
  sfxUi('tick');
}
/* Weitere Auftragsarten kommen mit der Reise dazu: je eine, sobald eine Insel vollendet ist.
   Auf der Insel des Tages bleiben sie aus, damit alle dieselben Aufträge bekommen. */
const QUEST_EXTRA = [
  { kind: 'turn', isle: 'wald', n: 1, text: 'Eine Verwandlung auslösen', badge: '✦', short: 'Verwandlung', name: 'Verwandlung' },
  { kind: 'join', isle: 'feld', n: 2, text: 'Zwei Gebiete verbinden', badge: '2', short: '2 Gebiete', name: 'Gebiete verbinden' },
  { kind: 'four', isle: 'berg', n: 4, text: 'Kachel neben 4 Landschaftsarten', badge: '4', short: '4 Arten', name: 'Bunte Ecke' }
];
function questOpen(X) {
  return campDone(X.isle, 2);
}
const questBadge = qu => (QUEST_EXTRA.find(X => X.kind === qu.kind) || {}).badge || '';
/* Ein neuer Auftrag muss mit dem, womit bis zum Ende der Insel zu rechnen ist, zu schaffen sein: fordernd, aber nicht aussichtslos */
const SCORE_STEPS = [20, 30, 40, 50, 60],
  SCORE_NEED = { 20: 3, 30: 5, 40: 8, 50: 10, 60: 12 }; // so viele Züge sollten für einen so hohen Zug mindestens bleiben
function questFits(q) {
  if (!isFinite(remaining)) return true;
  if (q.kind === 'count') return comingTiles(q.type) >= q.n;
  if (q.kind === 'area') return comingTiles(q.type) >= q.n - q.p;
  if (q.kind === 'score') return remaining >= SCORE_NEED[q.n];
  if (q.kind === 'mix') return comingTiles('dorf') >= 1;
  if (q.kind === 'fill') return remaining >= 2;
  return remaining >= 3; // Verwandlung, Gebiete verbinden, Bunte Ecke
}
/* Aufträge wachsen mit: questLv merkt je Insel, wie oft eine Sorte schon erfüllt wurde. Ein Gebiet muss jedes Mal weiter wachsen,
   gezählt wird jedes Mal eine Kachel mehr, ein Zug muss mehr Punkte bringen als der letzte, und einmalige Kunststücke kommen
   höchstens zweimal. So lässt sich keine leichte Sorte endlos gegen Bonuskacheln tauschen. */
const questKey = q => (q.kind === 'area' || q.kind === 'count' ? q.kind + q.type : q.kind),
  questLvOf = k => questLv[k] || 0;
function questDone(q) {
  if (q.kind === 'score') questLv.score = Math.max(questLvOf('score'), q.n);
  else questLv[questKey(q)] = questLvOf(questKey(q)) + 1;
}
function genQuest(not) {
  for (let tries = 0; tries < 40; tries++) {
    const extra = mode === 'daily' ? [] : QUEST_EXTRA.filter(X => questOpen(X) && questLvOf(X.kind) < 2),
      share = 0.08 * extra.length,
      r0 = next(questSt),
      r = r0 < share ? -1 : (r0 - share) / (1 - share), // der Rest verteilt sich wie bisher
      pool = typesNow(),
      type = pool[Math.floor(next(questSt) * pool.length)],
      N = TYPES[type].name;
    let q;
    if (r < 0) {
      const X = extra[Math.min(extra.length - 1, Math.floor(r0 / 0.08))];
      q = { kind: X.kind, n: X.n, p: 0, text: X.text };
    } else if (r < 0.4) {
      const cur = largest(type),
        n = Math.max(QMIN[type], cur + 1 + Math.floor(next(questSt) * 2) + questLvOf('area' + type));
      q = { kind: 'area', type, n, p: cur, text: `${N}-Gebiet mit ${n}` };
    } else if (r < 0.68) {
      const n = (type === 'dorf' || type === 'berg' || type === 'wueste' || type === 'fluss' ? 2 : 3) + questLvOf('count' + type);
      q = { kind: 'count', type, n, p: 0, text: `${n}× ${N} legen` };
    } else if (r < 0.86) {
      const open = SCORE_STEPS.filter(n => n > questLvOf('score')),
        n = open[Math.floor(next(questSt) * Math.min(open.length, questLvOf('score') ? 2 : 3))];
      if (!n) continue; // die Leiter ist erklommen
      q = { kind: 'score', n, p: 0, text: `Ein Zug mit ${n} Punkten` };
    } else if (r < 0.94) {
      const n = 4 + questLvOf('fill');
      if (n > 6) continue;
      q = { kind: 'fill', n, p: 0, text: n === 6 ? 'Eine Lücke ganz schließen' : `Kachel mit ${n} Nachbarn legen` };
    } else {
      const n = 3 + questLvOf('mix');
      if (n > 4) continue;
      q = { kind: 'mix', n, p: 0, text: `Dorf neben ${n} Landschaftsarten` };
    }
    if (tries < 30 && not && questKey(q) === not) continue; // was eben erfüllt wurde, kommt nicht gleich wieder
    if (!quests.some(o => o && o.kind === q.kind && o.type === q.type) && questFits(q)) return q;
  }
  return { kind: 'fill', n: 4, p: 0, text: 'Kachel mit 4 Nachbarn legen' };
}
// groups: wie viele getrennte Gebiete der eigenen Art die Kachel berührt; changed: ob der Zug eine Verwandlung ausgelöst hat (vorab nicht bekannt)
function questHit(qu, type, g, nb, distinct, size, groups, changed) {
  if (qu.kind === 'turn') return !!changed;
  if (qu.kind === 'join') return groups >= qu.n;
  if (qu.kind === 'four') return distinct >= qu.n;
  if (qu.kind === 'area') return type === qu.type && size >= qu.n;
  if (qu.kind === 'count') return type === qu.type && qu.p + 1 >= qu.n;
  if (qu.kind === 'score') return g >= qu.n;
  if (qu.kind === 'fill') return nb >= qu.n;
  return type === 'dorf' && distinct >= qu.n;
}
/* Übersicht im Menü: oben, was auf dieser Insel gerade läuft, darunter alle Auftragsarten mit dem, was sie verlangen */
const QUEST_KINDS = [
  {
    kind: 'area',
    name: 'Gebiet',
    eg: 'Wald-Gebiet mit 5',
    short: 'Gleiche Kacheln zu einem Gebiet verbinden.',
    text: 'Gleiche Kacheln so legen, dass sie sich berühren und zusammen die geforderte Größe erreichen.'
  },
  {
    kind: 'count',
    name: 'Anzahl',
    eg: '3× Feld legen',
    short: 'Eine Landschaft mehrmals legen, egal wohin.',
    text: 'Eine Landschaft mehrmals legen, egal wohin. Gezählt wird ab dem Erscheinen des Auftrags.'
  },
  {
    kind: 'score',
    name: 'Großer Zug',
    eg: 'Ein Zug mit 30 Punkten',
    short: 'Mit einer einzigen Kachel viele Punkte holen.',
    text: 'Mit einer einzigen Kachel die geforderte Punktzahl holen.'
  },
  {
    kind: 'fill',
    name: 'Lücke füllen',
    eg: 'Kachel mit 4 Nachbarn legen',
    short: 'Eine Bucht mit vier Nachbarn schließen.',
    text: 'Eine Kachel in eine Bucht legen, die schon an vier Kacheln grenzt.'
  },
  {
    kind: 'mix',
    name: 'Dorf mit Aussicht',
    eg: 'Dorf neben 3 Landschaftsarten',
    short: 'Ein Dorf zwischen drei Landschaften setzen.',
    text: 'Ein Dorf dorthin legen, wo drei verschiedene Landschaften angrenzen.'
  }
];
function openQuests() {
  menu.hidden = true;
  const C = cfg(),
    live = !demo && !over && C.quests ? quests.filter(Boolean) : [],
    total = stats.quests || 0,
    rows = [],
    el = (tag, cls, text) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text !== undefined) e.textContent = text;
      return e;
    },
    /* Jede Art zeigt ihre Miniatur; wo es keine gibt, steht ein Sechseck mit Zeichen */
    art = (kind, type, badge) => {
      const box = el('span', 'questArt'),
        src = kind === 'turn' ? findImg('wald', 1) || thumb('count', 'wald') : thumb(kind === 'score' ? 'big' : kind, type);
      if (src) box.append(Object.assign(document.createElement('img'), { src, alt: '' }));
      if (badge) box.append(el('i', 'questMark', badge));
      return box;
    },
    egType = { area: 'wald', count: 'feld' };
  $('questsLead').replaceChildren(
    ...[
      [String(total), total === 1 ? 'Auftrag erfüllt' : 'Aufträge erfüllt'],
      [C.bonus ? '+1' : '+60', C.bonus ? 'Kachel und 30 Punkte' : 'Punkte je Auftrag'],
      [String(QUEST_KINDS.length + QUEST_EXTRA.filter(questOpen).length), `von ${QUEST_KINDS.length + QUEST_EXTRA.length} Arten offen`]
    ].map(([n, t]) => {
      const box = el('div', 'questStat');
      box.append(el('b', '', n), el('small', '', t));
      return box;
    })
  );
  if (live.length) {
    rows.push(el('p', 'questHead', 'Auf dieser Insel'));
    for (const qu of live) {
      const b = el('button', 'questCard live'),
        body = el('span', 'questBody'),
        cur = qu.kind === 'area' ? largest(qu.type) : qu.kind === 'count' ? Math.min(qu.p, qu.n) : null;
      b.type = 'button';
      body.append(el('b', '', qu.text));
      if (cur !== null) {
        const bar = el('span', 'questBar'),
          fill = el('i');
        fill.style.width = Math.min(100, (cur / qu.n) * 100) + '%';
        bar.append(fill);
        body.append(bar, el('small', '', `${cur} von ${qu.n}`));
      } else body.append(el('small', '', 'Mit einem einzigen Zug zu schaffen'));
      b.append(art(qu.kind, qu.type, qu.kind === 'score' ? qu.n : questBadge(qu)), body, el('span', 'questGo', '›'));
      b.setAttribute('aria-label', qu.text + ', Erklärung öffnen');
      b.addEventListener('click', () => {
        $('questsBox').hidden = true;
        showQuest(qu);
      });
      rows.push(b);
    }
  }
  rows.push(el('p', 'questHead', 'Alle Arten'));
  const kinds = QUEST_KINDS.concat(
    QUEST_EXTRA.map(X => ({
      kind: X.kind,
      name: X.name,
      badge: X.badge,
      locked: !questOpen(X),
      isle: destOf(X.isle).name,
      text:
        X.kind === 'turn'
          ? 'Eine Kachel so legen, dass sich etwas verwandelt.'
          : X.kind === 'join'
            ? 'Zwei getrennte Gebiete derselben Landschaft zusammenführen.'
            : 'Eine Kachel dorthin legen, wo vier Landschaften angrenzen.'
    }))
  );
  const grid = el('div', 'questGrid');
  for (const K of kinds) {
    const card = el('div', 'questTile' + (K.locked ? ' locked' : '')),
      done = (stats.qk && stats.qk[K.kind]) || 0;
    card.append(
      K.locked ? el('span', 'questArt shut', '?') : art(K.kind, egType[K.kind], K.kind === 'score' ? '★' : K.badge),
      el('b', '', K.locked ? 'Noch verborgen' : K.name),
      el('small', '', K.locked ? `Wartet hinter der ${K.isle}.` : K.short || K.text)
    );
    if (done && !K.locked) card.append(el('span', 'questCount', done + '×'));
    grid.append(card);
  }
  rows.push(grid);
  $('questsList').replaceChildren(...rows);
  $('questsBox').hidden = false;
  $('questsClose').focus({ preventScroll: true });
  $('questsBox').scrollTop = 0;
}
$('openQuests').addEventListener('click', openQuests);
$('questsClose').addEventListener('click', () => {
  $('questsBox').hidden = true;
});
/* ---------- Entdeckungen im Spiel: welche Variante eine Kachel annimmt und wie Nachbarn sich verwandeln ---------- */
/* Welche Gestalt eine Kachel annimmt, bestimmen ihre Nachbarn; Kirche, Mühle und Boot bleiben, was sie sind */
const REACT = {};
for (const R of REACTIONS) (REACT[R.type] = REACT[R.type] || []).push(R);
function variantFor(q, r, type, opt, seed, all) {
  if (opt) return 0;
  const ns = neighbours(q, r),
    near = new Set(ns.map(n => n.type)),
    S = seasonAt(placed),
    info = {
      has: {},
      find: {}, // welche Entdeckungen nebenan liegen: darauf bauen die Ketten
      cnt: { wald: 0, wiese: 0, feld: 0, dorf: 0, berg: 0, wasser: 0, wueste: 0, fluss: 0 },
      kinds: near.size,
      season: S ? S.key : '',
      night: !!(gameRule() || {}).night || nightK > 0.55
    };
  for (const n of ns) {
    info.has[n.type] = true;
    const NR = !n.opt && RBY[n.type + n.v];
    if (NR) info.find[NR.key || NR.id] = true;
    info.cnt[n.type]++;
  }
  const ok = R => all || demo || can(R); // nur was die Reise schon geöffnet hat, kann entstehen
  for (const R of REACT[type]) if (ok(R) && R.special && R.when(info)) return R.v; // Besonderes geht vor Seltenem, Seltenes vor Einfachem
  for (const R of REACT[type]) if (ok(R) && R.rare && !R.special && R.when(info)) return R.v;
  for (const R of REACT[type]) if (ok(R) && !R.rare && near.has(R.near)) return R.v;
  return type === 'feld' && seed & 1 ? 1 : 0;
}
/* Was sich verwandeln würde, läge die nächste Kachel auf diesem Feld: 0 nichts, 1 eine bekannte Verwandlung, 2 eine neue Entdeckung.
   Die Kachel wird dafür kurz in die Karte gelegt und wieder herausgenommen. */
function turnsAt(q, r, item) {
  const k = key(q, r),
    ghost = { q, r, type: item.type, opt: item.opt, seed: item.seed, v: 0 };
  let out = 0;
  const see = id => {
    if (!RBY[id]) return;
    // nur Seltenes und Besonderes gilt als Fund, auf den ein Feld hinweist: einfache Verwandlungen entstehen ohnehin fast überall
    out = Math.max(out, (stats.found && stats.found[id]) || !RBY[id].rare ? 1 : 2);
  };
  map.set(k, ghost);
  if (!item.opt) see(item.type + variantFor(q, r, item.type, item.opt, item.seed));
  for (const [da, db] of DIRS) {
    const n = map.get(key(q + da, r + db));
    if (!n || n.opt || (RBY[n.type + n.v] && RBY[n.type + n.v].special)) continue;
    const nv = variantFor(n.q, n.r, n.type, n.opt, n.seed);
    if (nv !== n.v) {
      out = Math.max(out, 1);
      see(n.type + nv);
    }
  }
  map.delete(k);
  return out;
}
let gameFinds = [];
/* Eine Kachel verwandelt sich: die alte Gestalt verschwindet, die neue setzt sich mit einem kleinen Hüpfer an ihre Stelle */
function transformTile(t, nv, wait) {
  const b = t.built,
    [cx, cz] = pos(t.q, t.r);
  if (b) {
    for (const rg of b.ranges) {
      rg.p.im.instanceMatrix.array.fill(0, rg.s * 16, rg.s * 16 + rg.base.length);
      rg.p.touch(rg.s, rg.s + rg.base.length / 16);
    }
    for (const g of [b.g, b.wg]) {
      MAIN.root.remove(g);
      g.traverse(o => {
        if (o.geometry) o.geometry.dispose();
      });
      const i = MAIN.groups.indexOf(g);
      if (i >= 0) MAIN.groups.splice(i, 1);
    }
    for (const s of b.smoke) {
      scene.remove(s.m);
      const i = smoke.indexOf(s);
      if (i >= 0) smoke.splice(i, 1);
    }
    if (b.g1 > b.g0) {
      const at = glow.p.geometry.attributes.position;
      for (let i = b.g0; i < b.g1; i++) at.setY(i, -999);
      at.needsUpdate = true;
    }
    anims = anims.filter(a => a !== b);
    movers = movers.filter(mv => mv.owner !== b);
  }
  if (t.type === 'dorf') {
    const l = LIGHTS.find(x => !x.userData.free && Math.abs(x.position.x - cx) < 0.01 && Math.abs(x.position.z - cz - 0.1) < 0.01);
    if (l) l.userData.free = true;
  }
  holes++;
  t.v = nv;
  construct(t, true, 0.5, wait);
}
function discover(id, delay) {
  if (demo || !RBY[id]) return;
  if (!stats.found) stats.found = {};
  if (stats.found[id]) return;
  stats.found[id] = 1;
  saveStats();
  gameFinds.push(id);
  if (RBY[id].rare)
    setTimeout(
      () =>
        tipOnce(
          RBY[id].special ? 'special' : 'rare',
          RBY[id].special
            ? 'Besondere Entdeckungen entstehen nur in einer bestimmten Jahreszeit oder bei Nacht.'
            : 'Seltene Entdeckungen brauchen mehr als einen passenden Nachbarn.'
        ),
      delay + 2500
    );
  if (!RBY[id].rare) return; // einfache Entdeckungen nennt schon die Kachel selbst; die Karte oben bleibt Seltenem und Besonderem
  celebrate(
    RBY[id].name,
    'Neue Entdeckung',
    delay,
    (RBY[id].special ? 'Besondere Entdeckung · ' : RBY[id].rare ? 'Seltene Entdeckung · ' : 'Entdeckung · ') + recipe(RBY[id]),
    '✦'
  );
}
/* ---------- Die Insel als Ganzes: Kacheln setzen, neu aufbauen, Nachbarn und Ausmaße ---------- */
function construct(t, animate, lift, wait) {
  const [cx, cz] = pos(t.q, t.r),
    s0 = smoke.length,
    g0 = glow.n;
  riverArms = t.type === 'fluss' ? DIRS.map(([a, b]) => joinsRiver(map.get(key(t.q + a, t.r + b)))) : null;
  const built = buildTile(MAIN, { type: t.type, opt: t.opt || '#' + t.v, seed: t.seed, src: t }, cx, cz); // src: die Kachel der Insel, für Übergänge und große Gebiete
  riverArms = null;
  built.smoke = smoke.slice(s0);
  built.g0 = g0;
  built.g1 = glow.n;
  t.built = built;
  for (const mv of built.movers) mv.owner = built;
  movers.push(...built.movers);
  if (animate && !RM) anims.push(Object.assign(built, { t0: performance.now() / 1000 + (wait || 0), h: lift || 1.7 }));
}
let holes = 0;
function rebuildAll() {
  anims = anims.filter(a => !a.tear); // eine fortfliegende Kachel verschwindet mit dem Neubau
  resetWorld();
  holes = 0;
  for (const t of tiles) construct(t, false);
}
const poolsTight = () => holes > 0 && MAIN.pools.some(p => p.im.count > p.cap * 0.88);
function addTile(q, r, item, animate) {
  const t = {
    q,
    r,
    type: item.type,
    opt: item.opt,
    seed: item.seed,
    v: item.v !== undefined && !item.opt ? item.v | 0 : variantFor(q, r, item.type, item.opt, item.seed)
  };
  tiles.push(t);
  map.set(key(q, r), t);
  t.big = item.big !== undefined ? !!item.big : !t.opt && !!BIG_AT[t.type] && groupSize(q, r) >= BIG_AT[t.type];
  construct(t, animate);
  return t;
}
const neighbours = (q, r) => DIRS.map(([a, b]) => map.get(key(q + a, r + b))).filter(Boolean);
function fill() {
  if (mode === 'zen') {
    queue.length = Math.min(queue.length, 1);
    if (!queue.length) queue.push(newItem(zenType));
    return;
  }
  while (queue.length < Math.min(3, remaining)) queue.push(newItem());
}

/* Insel-Maße für Kamera, Schatten und Wolken */
const isle = { c: new THREE.Vector3(), ext: 3, need: 16 };
function measure() {
  const pts = cfg().radius ? shapeCells(cfg().radius).map(c => pos(c[0], c[1])) : [...tiles, ...frontier.values()].map(t => pos(t.q, t.r));
  let x = 0,
    z = 0;
  for (const p of pts) {
    x += p[0];
    z += p[1];
  }
  x /= pts.length;
  z /= pts.length;
  let ext = 2;
  for (const p of pts) ext = Math.max(ext, Math.hypot(p[0] - x, p[1] - z) + 1);
  isle.c.set(x, -0.3, z);
  isle.ext = ext;
  const vf = (camera.fov * Math.PI) / 360;
  isle.need = (ext / (Math.tan(vf) * Math.min(isle.room || 1, camera.aspect))) * 0.92; // room: Anteil der Bildhöhe, der der Insel gehört
  const s = ext + 1.5;
  Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s });
  sun.shadow.camera.updateProjectionMatrix();
}
/* ---------- Jahreszeiten und Nacht im Spielverlauf: Wechsel, Übergang und Stimmung ---------- */
/* Jahreszeiten: alle SLEN Kacheln die nächste; jede verdoppelt eine Landschaft, der Winter friert das Wasser ein */
const SLEN = 7;
const SEASONS = [
  { key: 'spring', name: 'Frühling', type: 'wiese', glyph: '✿', note: 'Wiesen zählen doppelt', sea: [0, 0, 1, 0], look: { petals: 1 } },
  { key: 'summer', name: 'Sommer', type: 'feld', glyph: '☀\uFE0E', note: 'Felder zählen doppelt', sea: [0, 0, 0, 1], look: {} },
  { key: 'autumn', name: 'Herbst', type: 'wald', glyph: '❦', note: 'Wälder zählen doppelt', sea: [0, 1, 0, 0], look: { leaves: 1 } },
  {
    key: 'winter',
    name: 'Winter',
    type: 'berg',
    glyph: '❄\uFE0E',
    note: 'Berge zählen doppelt, gefrorenes Wasser bringt jeder Kachel +5',
    sea: [1, 0, 0, 0],
    look: { water: [0.72, 0.86, 0.92], rough: 0.45, snow: 1 }
  }
];
const seasonAt = n =>
  mode === 'seasons'
    ? SEASONS[Math.floor(Math.max(0, n) / SLEN) % 4]
    : (rule => (rule && rule.season ? SEASONS.find(S => S.key === rule.season) : null))(gameRule());
/* Das Aussehen der Jahreszeit: Schnee, Laub und Blüten malt das Material (siehe addSeason), der Wechsel läuft als Welle über die Insel; Wasser und Flocken blenden weich über */
const LOOK0 = { water: [0.247, 0.627, 0.808], rough: 0.24, snow: 0, leaves: 0, petals: 0 };
/* Wasser: etwas rauer und mit flacheren Wellen, sonst zerfällt der Glanz von Mond und Sonne aus der Nähe in ein Raster heller Punkte */
waterMat.roughness = LOOK0.rough;
waterMat.normalScale.set(0.3, 0.3);
waterTex.repeat.set(1.15, 1.15);
const lookNow = JSON.parse(JSON.stringify(LOOK0));
let lookTo = LOOK0,
  lookBusy = false,
  shownSeason = null,
  toastAt = -1,
  seaRun = false;
function setSeason(S, instant) {
  lookTo = Object.assign({}, LOOK0, S ? S.look : null);
  lookBusy = true;
  SEA.old.value.copy(SEA.now.value);
  SEA.now.value.fromArray(S ? S.sea : [0, 0, 0, 0]);
  SEA.on.value = 1;
  if (instant || RM) {
    SEA.front.value.z = 1e4;
    seaRun = false;
    SEA.on.value = SEA.now.value.lengthSq() > 0 ? 1 : 0;
  } else {
    SEA.front.value.set(isle.c.x, isle.c.z, 0);
    seaRun = true;
  }
  if (typeof renderer !== 'undefined') renderer.shadowMap.needsUpdate = true;
}
function stepLook(dt) {
  if (seaRun) {
    const F = SEA.front.value;
    F.z += dt * Math.max(2.6, isle.ext * 0.75);
    if (F.z > isle.ext + 5) {
      F.z = 1e4;
      seaRun = false;
      SEA.on.value = SEA.now.value.lengthSq() > 0 ? 1 : 0;
    }
  } // die Welle des Wechsels
  if (!lookBusy) return;
  const k = Math.min(1, dt * 1.1);
  let far = 0;
  for (const key in LOOK0) {
    const a = lookNow[key],
      b = lookTo[key];
    if (Array.isArray(a))
      for (let i = 0; i < 3; i++) {
        a[i] += (b[i] - a[i]) * k;
        far = Math.max(far, Math.abs(b[i] - a[i]));
      }
    else {
      lookNow[key] = a + (b - a) * k;
      far = Math.max(far, Math.abs(b - lookNow[key]));
    }
  }
  waterMat.color.setRGB(...lookNow.water);
  waterMat.roughness = lookNow.rough;
  if (far < 0.004) lookBusy = false;
}
/* ---------- Punkte eines Zuges ---------- */
// eine Etappe der Reise spielt ganz in einer Jahreszeit
function gain(q, r, type) {
  let g = baseGain(q, r, type);
  const S = seasonAt(placed);
  if (S) {
    if (type === S.type) g *= 2;
    if (S.key === 'winter' && type !== 'wasser') g += 5 * neighbours(q, r).filter(n => n.type === 'wasser').length;
  }
  return g;
}
function baseGain(q, r, type) {
  const ns = neighbours(q, r),
    cnt = k => ns.filter(n => n.type === k).length;
  if (type === 'wueste') return Math.max(0, 10 * (cnt('wasser') + cnt('dorf')) + 5 * cnt('wueste') - 5 * (cnt('wald') + cnt('feld')));
  if (type === 'fluss') return 10 * (cnt('fluss') + cnt('wasser')) + 5 * cnt('feld'); // ein Fluss sucht Anschluss und bewässert Felder
  if (type === 'feld') return Math.max(0, 10 * cnt('feld') + 5 * cnt('dorf') - 5 * cnt('wueste')); // neben der Wüste verdorrt es
  if (type === 'dorf') return 5 * new Set(ns.map(n => n.type)).size;
  if (type === 'berg') return 15 * cnt('berg');
  if (type === 'wiese') return 5 * ns.length;
  return Math.max(0, 10 * cnt(type) - (type === 'wald' ? 5 * cnt('wueste') : 0));
}
function groupSize(q, r, seenAll) {
  const start = map.get(key(q, r));
  if (!start) return 0;
  const seen = new Set([key(q, r)]),
    stack = [start];
  while (stack.length) {
    const c = stack.pop();
    for (const n of neighbours(c.q, c.r))
      if (n.type === start.type && !seen.has(key(n.q, n.r))) {
        seen.add(key(n.q, n.r));
        stack.push(n);
      }
  }
  if (seenAll) for (const k of seen) seenAll.add(k);
  return seen.size;
}
/* ---------- Freie Felder am Inselrand: Markierungen, Punktzahlen und Tastaturauswahl ---------- */
/* Markierungen der freien Felder und ihre Punktzahlen */
const markGeo = new THREE.CylinderGeometry(R * 0.9, R * 0.9, 0.03, 6);
const mm = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
const MARK = { n: mm('#ffffff', 0.5), b: mm('#FFD978', 0.62), s: mm('#14323B', 0.6), o: mm('#ffffff', 0.13) };
const marks = [],
  labels = [];
const markEdges = new THREE.EdgesGeometry(markGeo, 40),
  markLine = new THREE.LineBasicMaterial({ color: '#14323B', transparent: true, opacity: 0.55, depthWrite: false });
/* Die Umrisse aller Felder liegen in einer einzigen Form: ein Zeichenaufruf statt einem je Feld */
const edgeSrc = markEdges.attributes.position.array,
  outlines = new THREE.LineSegments(new THREE.BufferGeometry(), markLine);
outlines.renderOrder = 2;
outlines.frustumCulled = false;
scene.add(outlines);
function drawOutlines() {
  const shown = marks.filter(m => m.visible),
    need = shown.length * edgeSrc.length;
  let attr = outlines.geometry.attributes.position;
  if (!attr || attr.array.length < need) {
    outlines.geometry.dispose();
    outlines.geometry = new THREE.BufferGeometry();
    attr = new THREE.BufferAttribute(new Float32Array(Math.max(need, edgeSrc.length * 32)), 3);
    outlines.geometry.setAttribute('position', attr);
  }
  const arr = attr.array;
  shown.forEach((m, n) => {
    const o = n * edgeSrc.length;
    for (let k = 0; k < edgeSrc.length; k += 3) {
      arr[o + k] = edgeSrc[k] + m.position.x;
      arr[o + k + 1] = edgeSrc[k + 1] + m.position.y;
      arr[o + k + 2] = edgeSrc[k + 2] + m.position.z;
    }
  });
  attr.needsUpdate = true;
  outlines.geometry.setDrawRange(0, need / 3);
  outlines.visible = shown.length > 0;
}
function refreshFrontier() {
  frontier = new Map();
  const rad = cfg().radius,
    full = mode === 'zen' && tiles.length >= ZEN_MAX;
  if (!over && !full && queue.length)
    for (const t of tiles)
      for (const [a, b] of DIRS) {
        const q = t.q + a,
          r = t.r + b,
          k = key(q, r);
        if (!map.has(k) && !frontier.has(k) && (!rad || hexDist(q, r) <= rad)) frontier.set(k, { q, r, g: gain(q, r, queue[0].type) });
      }
  if (tut && frontier.size) {
    const fit = [...frontier].filter(([, c]) => tutAllow(c.q, c.r));
    if (fit.length) frontier = new Map(fit);
  }
  if (frontier.size) {
    const gid = new Map(),
      gsize = [];
    for (const t of tiles) {
      const k0 = key(t.q, t.r);
      if (gid.has(k0)) continue;
      const id = gsize.length,
        stack = [t];
      gid.set(k0, id);
      let n = 0;
      while (stack.length) {
        const c = stack.pop();
        n++;
        for (const nb of neighbours(c.q, c.r)) {
          const kk = key(nb.q, nb.r);
          if (nb.type === t.type && !gid.has(kk)) {
            gid.set(kk, id);
            stack.push(nb);
          }
        }
      }
      gsize.push(n);
    }
    const ty = queue[0].type;
    for (const c of frontier.values()) {
      const ns = neighbours(c.q, c.r),
        ids = new Set(ns.filter(n => n.type === ty).map(n => gid.get(key(n.q, n.r))));
      let size = 1;
      for (const id of ids) size += gsize[id];
      const distinct = new Set(ns.map(n => n.type)).size;
      c.turn = demo ? 0 : turnsAt(c.q, c.r, queue[0]);
      c.bonus = ns.length === 6 || quests.some(qu => questHit(qu, ty, c.g, ns.length, distinct, size, ids.size, c.turn > 0));
    }
  }
  if ([...frontier.values()].some(c => c.turn === 2))
    tipOnce(
      'turnHint',
      'Ein dunkles Feld mit ✦ heißt: Hier entstünde mit dieser Kachel eine seltene Entdeckung, die du noch nicht kennst.'
    );
  let bestG = 0;
  for (const c of frontier.values()) bestG = Math.max(bestG, c.g);
  const cells = [...frontier.values()],
    box = $('labels'),
    ghosts = [];
  if (rad && !over)
    for (const [q, r] of shapeCells(rad)) {
      const k = key(q, r);
      if (!map.has(k) && !frontier.has(k)) ghosts.push([q, r]);
    }
  while (marks.length < cells.length + ghosts.length) {
    const m = new THREE.Mesh(markGeo, MARK.n);
    m.renderOrder = 2;
    scene.add(m);
    marks.push(m);
  }
  while (labels.length < cells.length) {
    const el = document.createElement('div');
    el.className = 'gain';
    box.appendChild(el);
    labels.push({ el, x: 0, z: 0 });
  }
  marks.forEach((m, i) => {
    const c = cells[i],
      gh = c ? null : ghosts[i - cells.length];
    m.visible = !!(c || gh) && !demo && !photo && !calm;
    if (labels[i]) labels[i].el.hidden = !c || mode === 'zen' || (c.g <= 0 && !c.bonus && c.turn < 2);
    if (gh) {
      const [gx, gz] = pos(gh[0], gh[1]);
      m.position.set(gx, -0.02, gz);
      m.material = MARK.o;
      return;
    }
    if (!c) return;
    const [x, z] = pos(c.q, c.r);
    m.position.set(x, -0.02, z);
    c.best = settings.numbers && mode !== 'zen' && c.g > 0 && c.g === bestG;
    c.mark = m;
    m.material = c.best ? MARK.b : MARK.n;
    labels[i].op = undefined; // ein neues Feld: Verdeckung sofort neu prüfen
    labels[i].x = x;
    labels[i].z = z;
    labels[i].el.textContent = (c.g > 0 || c.turn < 2 ? '+' + c.g : '') + (c.bonus ? ' ★' : '') + (c.turn === 2 ? ' ✦' : '');
    labels[i].el.classList.toggle('fresh', c.turn === 2);
    labels[i].el.classList.toggle('best', c.best);
    labels[i].el.classList.toggle('bonus', !!c.bonus);
  });
  for (let i = cells.length; i < labels.length; i++) labels[i].el.hidden = true;
  drawOutlines();
  lastSel = null;
  measure();
}
const kbCells = () => [...frontier.values()].sort((a, b) => a.r - b.r || a.q - b.q);
function selected() {
  return kb >= 0 ? kbCells()[kb] || null : hover;
}
/* ---------- Rückmeldungen im Bild: Punktzahlen, Jubel und Hinweise an der Insel ---------- */
const pv3 = new THREE.Vector3();
function toScreen(x, y, z) {
  pv3.set(x, y, z).project(camera);
  return [(pv3.x * 0.5 + 0.5) * (viewW || canvas.clientWidth), (-pv3.y * 0.5 + 0.5) * (viewH || canvas.clientHeight), pv3.z];
}
/* Zwischenerfolg: ein Siegel mit Sechseck-Konfetti, der neue Auftragszettel rutscht nach, der Sonnenbogen pulst */
const fresh = new Set();
function celebrate(title, reward, delay, kicker, glyph) {
  if (demo) return;
  setTimeout(() => {
    if (over) return; // am Ende erzählt die Abschlusskarte, was erreicht wurde
    const el = document.createElement('div'),
      burst = document.createElement('div'),
      seal = document.createElement('div'),
      txt = document.createElement('div');
    el.className = 'cheer';
    burst.className = 'burst';
    seal.className = 'seal';
    txt.className = 'cheerText';
    seal.textContent = glyph || '★';
    const tones = ['#F6CF57', '#7DBE5A', '#4FB0DC', '#E9806A', '#FBF8EE'];
    for (let k = 0; k < 14; k++) {
      const p = document.createElement('i');
      p.style.setProperty('--a', k * 25.7 + Math.random() * 14 + 'deg');
      p.style.setProperty('--d', 70 + Math.random() * 60 + 'px');
      p.style.setProperty('--t', Math.random() * 0.12 + 's');
      p.style.background = tones[k % tones.length];
      burst.append(p);
    }
    const a = document.createElement('small'),
      b = document.createElement('b'),
      c = document.createElement('span');
    a.textContent = kicker || 'Auftrag erfüllt';
    b.textContent = title;
    c.textContent = reward;
    txt.append(a, b, c);
    el.append(burst, seal, txt);
    $('cheers').append(el);
    const dial = document.querySelector('.bogen');
    if (dial) {
      dial.classList.remove('pulse');
      void dial.offsetWidth;
      dial.classList.add('pulse');
    }
    setTimeout(() => el.remove(), 2700);
  }, delay);
}
/* Die Punkte-Marken liegen als Schrift über dem Bild: zieht eine Wolke davor, blenden sie aus */
function behindCloud(x, y, z) {
  const cp = camera.position;
  for (const c of clouds) {
    if (!c.g.visible || c.g.scale.x < 0.5) continue; // auf dieser Insel nicht am Himmel
    const g = c.g,
      th = g.rotation.y,
      ca = Math.cos(th),
      sa = Math.sin(th),
      hx = g.count * 0.15 + 0.55;
    const ax = cp.x - g.position.x,
      ay = cp.y - g.position.y - 0.08,
      az = cp.z - g.position.z,
      bx = x - g.position.x,
      by = y - g.position.y - 0.08,
      bz = z - g.position.z;
    const Ax = (ax * ca - az * sa) / hx,
      Ay = ay / 0.55,
      Az = (ax * sa + az * ca) / 0.8,
      Bx = (bx * ca - bz * sa) / hx,
      By = by / 0.55,
      Bz = (bx * sa + bz * ca) / 0.8;
    const dx = Bx - Ax,
      dy = By - Ay,
      dz = Bz - Az,
      t = Math.max(0, Math.min(1, -(Ax * dx + Ay * dy + Az * dz) / (dx * dx + dy * dy + dz * dz)));
    const px = Ax + dx * t,
      py = Ay + dy * t,
      pz = Az + dz * t;
    if (px * px + py * py + pz * pz < 1) return true;
  }
  return false;
}
/* Verdeckt die Landschaft den Punkt? Der Sehstrahl wird vom Punkt zur Kamera abgeschritten und mit einer groben Höhe je Landschaft verglichen. */
const LAND_TOP = { berg: 1.15, wald: 0.56, dorf: 0.42 };
function behindLand(x, y, z) {
  const cp = camera.position;
  let dx = cp.x - x,
    dy = cp.y - y,
    dz = cp.z - z;
  const len = Math.hypot(dx, dy, dz);
  if (len < 0.01 || dy <= 0) return false;
  dx /= len;
  dy /= len;
  dz /= len;
  for (let d = 0.45; d < len; d += 0.16) {
    const h = y + dy * d;
    if (h > 1.2) break;
    const px = x + dx * d,
      pz = z + dz * d,
      fr = pz / (1.5 * R),
      fq = px / (1.732 * R) - fr / 2;
    let q = Math.round(fq),
      r = Math.round(fr);
    const s = Math.round(-fq - fr),
      dq = Math.abs(q - fq),
      dr = Math.abs(r - fr),
      ds = Math.abs(s + fq + fr);
    if (dq > dr && dq > ds) q = -r - s;
    else if (dr > ds) r = -q - s;
    const t = map.get(key(q, r));
    if (!t) continue;
    const [cx, cz] = pos(q, r),
      off = Math.hypot(px - cx, pz - cz),
      top = LAND_TOP[t.type];
    if (h < (top ? (t.type === 'berg' ? 0.2 + (top - 0.2) * Math.max(0, 1 - off / 0.8) : off < 0.82 ? top : 0.1) : 0.1)) return true;
  }
  return false;
}
/* Eine Verwandlung leuchtet auf: ein Ring, der sich über die Kachel legt, und ein paar aufsteigende Funken */
function turnFx(x, z, delay, grade) {
  if (RM || demo) return;
  setTimeout(() => {
    const [sx, sy] = toScreen(x, 0.3, z),
      el = document.createElement('div');
    el.className = 'turnFx' + (grade === 2 ? ' special' : grade === 1 ? ' rare' : '');
    el.style.left = sx + 'px';
    el.style.top = sy + 'px';
    el.style.setProperty('--z', Math.max(0.6, Math.min(2, 26 / camera.position.distanceTo(controls.target))));
    el.innerHTML = '<i></i><b></b><b></b><b></b><b></b><b></b>';
    $('labels').appendChild(el);
    setTimeout(() => el.remove(), 1300);
  }, delay);
}
function popup(x, y, z, text, big, delay, cls) {
  if (demo) return; // die Vorschau-Insel des Startbilds meldet nichts
  setTimeout(() => {
    const [sx, sy] = toScreen(x, y, z),
      el = document.createElement('div');
    el.className = 'pop' + (big ? ' big' : '') + (cls ? ' ' + cls : '');
    el.textContent = text;
    el.style.left = sx + 'px';
    el.style.top = sy + 'px';
    $('labels').appendChild(el);
    setTimeout(() => el.remove(), 1700);
  }, delay);
}
/* ---------- Spielablauf: neue Insel, legen, tauschen, zurücknehmen, Ende ---------- */
function resetWorld() {
  clearWorld(MAIN);
  for (const s of smoke) scene.remove(s.m);
  smoke.length = 0;
  flies.base.length = 0;
  flies.p.geometry.setDrawRange(0, 0);
  LIGHTS.forEach(l => {
    l.userData.free = true;
  });
  animated.blades.length = 0;
  animated.boats.length = 0;
  animated.homes.length = 0;
  movers = [];
  anims = [];
  setGlow(0);
}
function newGame(m, fixedBase) {
  emit('newGame');
  if (tut) {
    tut = 0;
    showCoach();
  }
  resetWorld();
  bag = [];
  lastTypes = [];
  gameFinds = [];
  if (m !== 'camp') camp = null;
  campHit = false;
  gifted = {};
  runTime = 0;
  desertGame = m !== 'daily' && desertOpen();
  riverGame = m !== 'daily' && riverOpen();
  tiles = [];
  map = new Map();
  queue = [];
  quests = [];
  questsDone = 0;
  questLv = {};
  for (const e of [...($('labels').getElementsByClassName('pop') || [])]) e.remove();
  mode = MODES[m] ? m : 'free';
  zenDay = 0;
  zenType = 'wald';
  const base = fixedBase !== undefined ? fixedBase : mode === 'daily' ? todayNumber() : Math.floor(Math.random() * 2 ** 31);
  runBase = base;
  tileSt.s = Math.imul(base, 2654435761) | 0;
  questSt.s = Math.imul(base ^ 0x9e3779b9, 40503) | 0;
  remaining = cfg().deck;
  score = 0;
  pts = { tile: 0, find: 0, quest: 0, gap: 0, meet: 0, storm: 0, best: 0 };
  placed = 0;
  over = false;
  hover = null;
  kb = -1;
  autoDist = true;
  uDay = 0.06;
  dayMax = 0.06;
  lastMove = null;
  dialP = 0;
  controls.autoRotate = demo ? !RM : settings.spin && !RM;
  const starters = ['feld', 'wald', 'wiese', 'wasser'],
    a = Math.floor(next(tileSt) * 4),
    b = (a + 1 + Math.floor(next(tileSt) * 3)) % 4;
  addTile(0, 0, { type: 'dorf', opt: 'home', seed: Math.floor(next(tileSt) * 2 ** 31) });
  addTile(1, -1, newItem(starters[a]));
  addTile(0, 1, newItem(starters[b]));
  if (mode === 'camp' && camp) {
    addTile(-1, 0, newItem(camp.type));
    addTile(-1, 1, newItem(camp.type));
  }
  if ((gameRule() || {}).night) dayMax = uDay = ZEN_U[3];
  for (let k = 0; k < cfg().quests; k++) quests.push(genQuest());
  fill();
  refreshFrontier();
  hud();
  showPreview(queue[0]);
  // der lange Hinweis in der Ablage erscheint je Spielart nur beim ersten Mal; Etappen erklären sich über Tipp und Zielanzeige
  if (!stats.hinted || typeof stats.hinted !== 'object') stats.hinted = {};
  $('hint').textContent = cfg().hint || HINT;
  $('hint').hidden = demo || mode === 'camp' || !!stats.hinted[mode];
  if (!demo && mode !== 'camp') stats.hinted[mode] = 1;
}
function place(q, r) {
  const before = { placed, score, questsDone };
  placeTile(q, r);
  if (placed > before.placed) emit('placed', { q, r, before });
}
/* Werkstätten schenken einmal je Insel eine Kachel */
function gift(R, x, z, delay) {
  if (!R || !R.gift || gifted[R.id] || mode === 'zen' || demo) return;
  gifted[R.id] = 1;
  if (cfg().bonus) remaining += 1;
  else {
    // wo die Insel eine feste Form hat, gibt es statt der Kachel Punkte
    score += 20;
    pts.find += 20;
  }
  popup(x, 0.45, z, cfg().bonus ? '+1 Kachel' : 'Geschenk +20', false, delay + 500, 'turn');
  tipOnce('gift', 'Manche Entdeckungen schenken einmal je Insel eine Kachel.');
}
function placeTile(q, r) {
  const cell = frontier.get(key(q, r));
  if (!cell || over) return;
  if (poolsTight()) rebuildAll(); // viele Verwandlungen lassen Lücken in den Instanzlisten: dann einmal neu packen
  const item = queue.shift(),
    T = TYPES[item.type],
    g = cell.g;
  settle();
  lastMove = {
    q,
    r,
    item,
    score,
    gifted: { ...gifted },
    pts: { ...pts },
    remaining,
    placed,
    quests: JSON.parse(JSON.stringify(quests)),
    questsDone,
    questLv: { ...questLv },
    qs: questSt.s,
    counts: MAIN.pools.map(p => p.im.count),
    groups: MAIN.groups.length,
    smoke: smoke.length,
    flies: flies.base.length,
    lights: LIGHTS.map(l => l.userData.free),
    blades: animated.blades.length,
    boats: animated.boats.length,
    glow: glow.n
  };
  const laid = addTile(q, r, item, true);
  lastMove.transforms = [];
  lastMove.grown = [];
  const [px0, pz0] = pos(q, r);
  if (laid.big) {
    // das Gebiet ist groß geworden: seine älteren Kacheln ziehen nach
    const seenBig = new Set();
    groupSize(q, r, seenBig);
    let k = 0;
    for (const id of seenBig) {
      const m = map.get(id);
      if (m === laid || m.big || m.opt) continue;
      m.big = true;
      lastMove.grown.push(m);
      transformTile(m, m.v, 0.5 + k++ * 0.06);
    }
    if (lastMove.grown.length) popup(px0, 1.6, pz0, '❖ ' + BIG_NAME[laid.type], false, 1100, 'turn');
    if (lastMove.grown.length && laid.type === 'dorf') feast(q, r, 1.3); // das Dorf ist groß geworden: Dorffest
  }
  gift(RBY[laid.type + laid.v], px0, pz0, 1300);
  if (!laid.opt && RBY[laid.type + laid.v]) {
    // die neue Kachel kommt schon verwandelt an: auch das leuchtet auf und nennt seinen Namen
    const [lx, lz] = pos(q, r),
      L = RBY[laid.type + laid.v];
    turnFx(lx, lz, 520, L.special ? 2 : L.rare ? 1 : 0);
    sfxTurn(0.5, L.special ? 2 : L.rare ? 1 : 0, 0);
    popup(lx, 1.35, lz, (isFound(L) ? '✦ ' : '✦ Neu · ') + L.name, false, 900, 'turn');
    discover(L.id, 1500);
  }
  let turned = 0;
  /* Erst die Nachbarn der neuen Kachel; verwandelt sich einer, kommen dessen Nachbarn dazu: so laufen Ketten in einem Zug durch */
  const todo = neighbours(q, r),
    seenT = new Set(todo); // die neue Kachel selbst darf nachziehen, wenn ein Nachbar durch sie etwas geworden ist
  for (let ti = 0; ti < todo.length && ti < 18; ti++) {
    const n = todo[ti];
    if (!n || n.opt || (RBY[n.type + n.v] && RBY[n.type + n.v].special)) continue; // Besonderes bleibt, was es ist, auch wenn Jahreszeit oder Nacht vorüber sind
    const nv = variantFor(n.q, n.r, n.type, n.opt, n.seed);
    if (nv === n.v) {
      // ein Fluss nebenan wächst an das neue Wasser heran, ohne sich zu verwandeln
      if (ti < 6 && n.type === 'fluss' && joinsRiver(laid)) transformTile(n, n.v, 0.3);
      continue;
    }
    lastMove.transforms.push([n, n.v]);
    transformTile(n, nv, 0.45 + turned * 0.16);
    const [nx, nz] = pos(n.q, n.r),
      R = RBY[n.type + nv];
    const bonus = R && R.special ? 25 : R && R.rare ? 15 : 5;
    if (mode !== 'zen') {
      score += bonus;
      pts.find += bonus;
    }
    turnFx(nx, nz, 450 + turned * 160, R && R.special ? 2 : R && R.rare ? 1 : 0);
    sfxTurn(0.45 + turned * 0.16, R && R.special ? 2 : R && R.rare ? 1 : 0, turned);
    gift(R, nx, nz, 1000 + turned * 160);
    if (R) {
      popup(
        nx,
        1.2 + turned * 0.4,
        nz,
        (isFound(R) ? '✦ ' : '✦ Neu · ') + (mode === 'zen' ? R.name : R.name + ' +' + bonus),
        true,
        600 + turned * 160,
        'turn'
      );
      discover(R.id, 1700 + turned * 900);
    }
    turned++;
    for (const m of neighbours(n.q, n.r))
      if (!seenT.has(m)) {
        seenT.add(m);
        todo.push(m);
      }
  }
  if (turned >= 3) popup(px0, 2.1, pz0, 'Kette ×' + turned, true, 1300, 'turn');
  const ns = neighbours(q, r),
    nb = ns.length,
    distinct = new Set(ns.map(n => n.type)).size,
    size = groupSize(q, r),
    changed = turned > 0 || (!laid.opt && !!RBY[laid.type + laid.v]);
  // wie viele getrennte Gebiete der eigenen Art die neue Kachel verbindet: Nachbarn gleicher Art, die sich ohne sie nicht erreichen
  let joined = 0;
  const seenJoin = new Set([key(q, r)]);
  for (const n of ns) {
    if (n.type !== item.type || seenJoin.has(key(n.q, n.r))) continue;
    joined++;
    const stack = [n];
    seenJoin.add(key(n.q, n.r));
    while (stack.length) {
      const c = stack.pop();
      for (const m of neighbours(c.q, c.r)) {
        const k = key(m.q, m.r);
        if (m.type === item.type && !seenJoin.has(k)) {
          seenJoin.add(k);
          stack.push(m);
        }
      }
    }
  }
  const zen = mode === 'zen',
    C = cfg();
  if (!zen) {
    score += g;
    pts.tile += g;
    remaining--;
  }
  placed++;
  const [x, z] = pos(q, r);
  let extra = '',
    py = 1.0,
    bonusHit = false;
  if (g > 0 && !zen) popup(x, 0.5, z, '+' + g, false, 420);
  if (nb === 6 && !zen) {
    bonusHit = true;
    if (C.bonus) {
      remaining += 1;
      score += 10;
      pts.gap += 10;
      popup(x, py, z, 'Lücke gefüllt · +1 Kachel', true, 700);
      extra += ' Lücke gefüllt, 1 Bonuskachel.';
    } else {
      score += 30;
      pts.gap += 30;
      popup(x, py, z, 'Lücke gefüllt · +30', true, 700);
      extra += ' Lücke gefüllt, 30 Punkte.';
    }
    py += 0.45;
  }
  quests.forEach((qu, i) => {
    const hit = questHit(qu, item.type, g, nb, distinct, size, joined, changed);
    if (qu.kind === 'area' && item.type === qu.type) qu.p = Math.max(qu.p, size);
    if (qu.kind === 'count' && item.type === qu.type) qu.p++;
    if (!hit) return;
    questsDone++;
    questDone(qu);
    if (!demo && !tutGame) {
      stats.qk = stats.qk || {};
      stats.qk[qu.kind] = (stats.qk[qu.kind] || 0) + 1; // gespeichert wird mit dem Ende der Insel
    }
    bonusHit = true;
    fresh.add(i);
    if (C.bonus) {
      remaining += 1;
      score += 30;
      pts.quest += 30;
      popup(x, py, z, '★ +1 Kachel', true, 700 + i * 250);
      celebrate(qu.text, '+1 Kachel · +30 Punkte', 500 + i * 900);
      extra += ` Auftrag erfüllt: ${qu.text}, 1 Bonuskachel.`;
    } else {
      score += 60;
      pts.quest += 60;
      popup(x, py, z, '★ +60', true, 700 + i * 250);
      celebrate(qu.text, '+60 Punkte', 500 + i * 900);
      extra += ` Auftrag erfüllt: ${qu.text}, 60 Punkte.`;
    }
    py += 0.45;
    quests[i] = null;
    quests[i] = genQuest(questKey(qu));
  });
  sfxPlace(item.type, zen ? 0 : g, bonusHit);
  fill();
  hover = null;
  kb = -1;
  $('hint').hidden = true;
  if (remaining <= 0) finish();
  refreshFrontier();
  hud();
  showPreview(over ? null : queue[0]);
  if (!over && !demo)
    $('say').textContent = zen ? `${T.name} gelegt.` : `${T.name} gelegt, ${g} Punkte.${extra} Noch ${remaining} Kacheln.`;
}
function settle() {
  for (const a of anims) {
    a.g.position.y = 0;
    a.wg.position.y = 0;
    for (const rg of a.ranges) {
      rg.p.im.instanceMatrix.array.set(rg.base, rg.s * 16);
      rg.p.touch(rg.s, rg.s + rg.base.length / 16);
    }
  }
  anims = [];
}
function undo() {
  const m = lastMove;
  if (!m) return;
  settle();
  clearFeasts();
  for (const g of m.grown || []) g.big = false;
  if (m.gifted) gifted = m.gifted;
  if ((m.transforms && m.transforms.length) || (m.grown && m.grown.length)) {
    // Nachbarn hatten sich verwandelt: zurückstellen und die Insel neu aufbauen
    for (const [n, ov] of m.transforms) n.v = ov;
    tiles.pop();
    map.delete(key(m.q, m.r));
    rebuildAll();
  } else {
    MAIN.pools.forEach((p, i) => {
      p.im.count = m.counts[i];
    });
    for (const g of MAIN.groups.splice(m.groups)) {
      MAIN.root.remove(g);
      g.traverse(o => {
        if (o.geometry) o.geometry.dispose();
      });
    }
    for (const s of smoke.splice(m.smoke)) scene.remove(s.m);
    flies.base.length = m.flies;
    flies.p.geometry.setDrawRange(0, m.flies);
    LIGHTS.forEach((l, i) => {
      l.userData.free = m.lights[i];
    });
    animated.blades.length = m.blades;
    movers = movers.filter(mv => mv.ranges.every(rg => rg.s + rg.n <= rg.p.im.count)); // was zur zurückgenommenen Kachel gehörte
    animated.boats.length = m.boats;
    setGlow(m.glow);
    tiles.pop();
    map.delete(key(m.q, m.r));
  }
  score = m.score;
  if (m.pts) pts = m.pts;
  remaining = m.remaining;
  placed = m.placed;
  over = false;
  controls.autoRotate = settings.spin && !RM;
  dialP = 0;
  quests = m.quests;
  questsDone = m.questsDone;
  questLv = m.questLv || {};
  questSt.s = m.qs;
  queue.unshift(m.item);
  if (mode === 'zen') {
    queue.length = 1;
    zenType = m.item.type;
  }
  lastMove = null;
  hover = null;
  kb = -1;
  refreshFrontier();
  hud();
  showPreview(queue[0]);
  sfxUi('undo');
  $('say').textContent = 'Letzte Kachel zurückgenommen.';
}
function swap() {
  if (over || queue.length < 2) return;
  [queue[0], queue[1]] = [queue[1], queue[0]];
  hover = null;
  kb = -1;
  refreshFrontier();
  hud();
  showPreview(queue[0]);
  sfxUi('swap');
  $('say').textContent = `${TYPES[queue[0].type].name} gewählt.`;
}
function finish() {
  over = true;
  const old = stats.bestBy[mode] || 0,
    record = score > old,
    tripFrom = stats.journey || 0;
  stats.journey = tripFrom + score;
  stats.bestBy[mode] = Math.max(old, score);
  if (mode === 'camp' && camp) {
    // Bestwert je Etappe: daran misst sich, wer das Ziel schon erreicht hat
    if (!stats.campBest) stats.campBest = {};
    const row = (stats.campBest[camp.type] = stats.campBest[camp.type] || [0, 0, 0]);
    row[camp.i] = Math.max(row[camp.i] || 0, score);
  }
  stats.best = Math.max(stats.best, score);
  stats.games++;
  stats.quests += questsDone;
  if (mode === 'daily') {
    const t = today();
    if (stats.dailyDate !== t) {
      stats.dailyDate = t;
      stats.dailyBest = 0;
    }
    stats.dailyBest = Math.max(stats.dailyBest, score);
    if (stats.lastDaily !== t) {
      stats.streak = stats.lastDaily === dayBefore(t) ? stats.streak + 1 : 1;
      stats.lastDaily = t;
    }
  }
  // laufende Einblendungen weichen, damit die Insel einen Moment für sich hat
  for (const c of document.querySelectorAll('#cheers .cheer')) {
    c.classList.add('out');
    setTimeout(() => c.remove(), 320);
  }
  emit('finished', { record });
  saveStats();
  renderEnd(record, true, tripFrom);
  $('say').textContent = `Insel vollendet mit ${score} Punkten.`;
  controls.autoRotate = !RM;
  sfxEnd(1.3, $('done').classList.contains('missed'));
}
let countTimer = 0;
/* ---------- Stürmische Insel: in festen Abständen reißt ein Sturm die ungeschützteste Randkachel fort ---------- */
const STORM_EVERY = 6,
  STORM_COST = 25, // Punkte, die eine fortgerissene Kachel kostet
  STORM_SAFE = 30; // Lohn, wenn der Sturm nichts zu fassen bekommt
const stormIn = () => STORM_EVERY - (placed % STORM_EVERY);
// Berge und Wälder brechen den Wind
const sheltered = t => {
  const ns = neighbours(t.q, t.r);
  return ns.some(n => n.type === 'berg') || ns.filter(n => n.type === 'wald').length >= 2;
};
// bleibt die Insel ein Stück, wenn diese Kachel fehlt?
function holdsWithout(gone) {
  const rest = tiles.filter(t => t !== gone);
  if (!rest.length) return false;
  const seen = new Set([key(rest[0].q, rest[0].r)]),
    todo = [rest[0]];
  while (todo.length) {
    const t = todo.pop();
    for (const n of neighbours(t.q, t.r)) {
      const k = key(n.q, n.r);
      if (n === gone || seen.has(k)) continue;
      seen.add(k);
      todo.push(n);
    }
  }
  return seen.size === rest.length;
}
// die Kachel mit den meisten freien Seiten; bei Gleichstand die zuletzt gelegte
function stormVictim() {
  let best = null,
    open = 2; // erst ab drei freien Seiten greift der Wind
  for (const t of tiles) {
    if (t.opt || sheltered(t)) continue;
    const free = 6 - neighbours(t.q, t.r).length;
    if ((free > open || (free === open && best)) && holdsWithout(t)) {
      best = t;
      open = free;
    }
  }
  return best;
}
/* Die bedrohte Kachel trägt ein warnendes Sechseck, das umso stärker pulsiert, je näher der Sturm ist */
const stormMark = new THREE.Mesh(
    markGeo,
    new THREE.MeshBasicMaterial({ color: '#E8703A', transparent: true, opacity: 0, depthWrite: false })
  ),
  stormRim = new THREE.LineSegments(
    markEdges,
    new THREE.LineBasicMaterial({ color: '#C7441E', transparent: true, opacity: 0, depthWrite: false })
  );
stormMark.renderOrder = stormRim.renderOrder = 3;
stormMark.scale.set(1.06, 1, 1.06);
stormRim.scale.set(1.08, 1, 1.08);
stormMark.visible = stormRim.visible = false;
scene.add(stormMark, stormRim);
let stormAt = null;
function markStorm() {
  stormAt = mode === 'storm' && !over && !demo ? stormVictim() : null;
  stormMark.visible = stormRim.visible = !!stormAt;
  if (!stormAt) return;
  const [x, z] = pos(stormAt.q, stormAt.r);
  stormMark.position.set(x, 0.03, z);
  stormRim.position.set(x, 0.045, z);
}
/* gale: wie nah und wie heftig der Sturm ist, 0 bis 1; färbt Himmel und Licht und zerrt an Halmen und Wipfeln */
function stepStorm(dt) {
  const on = mode === 'storm' && !demo,
    near = on && !over ? 1 - (stormIn() - 1) / (STORM_EVERY - 1) : 0,
    to = on ? (over ? 0.3 : 0.5 + 0.5 * near * near) : 0;
  gale += (to - gale) * Math.min(1, dt * 0.8);
  if (!on && stormRain) {
    stormRain = false;
    if (wx.kind === 'rain' && wx.forced) wx.hold = 0; // der Regen gehört zur Stürmischen Insel und bleibt dort
  }
  galeFlash = Math.max(0, galeFlash - dt * 1.6);
  windAmp.value = 1 + 2.6 * gale + 1.5 * galeFlash;
  if (stormAt) {
    const pulse = 0.5 + 0.5 * Math.sin(T * (2.2 + 4 * near));
    stormMark.material.opacity = (0.26 + 0.34 * near) * (0.6 + 0.4 * pulse);
    stormRim.material.opacity = 0.7 + 0.3 * pulse;
  }
  stormMark.visible = stormRim.visible = !!stormAt && !photo && !calm;
  // kurz vor dem Sturm setzt Regen ein, wenn das Wetter nicht abgeschaltet ist
  if (on && !over && stormIn() <= 2 && settings.weather && !RM && quality.level >= 1 && wx.kind !== 'rain') {
    startWeather('rain', true);
    stormRain = true;
  }
}
/* Eine Kachel wird fortgerissen: erst rüttelt der Wind an ihr, dann hebt sie ab und fliegt davon */
let stormRain = false;
const TEAR = 1.5;
function stepTear(a, now) {
  const k = Math.max(0, Math.min(1, (now - a.t0) / TEAR)),
    shake = k < 0.4 ? Math.sin(k * 70) * 0.035 * (k / 0.4) : 0,
    e = Math.max(0, (k - 0.4) / 0.6),
    dx = shake + e * e * 9,
    dy = Math.abs(shake) * 0.6 + e * (2 - e) * 1.9,
    dz = e * e * -3.5;
  a.g.position.set(dx, dy, dz);
  a.wg.position.set(dx, dy, dz);
  for (const rg of a.ranges) {
    const arr = rg.p.im.instanceMatrix.array;
    arr.set(rg.base, rg.s * 16);
    for (let i = 0, n = rg.base.length / 16; i < n; i++) {
      const o = (rg.s + i) * 16;
      arr[o + 12] += dx;
      arr[o + 13] += dy;
      arr[o + 14] += dz;
    }
    rg.p.touch(rg.s, rg.s + rg.base.length / 16);
  }
  if (k >= 1) {
    a.done = true;
    rebuildAll();
    measure();
    markStorm();
  }
}
function storm() {
  const t = stormVictim();
  if (settings.sound && audio()) noise(ac.currentTime + 0.05, 1.6, 0.26, sfxBus, 'bandpass', 420, 180, 0.8);
  galeFlash = 1;
  wx.hold = Math.min(wx.hold, 8); // der Regen zieht mit dem Sturm ab
  if (!t) {
    score += STORM_SAFE;
    pts.storm += STORM_SAFE;
    hud();
    celebrate('Der Sturm zieht vorbei', `Alles liegt geschützt · +${STORM_SAFE} Punkte`, 300, 'Stürmische Insel', '≋');
    $('say').textContent = `Der Sturm zieht vorbei, nichts geht verloren. ${STORM_SAFE} Punkte dazu.`;
    return;
  }
  const [x, z] = pos(t.q, t.r),
    name = (RBY[t.type + t.v] || TYPES[t.type]).name,
    fly = t.built && !RM && t.built.ranges;
  settle();
  tiles.splice(tiles.indexOf(t), 1);
  map.delete(key(t.q, t.r));
  pts.storm -= Math.min(score, STORM_COST);
  score = Math.max(0, score - STORM_COST);
  lastMove = null; // über einen Sturm hinweg lässt sich kein Zug zurücknehmen
  if (fly) anims.push(Object.assign(t.built, { tear: true, done: false, t0: performance.now() / 1000 + 0.25 }));
  else rebuildAll();
  refreshFrontier();
  measure();
  hud();
  popup(x, 0.9, z, `Sturm −${STORM_COST}`, true, fly ? 900 : 0);
  celebrate('Sturm', `${name} fortgerissen · −${STORM_COST} Punkte`, fly ? 1200 : 300, 'Stürmische Insel', '≋');
  $('say').textContent = `Ein Sturm hat ${name} fortgerissen.`;
}
/* Der Sturm kommt, wenn die gelegte Kachel gelandet ist: erst der eigene Zug mit all seinen Folgen, dann der Wind */
let stormDue = 0;
on('placed', () => {
  if (mode !== 'storm' || over || demo || placed % STORM_EVERY) return;
  if (remaining <= 0 || RM) return storm(); // mit der letzten Kachel zählt er noch vor der Wertung
  clearTimeout(stormDue);
  stormDue = setTimeout(() => {
    if (mode === 'storm' && !over && !demo) storm();
  }, 700);
});
on('newGame', () => clearTimeout(stormDue));
/* ---------- Begegnungen: einmal je Insel taucht eine kleine Figur auf einer passenden Kachel auf. Wer sie antippt, bekommt einen kleinen Bonus und einen Eintrag in der Sammlung. ---------- */
const ENCOUNTERS = {
  wald: { name: 'Pilzsammlerin', coat: '#E7D3A1', hat: '#C8452F' },
  wiese: { name: 'Schäfer', coat: '#B5532E', hat: '#EFE6CC' },
  feld: { name: 'Bäuerin', coat: '#3F6FA8', hat: '#E2B84A' },
  dorf: { name: 'Briefträger', coat: '#2F4F8F', hat: '#F2C14E' },
  berg: { name: 'Bergsteigerin', coat: '#D2452F', hat: '#F4F1E8' },
  wasser: { name: 'Angler', coat: '#D9A21B', hat: '#2E6E8E' },
  wueste: { name: 'Karawanenführerin', coat: '#3E7C8A', hat: '#B4472E' },
  fluss: { name: 'Fährmann', coat: '#D4572F', hat: '#2F4F8F' }
};
const MEET_BONUS = 20,
  MEET_SIZE = 1.3; // etwas größer als die Dorfbewohner, aber im Maß der Landschaft
let meetAt = Infinity, // ab diesem Zug darf die Figur erscheinen
  meetDone = false, // auf dieser Insel schon begegnet
  meetFig = null, // { group, ring, q, r, type, x, y, z, ph, gone }
  gameMeet = null; // für die Abschlusskarte: { name, bonus, fresh }
const meetCount = () => Object.keys(ENCOUNTERS).filter(t => stats.meet && stats.meet[t]).length;
// eine kleine Figur aus einfachen Körpern: Beine, Rock, Arme, Kopf, Hut und das, was sie bei sich trägt
function meetBuild(E, type) {
  const g = new THREE.Group(),
    part = (geo, color, x, y, z, rz, rx) => {
      const m = new THREE.Mesh(geo, mat(color));
      m.position.set(x, y, z);
      if (rz) m.rotation.z = rz;
      if (rx) m.rotation.x = rx;
      m.castShadow = true;
      g.add(m);
      return m;
    },
    cyl = (r0, r1, h, n) => new THREE.CylinderGeometry(r0, r1, h, n || 8),
    box = (w, h, d) => new THREE.BoxGeometry(w, h, d),
    WOOD = '#6B5238',
    SKIN = '#F0C9A4',
    onWater = type === 'wasser' || type === 'fluss';
  if (onWater) {
    // ein kleines Floß, sonst stünde sie im Wasser
    part(box(0.2, 0.018, 0.13), '#8B6B4A', 0, -0.004, 0);
    part(cyl(0.012, 0.012, 0.2, 6), WOOD, 0, 0.004, 0.06, Math.PI / 2);
    part(cyl(0.012, 0.012, 0.2, 6), WOOD, 0, 0.004, -0.06, Math.PI / 2);
  }
  part(cyl(0.011, 0.011, 0.055, 6), '#3B3A36', -0.014, 0.03, 0); // Beine
  part(cyl(0.011, 0.011, 0.055, 6), '#3B3A36', 0.014, 0.03, 0);
  part(cyl(0.024, 0.04, 0.085, 10), E.coat, 0, 0.098, 0); // Rock
  part(cyl(0.026, 0.026, 0.012, 10), E.belt || '#3B3A36', 0, 0.078, 0);
  part(cyl(0.007, 0.007, 0.06, 5), E.coat, -0.034, 0.108, 0, 0.35); // Arme
  part(cyl(0.007, 0.007, 0.06, 5), E.coat, 0.034, 0.108, 0, -0.35);
  part(new THREE.SphereGeometry(0.008, 6, 5), SKIN, -0.044, 0.082, 0);
  part(new THREE.SphereGeometry(0.008, 6, 5), SKIN, 0.044, 0.082, 0);
  part(new THREE.SphereGeometry(0.026, 12, 9), SKIN, 0, 0.165, 0); // Kopf
  const brim = r => part(cyl(r, r, 0.006, 12), E.hat, 0, 0.184, 0);
  if (type === 'wald') {
    // Pilzhut, Korb am Arm, ein Pilz in der Hand
    part(new THREE.SphereGeometry(0.036, 12, 6, 0, TAU, 0, Math.PI / 2), E.hat, 0, 0.178, 0);
    part(new THREE.SphereGeometry(0.006, 5, 4), '#FFFFFF', 0.014, 0.205, 0.012);
    part(new THREE.SphereGeometry(0.006, 5, 4), '#FFFFFF', -0.016, 0.198, -0.01);
    part(cyl(0.022, 0.016, 0.026, 8), '#A9803F', -0.052, 0.07, 0);
    part(cyl(0.004, 0.004, 0.018, 5), '#F3EAD6', 0.046, 0.094, 0);
    part(new THREE.SphereGeometry(0.011, 8, 5, 0, TAU, 0, Math.PI / 2), '#C8452F', 0.046, 0.102, 0);
  } else if (type === 'wiese') {
    // Schlapphut und Hirtenstab mit Krümme
    brim(0.04);
    part(cyl(0.02, 0.024, 0.02, 10), E.hat, 0, 0.196, 0);
    part(cyl(0.005, 0.005, 0.2, 5), WOOD, 0.05, 0.1, 0);
    part(new THREE.TorusGeometry(0.013, 0.004, 5, 10, Math.PI), WOOD, 0.037, 0.2, 0);
  } else if (type === 'feld') {
    // Strohhut und Heugabel
    brim(0.046);
    part(cyl(0.017, 0.022, 0.018, 10), E.hat, 0, 0.195, 0);
    part(cyl(0.005, 0.005, 0.2, 5), WOOD, 0.05, 0.1, 0);
    part(box(0.036, 0.005, 0.005), '#7C8588', 0.05, 0.2, 0);
    for (const dx of [-0.016, 0, 0.016]) part(cyl(0.003, 0.003, 0.03, 4), '#7C8588', 0.05 + dx, 0.216, 0);
  } else if (type === 'dorf') {
    // Schirmmütze, Umhängetasche und ein Brief
    part(cyl(0.026, 0.027, 0.018, 12), E.hat, 0, 0.192, 0);
    part(box(0.03, 0.004, 0.02), '#1F3560', 0, 0.185, 0.03);
    part(box(0.012, 0.045, 0.036), '#8A5A2B', -0.046, 0.08, 0);
    part(box(0.004, 0.09, 0.006), '#8A5A2B', -0.012, 0.12, 0.027, 0.75);
    part(box(0.022, 0.015, 0.002), '#FBF8EE', 0.05, 0.088, 0.004);
  } else if (type === 'berg') {
    // Wollmütze mit Bommel, Rucksack und Pickel
    part(new THREE.SphereGeometry(0.029, 10, 6, 0, TAU, 0, Math.PI / 2), E.hat, 0, 0.176, 0);
    part(new THREE.SphereGeometry(0.009, 6, 5), '#D2452F', 0, 0.208, 0);
    part(box(0.04, 0.05, 0.026), '#4F6B3A', 0, 0.112, -0.034);
    part(cyl(0.004, 0.004, 0.13, 5), WOOD, 0.05, 0.075, 0);
    part(box(0.04, 0.006, 0.006), '#7C8588', 0.05, 0.14, 0);
  } else if (type === 'wasser') {
    // Südwester, lange Angel mit Schnur und Schwimmer
    brim(0.04);
    part(new THREE.SphereGeometry(0.027, 10, 6, 0, TAU, 0, Math.PI / 2), E.hat, 0, 0.184, 0);
    part(cyl(0.003, 0.004, 0.26, 5), WOOD, 0.11, 0.16, 0, -0.95);
    part(cyl(0.0015, 0.0015, 0.2, 4), '#FBF8EE', 0.216, 0.135, 0);
    part(new THREE.SphereGeometry(0.008, 6, 5), '#D2452F', 0.216, 0.03, 0);
  } else if (type === 'wueste') {
    // Turban, Umhang und Wanderstab
    part(new THREE.SphereGeometry(0.031, 10, 7), E.hat, 0, 0.186, 0).scale.y = 0.7;
    part(box(0.05, 0.09, 0.008), '#E8D9B5', 0, 0.105, -0.03);
    part(cyl(0.005, 0.005, 0.21, 5), WOOD, 0.05, 0.105, 0);
  } else {
    // Fährmann: Schiffermütze und langes Ruder
    part(cyl(0.026, 0.028, 0.016, 12), E.hat, 0, 0.19, 0);
    part(box(0.028, 0.004, 0.018), '#16233F', 0, 0.184, 0.03);
    part(cyl(0.005, 0.005, 0.27, 5), WOOD, 0.06, 0.1, 0, -0.2);
    part(box(0.02, 0.06, 0.005), WOOD, 0.036, -0.02, 0, -0.2);
  }
  // ein flacher, pulsierender Ring am Boden zeigt: hier lässt sich jemand antippen
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.085, 0.105, 28),
    new THREE.MeshBasicMaterial({ color: '#F6CF57', transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = onWater ? 0.012 : 0.006;
  g.add(ring);
  return [g, ring];
}
function meetClear() {
  if (!meetFig) return;
  scene.remove(meetFig.group);
  meetFig.group.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) o.material.dispose();
  });
  meetFig = null;
}
// eine Kachel mitten auf der Insel, am liebsten mit einer Figur, die noch in der Sammlung fehlt
function meetSpawn() {
  const cands = tiles.filter(t => ENCOUNTERS[t.type] && neighbours(t.q, t.r).length >= 4);
  if (!cands.length) return;
  const fresh = cands.filter(t => !(stats.meet && stats.meet[t.type])),
    pool = fresh.length ? fresh : cands,
    t = pool[Math.floor(Math.random() * pool.length)],
    [cx, cz] = pos(t.q, t.r),
    a = Math.random() * TAU,
    off = t.type === 'berg' ? 0.74 : 0.6, // am Fuß des Bergs, sonst zwischen Mitte und Rand
    [group, ring] = meetBuild(ENCOUNTERS[t.type], t.type);
  meetFig = {
    group,
    ring,
    q: t.q,
    r: t.r,
    type: t.type,
    x: cx + Math.cos(a) * off,
    y: t.type === 'wasser' || t.type === 'fluss' ? -0.1 : 0, // auf dem Boden der Kachel, auf Wasser auf einem Floß
    z: cz + Math.sin(a) * off,
    ph: Math.random() * TAU,
    gone: 0
  };
  group.position.set(meetFig.x, meetFig.y, meetFig.z);
  group.scale.setScalar(MEET_SIZE);
  scene.add(group);
  $('say').textContent = 'Auf der Insel ist jemand aufgetaucht.';
  tipOnce('meet', 'Auf der Insel ist jemand aufgetaucht. Such die kleine Figur im goldenen Ring und tippe sie an.');
}
function meetGreet() {
  const f = meetFig;
  if (!f || f.gone) return false;
  const E = ENCOUNTERS[f.type],
    bonus = mode === 'daily' || mode === 'zen' ? 0 : MEET_BONUS, // die Insel des Tages bleibt vergleichbar
    fresh = !(stats.meet && stats.meet[f.type]);
  stats.meet = stats.meet || {};
  stats.meet[f.type] = (stats.meet[f.type] || 0) + 1;
  saveStats();
  meetDone = true;
  gameMeet = { name: E.name, bonus, fresh };
  f.gone = performance.now();
  if (bonus) {
    score += bonus;
    pts.meet += bonus;
    popup(f.x, f.y + 0.4, f.z, '+' + bonus, true, 0);
  }
  sfxUi('swap');
  celebrate(
    E.name,
    (fresh ? 'Neu in den Begegnungen' : 'Schön, dich wiederzusehen') + (bonus ? ` · +${bonus} Punkte` : ''),
    0,
    'Begegnung',
    '❖'
  );
  $('say').textContent = `Begegnung: ${E.name}.`;
  hud();
  if (!tut && /aufgetaucht/.test($('coachText').textContent)) $('coach').hidden = true; // der Tipp dazu hat sich erledigt
  if (RM) meetClear();
  return true;
}
// ein Tipp nahe der Figur gilt ihr, nicht dem Feld dahinter
function meetTap(ev) {
  if (!meetFig || meetFig.gone) return false;
  const rect = canvas.getBoundingClientRect(),
    [sx, sy, sz] = toScreen(meetFig.x, meetFig.y + 0.18 * MEET_SIZE, meetFig.z);
  if (sz >= 1 || Math.hypot(ev.clientX - rect.left - sx, ev.clientY - rect.top - sy) > 34) return false;
  return meetGreet();
}
function stepMeet(t) {
  const f = meetFig;
  if (!f) return;
  if (!map.get(key(f.q, f.r))) return meetClear(); // Kachel zurückgenommen oder vom Sturm fortgerissen: später neu
  if (f.gone) {
    const k = (performance.now() - f.gone) / 520;
    if (k >= 1) return meetClear();
    f.group.position.y = f.y + Math.sin(k * Math.PI) * 0.12;
    f.group.scale.setScalar(MEET_SIZE * (1 - k * k));
    f.group.rotation.y += 0.35;
    return;
  }
  f.group.position.y = f.y + (f.y < 0 ? Math.sin(t * 1.6 + f.ph) * 0.006 : 0); // an Land steht sie fest, das Floß schaukelt leicht
  f.group.rotation.y = Math.sin(t * 0.7 + f.ph) * 0.5;
  const p = 0.5 + 0.5 * Math.sin(t * 3 + f.ph);
  f.ring.material.opacity = 0.3 + 0.6 * p;
  f.ring.scale.setScalar(1 + 0.25 * p);
}
on('newGame', () => {
  meetClear();
  meetDone = false;
  gameMeet = null;
  const deck = cfg().deck;
  meetAt = demo || tutGame || mode === 'zen' || !isFinite(deck) ? Infinity : Math.floor(deck * (0.4 + Math.random() * 0.3));
});
on('placed', () => {
  if (over || demo || meetDone || meetFig || placed < meetAt) return;
  meetSpawn();
});
on('finished', () => {
  if (meetFig && !meetFig.gone) meetClear(); // unbemerkt geblieben: sie zieht weiter
});
/* ---------- Springende Fische: auf der höchsten Grafikstufe schnellt ab und zu ein Fisch aus einer Wasserkachel ---------- */
const fish = { g: null, body: null, rings: [], at: 0, t0: 0, from: null, dir: null, base: -0.1 };
function fishBuild() {
  const g = new THREE.Group(),
    body = new THREE.Group(),
    silver = mat('#2F5F7C'), // dunkler Rücken, damit er sich vom hellen Wasser abhebt
    m = (geo, material) => {
      const o = new THREE.Mesh(geo, material);
      body.add(o);
      return o;
    };
  const trunk = m(new THREE.SphereGeometry(0.03, 10, 7), silver);
  trunk.scale.set(1.9, 0.75, 0.55);
  const belly = m(new THREE.SphereGeometry(0.026, 8, 6), mat('#F6F2E6'));
  belly.scale.set(1.6, 0.5, 0.5);
  belly.position.y = -0.008;
  const tail = m(new THREE.ConeGeometry(0.022, 0.035, 4), silver);
  tail.rotation.z = -Math.PI / 2;
  tail.scale.z = 0.3;
  tail.position.x = -0.068;
  const fin = m(new THREE.ConeGeometry(0.012, 0.022, 4), silver);
  fin.scale.z = 0.3;
  fin.position.set(0, 0.026, 0);
  body.scale.setScalar(1.5);
  const lift = new THREE.Group();
  lift.add(body);
  g.add(lift);
  fish.lift = lift;
  for (let k = 0; k < 2; k++) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.045, 0.066, 24),
      new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    g.add(ring);
    fish.rings.push(ring);
  }
  g.visible = false;
  scene.add(g);
  fish.g = g;
  fish.body = body;
}
const fishWait = () => performance.now() + 6000 + Math.random() * 9000;
function stepFish() {
  if (RM || quality.level < 3 || isWinter()) {
    // im Winter liegt Eis auf dem Wasser: kein Fisch springt hindurch
    if (fish.g) fish.g.visible = false;
    fish.t0 = 0;
    return;
  }
  const now = performance.now();
  if (!fish.at) fish.at = fishWait();
  if (!fish.t0) {
    if (now < fish.at) return;
    fish.at = fishWait();
    const pool = tiles.filter(t => t.type === 'wasser');
    if (!pool.length) return;
    if (!fish.g) fishBuild();
    const t = pool[Math.floor(Math.random() * pool.length)],
      [cx, cz] = pos(t.q, t.r),
      o = Math.random() * TAU,
      a = o + Math.PI / 2, // quer zum Radius: der Bogen bleibt im freien Wasser zwischen Mitte und Rand
      r = 0.56;
    fish.dir = [Math.cos(a), Math.sin(a)];
    fish.from = [cx + Math.cos(o) * r - fish.dir[0] * 0.17, cz + Math.sin(o) * r - fish.dir[1] * 0.17];
    fish.cell = key(t.q, t.r);
    fish.t0 = now;
    fish.g.rotation.y = -a;
    fish.g.position.set(fish.from[0], fish.base, fish.from[1]);
    fish.g.visible = true;
  }
  const k = (now - fish.t0) / 850, // der Sprung
    w = (now - fish.t0) / 1500; // die Wellenringe laufen länger
  if (w >= 1 || !map.get(fish.cell)) {
    fish.g.visible = false;
    fish.t0 = 0;
    return;
  }
  const kk = Math.min(1, k),
    span = 0.34,
    high = 0.24;
  fish.body.visible = k < 1;
  fish.lift.position.set(span * kk, 4 * high * kk * (1 - kk) - 0.02, 0);
  fish.lift.rotation.z = Math.atan2(4 * high * (1 - 2 * kk), span);
  // ein Ring beim Auftauchen, einer beim Eintauchen
  [0, 1].forEach(n => {
    const ring = fish.rings[n],
      age = n ? (now - fish.t0 - 850) / 650 : (now - fish.t0) / 650;
    ring.position.set(n ? span : 0, 0.012, 0);
    ring.visible = age > 0 && age < 1;
    if (ring.visible) {
      ring.scale.setScalar(0.6 + age * 1.6);
      ring.material.opacity = 0.95 * (1 - age * age);
    }
  });
}
on('newGame', () => {
  if (fish.g) fish.g.visible = false;
  fish.t0 = 0;
  fish.at = 0;
});
/* ---------- Winter: das Wasser ist gefroren, also ruht alles, was darauf schwimmt; dafür stehen Schneemänner auf der Insel ---------- */
const isWinter = () => !!shownSeason && shownSeason.key === 'winter';
const snowmen = new Map(); // Kachelschlüssel → Figur
const SNOW = { white: null, coal: null, carrot: null, wood: null, red: null };
function snowmanBuild(seed) {
  if (!SNOW.white) {
    SNOW.white = mat('#F7FAFB');
    SNOW.coal = mat('#2B2B2E');
    SNOW.carrot = mat('#E8843A');
    SNOW.wood = mat('#6B4A33');
    SNOW.red = mat('#C8402F');
  }
  const g = new THREE.Group(),
    rand = rng((seed ^ 0x5a0f11) >>> 0),
    ball = (r, y, sy) => {
      const m = add(new THREE.SphereGeometry(r, 12, 9), SNOW.white, 0, y, 0, g);
      m.scale.y = sy;
      return m;
    };
  ball(0.075, 0.062, 0.86);
  ball(0.055, 0.155, 0.9);
  ball(0.04, 0.228, 1);
  // Kohleaugen, Knöpfe, Möhre
  for (const [x, y] of [
    [-0.014, 0.238],
    [0.014, 0.238]
  ])
    add(new THREE.SphereGeometry(0.0055, 6, 5), SNOW.coal, x, y, 0.036, g, false);
  for (const y of [0.135, 0.165]) add(new THREE.SphereGeometry(0.006, 6, 5), SNOW.coal, 0, y, 0.054, g, false);
  const nose = add(new THREE.ConeGeometry(0.008, 0.04, 6), SNOW.carrot, 0, 0.226, 0.054, g, false);
  nose.rotation.x = Math.PI / 2;
  // Arme aus Zweigen
  for (const s of [-1, 1]) {
    const arm = add(new THREE.CylinderGeometry(0.004, 0.004, 0.09, 5), SNOW.wood, s * 0.078, 0.172, 0, g);
    arm.rotation.z = s * (-1.05 - rand() * 0.3);
  }
  // Hut oder Schal, je nach Laune
  if (rand() < 0.6) {
    add(new THREE.CylinderGeometry(0.044, 0.044, 0.006, 12), SNOW.coal, 0, 0.262, 0, g);
    add(new THREE.CylinderGeometry(0.027, 0.029, 0.04, 12), SNOW.coal, 0, 0.284, 0, g);
  }
  const scarf = add(new THREE.TorusGeometry(0.035, 0.009, 6, 14), SNOW.red, 0, 0.196, 0, g);
  scarf.rotation.x = Math.PI / 2;
  g.rotation.y = rand() * TAU;
  g.userData.born = performance.now();
  g.scale.setScalar(0.001);
  return g;
}
/* Welche Kacheln einen Schneemann tragen: etwa jede vierte Wiese und jedes vierte Dorf, mindestens einer, sobald es eine solche Kachel gibt */
let winterNext = 0;
function stepWinter(now) {
  // frisch gebaute wachsen kurz aus dem Schnee
  for (const g of snowmen.values()) {
    const k = Math.min(1, (performance.now() - g.userData.born) / 600);
    if (g.scale.x < 1.35) g.scale.setScalar(Math.max(0.001, 1.35 * (1 - Math.pow(1 - k, 3))));
  }
  if (now < winterNext) return;
  winterNext = now + 0.5;
  const want = new Map();
  if (isWinter()) {
    const pool = tiles.filter(t => (t.type === 'wiese' || t.type === 'dorf') && t.opt !== 'home');
    let picked = pool.filter(t => t.seed % 4 === 0);
    if (!picked.length && pool.length) picked = [pool[0]];
    for (const t of picked) want.set(key(t.q, t.r), t);
  }
  for (const [k, g] of snowmen) {
    const t = want.get(k);
    if (t && map.get(k) === t && g.userData.seed === t.seed) continue;
    scene.remove(g);
    g.traverse(o => o.geometry && o.geometry.dispose());
    snowmen.delete(k);
  }
  for (const [k, t] of want) {
    if (snowmen.has(k) || (t.built && anims.includes(t.built))) continue; // erst wenn die Kachel gelandet ist
    const g = snowmanBuild(t.seed),
      [cx, cz] = pos(t.q, t.r),
      a = (t.seed % 360) * (Math.PI / 180),
      d = t.type === 'dorf' ? 0.68 : 0.45;
    g.userData.seed = t.seed;
    g.position.set(cx + Math.cos(a) * d, 0, cz + Math.sin(a) * d);
    scene.add(g);
    snowmen.set(k, g);
  }
  if (snowmen.size || want.size) renderer.shadowMap.needsUpdate = true;
}
/* ---------- Miniaturen: flache Zeichnungen im Stil der Ladeanimation, für die Reiseroute und die Medaillen ---------- */
const MINI = {
  wald: ['#7DB862', '#4F8442'],
  wiese: ['#9BCB74', '#69964B'],
  feld: ['#EDCF70', '#B8963F'],
  dorf: ['#8CC069', '#5E8F45'],
  berg: ['#B9C0B8', '#868E86'],
  wasser: ['#7CC4E4', '#4E93B5'],
  wueste: ['#EBD3A0', '#BF9E63'],
  mist: ['#C9D6D8', '#9FB1B4']
};
/* was auf einer Kachel steht, um ihre Mitte (0,0) gezeichnet */
const MINI_TOP = {
  wald: '<path d="M-9 0l5-13 5 13z" fill="#2F6B45"/><path d="M1 3l6-15 6 15z" fill="#3A8051"/><path d="M-3 5l4-10 4 10z" fill="#2F6B45"/>',
  wiese:
    '<circle cx="-8" cy="-2" r="2" fill="#F6EBD2"/><circle cx="2" cy="2" r="2" fill="#F2A7B5"/><circle cx="9" cy="-4" r="2" fill="#FFD15C"/><circle cx="-1" cy="-7" r="1.6" fill="#F6EBD2"/>',
  feld: '<path d="M-13 2l10-9M-6 3.5l10-9M1 5l10-9" stroke="#C99A2E" stroke-width="2" stroke-linecap="round" fill="none"/>',
  dorf: '<path d="M-7 4v-9l7-6 7 6v9z" fill="#F6EBD2"/><path d="M-9 -5l9-8 9 8z" fill="#D9573F"/>',
  berg: '<path d="M-14 4l11-24 8 13 5-7 8 18z" fill="#E7ECE8"/>',
  wasser: '<path d="M-12 -2q4-4 8 0t8 0M-6 4q4-4 8 0t8 0" stroke="#F3EFE2" stroke-width="1.8" stroke-linecap="round" fill="none"/>',
  wueste:
    '<path d="M-14 3q8-11 15-3 5-6 12 3z" fill="#D9B77A"/><path d="M6 0v-12M6-7h-4v-4M6-5h4v-4" stroke="#5E8F45" stroke-width="2" stroke-linecap="round" fill="none"/>',
  mist: ''
};
function miniTile(type, x, y) {
  const [top, side] = MINI[type],
    p = pts => pts.map(([a, b]) => (x + a).toFixed(1) + ',' + (y + b).toFixed(1)).join(' ');
  return (
    `<polygon points="${p([
      [20.8, 0],
      [0, 6.7],
      [-20.8, 0],
      [-20.8, 11],
      [0, 17.7],
      [20.8, 11]
    ])}" fill="${side}"/>` +
    `<polygon points="${p([
      [20.8, 0],
      [0, 6.7],
      [-20.8, 0],
      [-20.8, -13.5],
      [0, -20.2],
      [20.8, -13.5]
    ])}" fill="${top}"/>` +
    `<g transform="translate(${x} ${(y - 7).toFixed(1)})">${MINI_TOP[type]}</g>`
  );
}
/* eine kleine Insel aus drei Kacheln; im Dunst ohne Zeichnung */
function miniIsle(type, mist) {
  const t = mist ? 'mist' : type;
  return (
    '<svg viewBox="-46 -40 92 76" aria-hidden="true">' +
    '<ellipse cx="0" cy="30" rx="30" ry="4" fill="rgba(20,50,59,.16)"/>' +
    miniTile(t, -20.8, -6) +
    miniTile(t, 20.8, -6) +
    miniTile(t, 0, 14.1) +
    '</svg>'
  );
}
const miniHome = () =>
  '<svg viewBox="-46 -40 92 76" aria-hidden="true"><ellipse cx="0" cy="24" rx="20" ry="3.5" fill="rgba(20,50,59,.16)"/>' +
  miniTile('wiese', 0, 6) +
  '<path d="M0 -1v-22" stroke="#14323B" stroke-width="2" stroke-linecap="round"/><path d="M1 -23l13 5-13 5z" fill="#E9C46A"/></svg>';
/* der Ballon der Ladeanimation zeigt, wo man gerade ist */
const miniBalloon = () =>
  '<svg class="rtBalloon" viewBox="100 20 40 54" aria-hidden="true"><path d="M120 22c-11 0-18 8-18 17 0 8 7 15 13 19h10c6-4 13-11 13-19 0-9-7-17-18-17z" fill="#F6EBD2"/><path d="M120 22c-5 0-8 8-8 17 0 8 3 15 5 19h6c2-4 5-11 5-19 0-9-3-17-8-17z" fill="#D9573F"/><path d="M115 58l1 6M125 58l-1 6" stroke="#14323B" stroke-width="1"/><rect x="115" y="64" width="10" height="7" rx="1.5" fill="#A98558"/></svg>';
/* das Wegstück von einer Station zur nächsten: ein Bogen von der einen Seite zur anderen */
const miniPath = (fromRight, walked) =>
  `<svg class="rtPath${walked ? ' on' : ''}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M${fromRight ? 72 : 28} 0C${fromRight ? 72 : 28} 55 ${fromRight ? 28 : 72} 45 ${fromRight ? 28 : 72} 100" fill="none" vector-effect="non-scaling-stroke"/></svg>`;

/* ---------- Medaillen: ein Sechseck je Errungenschaft und Stufe, mit eigenem Zeichen ---------- */
const MEDAL_TINT = [
  ['#3B5560', '#2A424C', '#7E9499'], // noch nicht erreicht
  ['#E3A77C', '#A9623A', '#5A2E14'], // Bronze
  ['#EEF2F3', '#9FAEB3', '#3B4A50'], // Silber
  ['#F8E08E', '#D2A035', '#5C3F06'] // Gold
];
/* Zeichen der Errungenschaften, um die Mitte (0,0); `c` ist die Zeichenfarbe */
const MEDAL_SIGN = {
  isles: c =>
    `<path d="M-11 -1l11-5 11 5-11 5z" fill="${c}"/><path d="M-11 1v5l11 5 11-5v-5l-11 5z" fill="${c}" opacity=".6"/><path d="M0 -6v-8l6 3-6 3" fill="${c}"/>`,
  tiles: c =>
    `<path d="M0 -12l9 5-9 5-9-5z" fill="${c}"/><path d="M-9 -3l9 5 9-5v3l-9 5-9-5z" fill="${c}" opacity=".75"/><path d="M-9 4l9 5 9-5v3l-9 5-9-5z" fill="${c}" opacity=".5"/>`,
  quests: c => `<path d="M0 -13l3.6 8 8.6 1-6.4 6 1.8 8.6L0 6.4l-7.6 4.2 1.8-8.6-6.4-6 8.6-1z" fill="${c}"/>`,
  finds: c => `<path d="M0 -14q2 11 12 14-10 3-12 14-2-11-12-14 10-3 12-14z" fill="${c}"/><circle cx="9" cy="-9" r="2" fill="${c}"/>`,
  stages: c =>
    `<path d="M-11 11q2-10 11-11t11-11" stroke="${c}" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="1 5" fill="none"/><circle cx="-11" cy="11" r="3.2" fill="${c}"/><path d="M11 -11v-4l-7 2z" fill="${c}"/><circle cx="11" cy="-11" r="3.2" fill="${c}"/>`,
  best: c =>
    `<path d="M-12 8l-2-16 8 7 6-12 6 12 8-7-2 16z" fill="${c}"/><rect x="-12" y="10" width="24" height="3" rx="1.5" fill="${c}"/>`,
  move: c => `<path d="M3 -14l-12 16h8l-3 12 13-17h-8z" fill="${c}"/>`,
  area: c =>
    `<path d="M-7 -11l6 3.5v7l-6 3.5-6-3.5v-7z" fill="${c}"/><path d="M7 -11l6 3.5v7l-6 3.5-6-3.5v-7z" fill="${c}" opacity=".8"/><path d="M0 1l6 3.5v7l-6 3.5-6-3.5v-7z" fill="${c}" opacity=".6"/>`,
  daily: c =>
    `<circle r="6" fill="${c}"/><path d="M0 -13v-2M0 13v2M-13 0h-2M13 0h2M-9.2 -9.2l-1.4-1.4M9.2 9.2l1.4 1.4M9.2 -9.2l1.4-1.4M-9.2 9.2l-1.4 1.4" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/>`,
  streak: c => `<path d="M0 -15q9 8 9 17a9 9 0 0 1-18 0q0-4 3-7 1 4 3 4 0-8 3-14z" fill="${c}"/>`,
  meets: c => `<circle cy="-8" r="5" fill="${c}"/><path d="M-10 13q0-13 10-13t10 13z" fill="${c}"/>`
};
function medalSvg(id, tier) {
  const [a, b, ink] = MEDAL_TINT[tier],
    g = 'md' + id + tier;
  return (
    `<svg class="mdl${tier ? '' : ' off'}" viewBox="-30 -34 60 68" aria-hidden="true">` +
    `<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>` +
    `<path d="M0 -32L27.7 -16V16L0 32-27.7 16V-16z" fill="url(#${g})"/>` +
    `<path d="M0 -25L21.7 -12.5V12.5L0 25-21.7 12.5V-12.5z" fill="none" stroke="${ink}" stroke-opacity=".35" stroke-width="1.5"${tier ? '' : ' stroke-dasharray="2 3"'}/>` +
    `<g transform="translate(0 -2)">${MEDAL_SIGN[id](ink)}</g>` +
    [0, 1, 2]
      .slice(0, tier)
      .map((k, i, all) => `<circle cx="${(i - (all.length - 1) / 2) * 6}" cy="19.5" r="1.7" fill="${ink}"/>`)
      .join('') +
    '</svg>'
  );
}
/* ---------- Reisetagebuch: Entdeckungen entstehen beim Bauen, das Tagebuch zeigt sie als Reise von Kachel zu Kachel ---------- */
const findImg = (t, i) => thumb('var', t + '#' + i);
const isFound = R => !!(stats.found && stats.found[R.id]);
const JR = () => REACTIONS; // das Tagebuch zeigt immer alle Stationen: das sandfarbene Inselchen am Ende deutet die Landschaft an, die erst mit Level 4 kommt
const foundCount = () => JR().filter(isFound).length;
const recipe = R =>
  R.rare
    ? isFound(R)
      ? R.how
      : R.special
        ? 'Besondere Entdeckung'
        : 'Seltene Entdeckung'
    : `${TYPES[R.type].name} neben ${TYPES[R.near].name}`;
/* Die Abschlusskarte erzählt in ruhigen Zeilen nacheinander, was die Insel gebracht hat: Etappe, Entdeckungen, Meilensteine.
   Jede Zeile bekommt ihren Einsatz als --d; ohne Animation stehen alle sofort da. */
function actRow(kind, glyph, title, note, at) {
  const tap = kind === 'stage' || kind === 'finds', // nur diese beiden Zeilen führen irgendwohin
    row = document.createElement(tap ? 'button' : 'div'),
    ico = document.createElement('i'),
    main = document.createElement('span'),
    b = document.createElement('b'),
    sm = document.createElement('small');
  row.className = 'act';
  row.dataset.act = kind;
  if (tap) row.type = 'button';
  row.style.setProperty('--d', at.toFixed(2) + 's');
  ico.className = 'actIco';
  ico.textContent = glyph;
  ico.setAttribute('aria-hidden', 'true');
  main.className = 'actMain';
  b.textContent = title;
  sm.textContent = note;
  main.append(b, sm);
  row.append(ico, main);
  return row;
}
function renderActs(start) {
  const box = $('acts'),
    rows = [],
    STEP = 0.6;
  let at = start;
  if (mode === 'camp' && camp) {
    const st = stageNow(),
      have = Math.min(goalHave(st.goal), 99999),
      ok = campHit || have >= st.goal[2],
      row = actRow(
        'stage',
        ok ? '★' : '☆',
        `${destOf(camp.type).name} · Etappe ${camp.i + 1} ${ok ? 'geschafft' : 'verfehlt'}`,
        `${goalText(st.goal)} · erreicht: ${have}` + (ok ? (campNews ? ' · ' + campNews : '') : ' · noch einmal oder andere Etappe'),
        at
      ),
      pips = document.createElement('span');
    pips.className = 'actPips';
    pips.setAttribute('aria-label', `${[0, 1, 2].filter(k => campDone(camp.type, k)).length} von 3 Etappen dieser Insel`);
    for (let k = 0; k < 3; k++) {
      const p = document.createElement('i');
      if (campDone(camp.type, k)) p.className = k === camp.i && ok ? 'on now' : 'on';
      pips.append(p);
    }
    row.append(pips);
    row.classList.toggle('miss', !ok);
    rows.push(row);
    at += STEP;
  }
  if (mode !== 'zen') {
    const n = foundCount(),
      all = JR().length,
      news = gameFinds.map(id => RBY[id]).filter(Boolean),
      row = actRow(
        'finds',
        '✦',
        news.length ? (news.length === 1 ? `Neue Entdeckung: ${news[0].name}` : `${news.length} neue Entdeckungen`) : 'Entdeckungen',
        `${n} von ${all} gefunden` + (news.length ? '' : ' · zur Reisekarte'),
        at
      ),
      bar = document.createElement('span'),
      fill = document.createElement('i');
    if (news.length) {
      const pics = document.createElement('span'),
        MAX = 6;
      pics.className = 'actPics';
      news.slice(0, news.length > MAX ? MAX - 1 : MAX).forEach((R, k) => {
        const img = document.createElement('img'),
          src = findImg(R.type, R.v);
        img.alt = R.name;
        img.title = R.name;
        img.style.setProperty('--i', k);
        if (src) img.src = src;
        pics.append(img);
      });
      if (news.length > MAX) {
        const more = document.createElement('em');
        more.textContent = '+' + (news.length - MAX + 1);
        more.style.setProperty('--i', MAX - 1);
        pics.append(more);
      }
      row.append(pics);
    }
    bar.className = 'actBar';
    fill.style.setProperty('--from', ((n - news.length) / all) * 100 + '%');
    fill.style.setProperty('--to', (n / all) * 100 + '%');
    bar.append(fill);
    row.append(bar);
    row.news = news;
    rows.push(row);
    at += STEP + (news.length ? 0.35 : 0);
  }
  if (gameMeet) {
    rows.push(
      actRow(
        'meet',
        '❖',
        `Begegnung: ${gameMeet.name}`,
        `${meetCount()} von ${Object.keys(ENCOUNTERS).length} Begegnungen` + (gameMeet.bonus ? ` · +${gameMeet.bonus} Punkte` : ''),
        at
      )
    );
    at += STEP;
  }
  if (gameMiles.length) {
    const row = actRow(
      'miles',
      '◆',
      gameMiles.length === 1 ? 'Medaille errungen' : `${gameMiles.length} Medaillen errungen`,
      gameMiles.map(m => `${m.name} (${m.tier})`).join(' · '),
      at
    );
    row.firstElementChild.innerHTML = medalSvg(gameMiles[0].id, gameMiles[0].level); // die Medaille selbst statt eines Zeichens
    row.firstElementChild.className = 'actIco actMedal';
    rows.push(row);
    at += STEP;
  }
  box.replaceChildren(...rows);
  box.hidden = !rows.length;
  return at;
}
$('acts').addEventListener('click', e => {
  const row = e.target.closest('.act');
  if (!row || row.tagName !== 'BUTTON') return;
  if (row.dataset.act === 'finds' && row.news && row.news.length) showFinds(row.news);
  else openJournal();
});
let jrArmed = 0;
const stagesDone = () => DEST.reduce((a, d) => a + [0, 1, 2].filter(k => campDone(d.type, k)).length, 0);
function nextStage() {
  for (const d of DEST) {
    if (!reached(d.type)) break;
    for (let k = 0; k < 3; k++) if (!campDone(d.type, k)) return { type: d.type, i: k };
  }
  return null;
}
const arrived = () => !!(stats.tut || stats.games > 0); // die Ankunft gilt als erledigt, sobald irgendeine Insel gebaut ist
function nextText() {
  if (!arrived()) return 'Ankunft · die ersten Schritte';
  const n = nextStage();
  if (!n) return 'Alle Etappen geschafft · freie Insel';
  const st = STAGES[n.type][n.i],
    sky = stageSky(st);
  return `${destOf(n.type).name} · Etappe ${n.i + 1} · ${sky[0]} ${sky[1]}`;
}
function goNext() {
  $('journal').hidden = true;
  if (!arrived()) return startTut();
  const n = nextStage();
  if (n) voyage(n.type, n.i);
  else if (demo) endIntro('free');
  else {
    $('journal').hidden = true;
    newGame('free');
  }
}
/* Die Reise als Route: ein gewundener Weg von Insel zu Insel, gezeichnet mit den flachen Miniaturen der Ladeanimation.
   Je Insel drei Etappensteine, die nächste Etappe mit ihrem Ziel, dazu die Wegpunkte, an denen etwas Neues dazukommt. */
function stageGifts(type, k) {
  const out = [];
  if (k === 0 && type === 'wasser') out.push(['≈', 'Neue Kachel: Fluss']);
  const X = k === 2 && QUEST_EXTRA.find(x => x.isle === type);
  if (X) out.push(['★', 'Auftragsart: ' + X.name]);
  return out;
}
/* Was die Reisekarte beim letzten Öffnen schon zeigte: neu geschaffte Etappen werden beim nächsten Öffnen in Szene gesetzt */
const jrKeys = () => DEST.flatMap(d => [0, 1, 2].filter(i => campDone(d.type, i)).map(i => d.type + i));
let jrShown = null;
function openJournal() {
  const before = jrShown || new Set(jrKeys()),
    freshKeys = jrKeys().filter(k => !before.has(k)),
    fresh = freshKeys.length > 0 && !RM;
  jrShown = new Set(jrKeys());
  menu.hidden = true;
  $('settings').hidden = true;
  $('questInfo').hidden = true;
  $('journal').hidden = false;
  $('jrMapView').hidden = false;
  $('jrIsleView').hidden = true;
  $('jrBack').hidden = true;
  const seen = DEST.filter(d => reached(d.type)).length,
    n = foundCount(),
    nx = arrived() ? nextStage() : null,
    el = (tag, cls, text) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text !== undefined) e.textContent = text;
      return e;
    };
  $('jrKicker').textContent = 'insularium';
  $('jrTitle').textContent = 'Die Reise';
  $('jrCount').textContent =
    `${seen} von ${DEST.length} Inseln erreicht · ${stagesDone()} von ${DEST.length * 3} Etappen · ${n} ${n === 1 ? 'Entdeckung' : 'Entdeckungen'}`;
  $('jrNextText').textContent = nextText();
  $('jrGo').textContent = nextStage() || !arrived() ? 'Weiterreisen' : 'Freie Insel';
  // eine Station der Route: Miniatur links oder rechts versetzt, daneben Name, Etappensteine und Wegpunkte
  const stop = (k, cls, art, onTap, fill) => {
    const row = el(onTap ? 'button' : 'div', 'rtStop ' + cls + (k % 2 ? ' odd' : '')),
      pic = el('span', 'rtArt'),
      body = el('span', 'rtBody');
    if (onTap) {
      row.type = 'button';
      row.addEventListener('click', onTap);
    }
    pic.innerHTML = art;
    fill(body, pic);
    row.append(pic, body);
    return row;
  };
  const rows = [
    stop(
      0,
      'done' + (arrived() ? '' : ' here'),
      miniHome(),
      () => confirmGo(() => startTut()),
      (body, pic) => {
        body.append(
          el('b', 'rtName', 'Ankunft'),
          el('small', 'rtNote', arrived() ? 'Die erste Insel ist gebaut.' : 'Hier beginnt die Reise: die erste Insel.')
        );
        if (!arrived()) pic.insertAdjacentHTML('beforeend', miniBalloon());
      }
    )
  ];
  DEST.forEach((d, i) => {
    const t = d.type,
      open = reached(t),
      full = campDone(t, 2),
      here = !!nx && nx.type === t,
      secret = !open && t === 'wueste';
    rows.push(
      stop(
        i + 1,
        (open ? (full ? 'done' : 'open') : 'shut') + (here ? ' here' : ''),
        miniIsle(t, !open),
        () => openIsle(t),
        (body, pic) => {
          if (here) pic.insertAdjacentHTML('beforeend', miniBalloon());
          const head = el('span', 'rtHead'),
            pips = el('span', 'rtPips');
          [0, 1, 2].forEach(k => {
            const st = STAGES[t][k],
              pip = el(
                'i',
                (campDone(t, k) ? 'on' : here && nx.i === k ? 'now' : '') + (freshKeys.includes(t + k) ? ' fresh' : ''),
                open ? stageSky(st)[0] : ''
              );
            pips.append(pip);
          });
          pips.setAttribute('aria-label', `${[0, 1, 2].filter(k => campDone(t, k)).length} von 3 Etappen geschafft`);
          head.append(el('b', 'rtName', secret ? '? ? ?' : d.name), pips);
          body.append(head);
          if (!open) {
            // nur die nächste verschlossene Insel sagt, wie man sie erreicht; alles dahinter liegt im Dunst
            if (reached(DEST[i - 1].type)) body.append(el('small', 'rtNote', `Öffnet sich mit der ersten Etappe der ${DEST[i - 1].name}.`));
            return;
          }
          if (here) {
            const st = STAGES[t][nx.i],
              sky = stageSky(st);
            body.append(el('small', 'rtGoal', `Etappe ${nx.i + 1} · ${sky[1]} · ${goalText(st.goal)}`));
          }
          const all = JR().filter(R => R.isle === t),
            got = all.filter(isFound).length;
          body.append(el('small', 'rtNote', `${got} von ${all.length} Entdeckungen`));
          // Wegpunkte: was die Etappen dieser Insel freischalten
          const tags = el('span', 'rtTags');
          [0, 1, 2].forEach(k => {
            for (const [glyph, text] of stageGifts(t, k)) {
              const tag = el('span', 'rtTag' + (campDone(t, k) ? ' on' : ''));
              tag.append(el('i', '', glyph), document.createTextNode(text));
              tag.title = campDone(t, k) ? 'Freigeschaltet' : `Kommt mit Etappe ${k + 1}`;
              tags.append(tag);
            }
          });
          body.append(tags);
        }
      )
    );
  });
  // der Weg zwischen den Stationen: gegangen in Gold, vor einem liegend gestrichelt und blass
  rows.forEach((row, k) => {
    if (k === rows.length - 1) return;
    const walked = arrived() && reached(DEST[k].type);
    row.insertAdjacentHTML('beforeend', miniPath(k % 2 === 1, walked));
  });
  if (DEST.every(d => [0, 1, 2].every(i => campDone(d.type, i)))) {
    // die ganze Reise ist geschafft: der Abschluss lässt sich noch einmal ansehen
    const end = document.createElement('button');
    end.type = 'button';
    end.className = 'jrFinale';
    end.textContent = 'Das insularium ansehen';
    end.addEventListener('click', () => {
      $('journal').hidden = true;
      openFinale();
    });
    rows.push(end);
  }
  $('jrRoute').replaceChildren(...rows);
  $('jrClose').focus({ preventScroll: true });
  const cur = rows.find(r => r.classList.contains('here')),
    box = $('journal');
  // die Karte blendet weich ein, statt aufzuplatzen
  box.classList.remove('in');
  void box.offsetWidth;
  box.classList.add('in');
  const was = fresh ? rows[1 + DEST.findIndex(d => d.type === freshKeys[freshKeys.length - 1].slice(0, -1))] : null;
  setTimeout(() => {
    if (!cur || !cur.scrollIntoView) return;
    if (!fresh || !was) {
      cur.scrollIntoView({ block: 'center', behavior: 'auto' });
      return;
    }
    /* Eine Etappe ist neu geschafft: die Karte zeigt erst die Insel, auf der das geschah, ihr Etappenstein leuchtet auf,
       dann zieht der Ballon zur nächsten Station und die Karte folgt ihm. */
    was.scrollIntoView({ block: 'center', behavior: 'auto' });
    const bal = cur.querySelector('.rtBalloon'),
      a = was.querySelector('.rtArt').getBoundingClientRect(),
      b = cur.querySelector('.rtArt').getBoundingClientRect();
    if (bal) {
      bal.style.setProperty('--dx', Math.round(a.left + a.width / 2 - (b.left + b.width / 2)) + 'px');
      bal.style.setProperty('--dy', Math.round(a.top - b.top) + 'px');
      bal.classList.add(was === cur ? 'hop' : 'fly');
    }
    if (was !== cur) setTimeout(() => cur.scrollIntoView({ block: 'center', behavior: 'smooth' }), 1100);
    sfxTrip();
  }, 40);
}
function confirmGo(go) {
  // eine laufende Insel nicht ohne Nachfrage verwerfen
  if (placed > 0 && !over && !demo && performance.now() - jrArmed > 3500) {
    jrArmed = performance.now();
    $('jrMsg').textContent = 'Die laufende Insel wird dabei verworfen. Noch einmal tippen zum Bestätigen.';
    return;
  }
  jrArmed = 0;
  $('jrMsg').textContent = '';
  go();
}
/* Schirm 2: eine Insel mit ihren drei Etappen und ihren Entdeckungen */
function openIsle(type) {
  const d = destOf(type),
    open = reached(type),
    all = REACTIONS.filter(R => R.isle === type),
    have = all.filter(isFound).length,
    i = DEST.indexOf(d);
  $('jrMapView').hidden = true;
  $('jrIsleView').hidden = false;
  $('jrBack').hidden = false;
  $('jrMsg').textContent = '';
  $('jrKicker').textContent = 'Die Reise';
  $('jrTitle').textContent = open || type !== 'wueste' ? d.name : 'Eine siebte Landschaft';
  $('jrCount').textContent = open
    ? `${have} von ${all.length} Entdeckungen`
    : `Noch nicht erreicht. Schaffe zuerst Etappe 1 der ${DEST[i - 1].name}.`;
  $('journal').style.setProperty('--dot', TYPES[type].dot);
  $('jrStages').replaceChildren(
    ...STAGES[type].map((st, k) => {
      const b = document.createElement('button'),
        sky = stageSky(st),
        done = campDone(type, k),
        free = open && (k === 0 || campDone(type, k - 1));
      b.type = 'button';
      b.className = 'jrStage' + (done ? ' done' : free ? ' free' : ' shut');
      b.disabled = !free && !done;
      const top = document.createElement('span'),
        txt = document.createElement('b'),
        foot = document.createElement('small');
      top.textContent = `${sky[0]} Etappe ${k + 1} · ${sky[1]}`;
      txt.textContent = open ? goalText(st.goal) : '…';
      foot.textContent = done ? '✓ geschafft' : free ? 'Spielen' : !open ? 'verschlossen' : `nach Etappe ${k}`;
      b.append(top, txt, foot);
      b.addEventListener('click', () => confirmGo(() => voyage(type, k)));
      return b;
    })
  );
  $('jrGridWrap').hidden = !open;
  if (open) {
    $('jrGrid').replaceChildren(
      ...all.map(R => {
        const b = document.createElement('button'),
          found = isFound(R),
          shut = !can(R);
        b.type = 'button';
        b.className = 'jrFind' + (found ? ' found' : shut ? ' shut' : '');
        if (found) {
          const img = document.createElement('img'),
            src = findImg(R.type, R.v);
          img.alt = '';
          if (src) img.src = src;
          b.append(img);
        } else {
          const q = document.createElement('i');
          q.textContent = shut ? '·' : R.special ? '☾' : R.rare ? '✦' : '?';
          b.append(q);
        }
        const cap = document.createElement('span');
        cap.textContent = found ? R.name : shut ? 'verschlossen' : R.special ? 'besonders' : R.rare ? 'selten' : 'unentdeckt';
        b.append(cap);
        b.setAttribute('aria-label', (found ? R.name : 'Unentdeckt') + (R.special ? ', besonders' : R.rare ? ', selten' : ''));
        b.addEventListener('click', () => pickFind(R));
        b.dataset.id = R.id;
        return b;
      })
    );
    pickFind(all.find(R => !isFound(R) && can(R)) || all[0]);
  }
  $('journal').querySelector('.jrScroll').scrollTop = 0;
}
function pickFind(R) {
  const found = isFound(R),
    shut = !can(R),
    rc = $('jrRecipe');
  [...$('jrGrid').children].forEach(el => el.setAttribute('aria-current', String(el.dataset.id === R.id)));
  rc.replaceChildren();
  if (shut) rc.append(`Öffnet sich mit Etappe ${R.special ? 2 : 1}`);
  else if (R.rare) rc.append((R.special ? '☾ ' : '✦ ') + (found ? R.how : R.special ? 'Besondere Entdeckung' : 'Seltene Entdeckung'));
  else
    for (const [t, sep] of [
      [R.type, ' neben '],
      [R.near, '']
    ]) {
      const d = document.createElement('i');
      d.style.background = TYPES[t].dot;
      rc.append(d, TYPES[t].name + sep);
    }
  $('jrStopName').textContent = found ? R.name : shut ? 'Noch verschlossen' : 'Noch unentdeckt';
  $('jrStopText').textContent = found
    ? R.text + (R.gift ? ' Schenkt einmal je Insel eine Kachel.' : '')
    : shut
      ? `Schaffe Etappe ${R.special ? 2 : 1} dieser Insel, dann kann diese Entdeckung entstehen.`
      : R.rare
        ? R.hint
        : `Leg ${TYPES[R.type].name} und ${TYPES[R.near].name} nebeneinander und sieh, was daraus wird.`;
  const img = $('jrStopImg'),
    src = found ? findImg(R.type, R.v) : '';
  img.hidden = !src;
  if (src) img.src = src;
}
function journeyLabel() {
  return 'Reisekarte';
}
$('jrBack').addEventListener('click', openJournal);
$('jrGo').addEventListener('click', () => confirmGo(goNext));
$('jrClose').addEventListener('click', () => {
  $('journal').hidden = true;
});
$('introJournal').addEventListener('click', openJournal);
$('openJournal').addEventListener('click', openJournal);
/* ---------- Abschluss der Reise: das insularium, die Sammlung aller sieben Inseln ---------- */
/* Die Inseln steigen nacheinander aus dem Wolkenmeer und ordnen sich im Bogen um den Ballon; jede bringt den Grundton ihres Themas mit.
   Dann erscheint der Schriftzug. Bewusst ruhig: Lichter statt Feuerwerk, ein Schlussakkord statt Fanfare. */
let finaleT = 0;
function openFinale() {
  const box = $('finale'),
    ring = $('finaleRing'),
    sky = $('finaleSky'),
    n = DEST.length,
    step = RM ? 0 : 0.5,
    after = RM ? 0 : 0.7 + n * step;
  ring.replaceChildren(
    ...DEST.map((d, k) => {
      const el = document.createElement('span'),
        a = Math.PI * (1.08 - (1.16 * k) / (n - 1)); // Bogen von links unten über oben nach rechts unten
      el.className = 'finaleIsle';
      el.style.left = (50 + Math.cos(a) * 37).toFixed(1) + '%';
      el.style.top = (66 - Math.sin(a) * 48).toFixed(1) + '%';
      el.style.setProperty('--t', (0.7 + k * step).toFixed(2) + 's');
      el.style.setProperty('--f', (k * 0.37).toFixed(2) + 's');
      el.innerHTML = miniIsle(d.type); // dieselben Miniaturen wie auf der Reiseroute
      return el;
    })
  );
  const bal = document.createElement('span');
  bal.className = 'finaleBalloon';
  bal.style.setProperty('--t', after.toFixed(2) + 's');
  bal.innerHTML = miniBalloon();
  ring.append(bal);
  sky.replaceChildren(
    ...Array.from({ length: RM ? 0 : 26 }, (_, i) => {
      const p = document.createElement('i'),
        s = 2 + ((i * 7) % 4);
      p.style.cssText = `left:${(i * 37 + 11) % 100}%;width:${s}px;height:${s}px;--t:${(after + (i % 9) * 0.6).toFixed(1)}s;--s:${7 + (i % 5)}s;--x:${((i % 7) - 3) * 9}px`;
      return p;
    })
  );
  const found = REACTIONS.filter(R => stats.found && stats.found[R.id]).length,
    all = found >= REACTIONS.length;
  $('finaleLine').textContent =
    `Sieben Inseln, ${n * 3} Etappen, ${all ? 'alle ' + found : found + ' von ' + REACTIONS.length} Entdeckungen. Dein insularium ist beisammen.`;
  box.style.setProperty('--after', after.toFixed(2) + 's');
  box.classList.remove('out');
  box.hidden = false;
  sfxFinale(step);
  clearTimeout(finaleT);
  finaleT = setTimeout(() => $('finaleFree').focus({ preventScroll: true }), (after + 2.2) * 1000);
}
function closeFinale(then) {
  const box = $('finale');
  clearTimeout(finaleT);
  box.classList.add('out');
  finaleT = setTimeout(
    () => {
      box.hidden = true;
    },
    RM ? 0 : 500
  );
  then();
}
$('finaleFree').addEventListener('click', () => closeFinale(() => newGame('free')));
$('finaleMap').addEventListener('click', () => closeFinale(openJournal));
/* ---------- Bestwerte: die besten Inseln je Spielart und je Etappe der Reise ---------- */
function openBests() {
  const mk = (tag, cls, text) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text !== undefined) e.textContent = text;
      return e;
    },
    top = Math.max(stats.best || 0, ...Object.values(stats.bestBy || {})),
    topMode = Object.keys(stats.bestBy || {}).find(m => stats.bestBy[m] === top && MODES[m]);
  menu.hidden = true;
  $('bestsLead').replaceChildren(
    ...[
      [top ? String(top) : '–', topMode ? 'Bester Wert · ' + (topMode === 'camp' ? 'Reise' : MODES[topMode].name) : 'Bester Wert'],
      [String(stats.games || 0), stats.games === 1 ? 'Insel gebaut' : 'Inseln gebaut'],
      [
        fmtTime(stats.time),
        'Spielzeit' +
          (stats.timeSince ? ' seit ' + new Date(stats.timeSince).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' }) : '')
      ],
      [String(stats.streak || 0), stats.streak === 1 ? 'Tag in Folge' : 'Tage in Folge']
    ].map(([n, t]) => {
      const box = mk('div', 'questStat');
      box.append(mk('b', '', n), mk('small', '', t));
      return box;
    })
  );
  // Spielarten mit Wertung; Zen zählt keine Punkte
  $('bestsModes').replaceChildren(
    ...['camp', 'free', 'daily', 'storm']
      .filter(m => MODES[m])
      .map(m => {
        const row = mk('div', 'bestRow'),
          ic = mk('span', 'mIcon'),
          v = stats.bestBy[m];
        ic.innerHTML = MODEICON[m] || miniBalloon().replace(' class="rtBalloon"', ''); // die Reise hat kein Spielart-Zeichen: der Ballon steht für sie
        row.append(
          ic,
          mk('span', 'bestName', m === 'camp' ? 'Reise' : MODES[m].name),
          mk('b', v ? '' : 'none', v ? String(v) : 'noch offen')
        );
        return row;
      })
  );
  // die Reise: je Insel drei Etappen
  $('bestsTrip').replaceChildren(
    ...DEST.map(d => {
      const row = mk('div', 'bestIsle'),
        art = mk('span', 'bestArt'),
        steps = mk('span', 'bestSteps');
      art.innerHTML = miniIsle(d.type);
      for (let i = 0; i < 3; i++) {
        const v = stats.campBest && stats.campBest[d.type] && stats.campBest[d.type][i],
          done = campDone(d.type, i),
          cell = mk('span', 'bestStep' + (done ? ' done' : ''));
        cell.append(mk('small', '', 'Etappe ' + (i + 1)), mk('b', '', v ? String(v) : done ? '✓' : '–'));
        cell.title = v ? `Bester Wert: ${v} Punkte` : done ? 'Geschafft, bevor Bestwerte je Etappe gezählt wurden' : 'Noch nicht geschafft';
        steps.append(cell);
      }
      row.append(art, mk('span', 'bestName', d.name), steps);
      return row;
    })
  );
  $('bestsBox').hidden = false;
  $('bestsBox').scrollTop = 0;
  $('bestsClose').focus({ preventScroll: true });
}
$('openBests').addEventListener('click', openBests);
$('bestsClose').addEventListener('click', () => {
  $('bestsBox').hidden = true;
});
/* ---------- Feste: wird ein Dorf groß oder ist das Etappenziel geschafft, hängt für eine halbe Minute eine Wimpelkette über dem Platz ---------- */
const feasts = [];
const FEAST_COL = ['#D9573F', '#EBC24F', '#4FA6D8', '#9BD25C', '#F6EBD2'];
function feast(q, r, wait) {
  if (RM || demo || feasts.length >= 2) return;
  const [cx, cz] = pos(q, r),
    g = new THREE.Group(),
    N = 6,
    R = 0.62,
    H = 0.4,
    posA = [],
    cols = [],
    pole = new THREE.CylinderGeometry(0.008, 0.01, H, 5);
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * TAU + 0.26,
      a1 = ((i + 1) / N) * TAU + 0.26,
      x0 = Math.cos(a0) * R,
      z0 = Math.sin(a0) * R,
      x1 = Math.cos(a1) * R,
      z1 = Math.sin(a1) * R,
      pm = new THREE.Mesh(pole, M.timber);
    pm.position.set(x0, H / 2, z0);
    pm.castShadow = true;
    g.add(pm);
    for (let k = 1; k <= 5; k++) {
      const f = k / 6,
        x = x0 + (x1 - x0) * f,
        z = z0 + (z1 - z0) * f,
        y = H - 0.01 - Math.sin(f * Math.PI) * 0.07, // die Leine hängt durch
        ax = ((x1 - x0) / 6) * 0.42,
        az = ((z1 - z0) / 6) * 0.42,
        c = col(FEAST_COL[(i * 5 + k) % FEAST_COL.length]);
      posA.push(x - ax, y, z - az, x + ax, y, z + az, x, y - 0.06, z);
      for (let v = 0; v < 3; v++) cols.push(c.r, c.g, c.b);
    }
  }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.Float32BufferAttribute(posA, 3));
  fg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  fg.computeVertexNormals();
  g.add(new THREE.Mesh(fg, M.pennant));
  g.position.set(cx, 0, cz);
  g.scale.set(1, 0.001, 1);
  scene.add(g);
  feasts.push({ g, t0: performance.now() / 1000 + (wait || 0), rung: false });
}
function clearFeasts() {
  for (const f of feasts.splice(0)) {
    scene.remove(f.g);
    f.g.traverse(o => o.geometry && o.geometry.dispose());
  }
}
function stepFeasts(now) {
  if (!feasts.length) return;
  for (const f of feasts) {
    const t = now - f.t0,
      k = t < 0 ? 0 : t < 0.9 ? 1 - Math.pow(1 - t / 0.9, 3) : t > 29 ? Math.max(0, 1 - (t - 29) / 0.8) : 1;
    if (k !== f.k) renderer.shadowMap.needsUpdate = true; // Schatten nur, solange die Kette wächst oder schrumpft
    f.k = k;
    f.g.scale.set(1, Math.max(0.001, k), 1);
    f.g.visible = t >= 0;
    if (t >= 0 && !f.rung) {
      f.rung = true;
      sfxFeast();
    }
    f.done = t > 29.8;
    if (f.done) {
      scene.remove(f.g);
      f.g.traverse(o => o.geometry && o.geometry.dispose());
    }
  }
  for (let i = feasts.length - 1; i >= 0; i--) if (feasts[i].done) feasts.splice(i, 1);
}
on('newGame', clearFeasts);
on('finished', () => {
  // ist das Ziel der Etappe geschafft, feiert das Lager am Ballon
  setTimeout(() => {
    if (over && mode === 'camp' && camp && campDone(camp.type, camp.i) && !$('done').classList.contains('missed')) feast(0, 0, 0);
  }, 900);
});
/* ---------- Ruhe: die fertige Insel ohne Bedienelemente. „Zuschauen“ lässt Tageslauf, Wetter und Musik laufen, der „Zeitraffer“ baut die Insel noch einmal Kachel für Kachel auf. ---------- */
let calm = null, // 'watch' | 'lapse'
  calmT0 = 0;
const lapse = { t0: 0, dur: 0, n: 0 };
function enterCalm(kind) {
  calm = kind;
  calmT0 = T;
  menu.hidden = true;
  document.body.classList.add('calm');
  document.body.classList.toggle('lapsing', kind === 'lapse');
  for (const m of marks) m.visible = false;
  outlines.visible = false;
  controls.autoRotate = !RM;
  $('calmExit').hidden = false;
  $('calmExit').textContent = kind === 'lapse' ? 'Überspringen' : 'Zurück';
  layoutView();
  if (kind === 'watch') wx.wait = Math.min(wx.wait, 25); // das Wetter soll sich bald zeigen
}
function exitCalm() {
  if (!calm) return;
  if (calm === 'lapse' && (anims.length || tiles.some(t => !t.built || !t.built.shown))) {
    rebuildAll(); // mittendrin abgebrochen: alles steht sofort wieder an seinem Platz. Lief der Zeitraffer durch, ist nichts zu tun
  }
  for (const g of snowmen.values()) g.visible = true;
  glow.cap = Infinity;
  calm = null;
  document.body.classList.remove('calm', 'lapsing');
  $('calmExit').hidden = true;
  layoutView(); // die Abschlusskarte ist wieder da: die Insel rückt zurück nach oben
  controls.autoRotate = over ? !RM : settings.spin && !RM;
  refreshFrontier();
}
/* Tageslicht in der Ruhe: beim Zuschauen ein langsamer Tageslauf hin und zurück, im Zeitraffer vom Morgen in den Abend */
function calmDay() {
  if (calm === 'lapse') return 0.08 + 0.62 * Math.min(1, (performance.now() / 1000 - lapse.t0) / lapse.dur);
  return 0.08 + 0.92 * (0.5 - 0.5 * Math.cos(((T - calmT0) / 300) * TAU));
}
function playLapse() {
  if (RM || calm || !over || !tiles.length) return;
  enterCalm('lapse');
  clearFeasts();
  const n = tiles.length,
    step = Math.min(0.34, 9 / n),
    now = performance.now() / 1000;
  resetWorld();
  holes = 0;
  tiles.forEach((t, i) => {
    construct(t, true, 1.7, 1 + i * step);
    t.built.lapse = i;
    for (const s of t.built.smoke) s.m.visible = false;
  });
  glow.cap = 0;
  Object.assign(lapse, { t0: now, dur: 1 + n * step + 1.8, n });
}
/* eine Kachel ist an der Reihe: ihr Rauch und ihre Lichter gehören ab jetzt dazu */
function lapseShow(a) {
  a.shown = true;
  for (const s of a.smoke || []) s.m.visible = true;
  glow.cap = a.g1;
  sfxLapse(a.lapse, lapse.n);
}
function stepCalm(now) {
  if (calm !== 'lapse') return;
  for (const [k, g] of snowmen) {
    const t = map.get(k);
    g.visible = !(t && t.built && t.built.lapse !== undefined && !t.built.shown);
  }
  if (now - lapse.t0 > lapse.dur) exitCalm();
}
$('lapse').addEventListener('click', playLapse);
$('watch').addEventListener('click', () => !calm && over && enterCalm('watch'));
$('calmExit').addEventListener('click', exitCalm);
on('newGame', () => calm && exitCalm());
/* ---------- Karte der neuen Entdeckungen am Ende einer Insel ---------- */
function showFinds(list) {
  // eine einzige Karte, auch wenn eine Insel viele Entdeckungen gebracht hat
  const box = $('find'),
    one = list.length === 1 ? list[0] : null;
  if (!list.length) {
    box.hidden = true;
    return;
  }
  $('findKicker').textContent = one ? 'Neue Entdeckung · ' + recipe(one) : 'Auf dieser Insel entdeckt';
  $('findTitle').textContent = one ? one.name : `${list.length} neue Entdeckungen`;
  $('findText').textContent = one
    ? one.text + (one.gift ? ' Schenkt einmal je Insel eine Kachel.' : '')
    : 'Wie sie entstanden sind und was noch fehlt, steht auf der Reisekarte bei der jeweiligen Insel.';
  $('findPics').classList.toggle('many', !one);
  $('findPics').replaceChildren(
    ...list.map(R => {
      const fig = document.createElement('figure'),
        img = document.createElement('img'),
        src = findImg(R.type, R.v);
      img.alt = '';
      if (src) img.src = src;
      else img.hidden = true;
      fig.append(img);
      if (!one) {
        const cap = document.createElement('figcaption');
        cap.textContent = R.name;
        fig.append(cap);
      }
      return fig;
    })
  );
  box.hidden = false;
  box.classList.remove('show');
  void box.offsetWidth;
  box.classList.add('show');
  $('findNext').focus();
  sfxEnd();
}
function nextFind() {
  $('find').hidden = true;
}
$('findBook').addEventListener('click', () => {
  $('find').hidden = true;
  openJournal();
});
$('findNext').addEventListener('click', nextFind);
/* ---------- Einmalige Tipps, die im passenden Moment erscheinen ---------- */
/* Hinweise, die erst erscheinen, wenn etwas zum ersten Mal passiert */
let tipTimer = 0,
  tipAt = -9, // Zug, bei dem zuletzt ein Tipp erschien
  tipCount = 0; // Tipps auf dieser Insel
on('newGame', () => {
  tipAt = -9;
  tipCount = 0;
});
function tipOnce(id, text) {
  if (demo || tut || tutGame || over || !text) return;
  // zwischen zwei Tipps liegen mindestens drei Züge; was jetzt nicht passt, kommt beim nächsten Anlass
  if (placed < tipAt + 5 || tipCount >= 2) return; // höchstens zwei je Insel, mit Abstand
  if (!stats.tips) stats.tips = {};
  if (stats.tips[id]) return;
  stats.tips[id] = 1;
  tipAt = placed;
  tipCount++;
  saveStats();
  const box = $('coach');
  $('coachText').textContent = text;
  $('coachStep').textContent = 'Tipp';
  $('coachSkip').textContent = 'Verstanden';
  box.hidden = false;
  box.classList.add('tip');
  box.classList.remove('show');
  void box.offsetWidth;
  box.classList.add('show');
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => {
    if (!tut) box.hidden = true;
  }, 9000);
}
/* ---------- Spielart wählen: ein eigener Schirm, vom Intro und aus dem Menü ---------- */

function openModes() {
  modeButtons($('modeCards'), (m, l) => {
    if (demo) {
      $('modesBox').hidden = true;
      endIntro(m);
    } else if (startMode(m, l)) $('modesBox').hidden = true;
  });
  menu.hidden = true;
  $('settings').hidden = true;
  $('modesBox').hidden = false;
  $('mbClose').focus();
}
$('mbClose').addEventListener('click', () => {
  $('modesBox').hidden = true;
});
$('introModesBtn').addEventListener('click', () => (Object.keys(MODES).filter(modeOpen).length > 1 ? openModes() : endIntro('free')));
$('menuModes').addEventListener('click', () =>
  Object.keys(MODES).filter(modeOpen).length > 1 ? openModes() : startMode('free', $('menuModes').querySelector('span'))
);
$('menuAgain').addEventListener('click', () => startMode(mode, $('menuAgainInfo')));
/* Symbole der Spielarten: eine feine Linie in einer Farbe, die Farbe kommt aus dem Umfeld */
const MODEICON = {
  free: '<svg viewBox="0 0 32 36" aria-hidden="true"><polygon points="16,2 29.5,9.5 29.5,26.5 16,34 2.500,26.500 2.500,9.500" fill="none" stroke="currentColor" stroke-width="1.400" stroke-linejoin="round" opacity=".55"/><path d="M16 10l6 10.500H10z" fill="currentColor"/><path d="M16 20.500v5" stroke="currentColor" stroke-width="1.800" stroke-linecap="round"/></svg>',
  daily:
    '<svg viewBox="0 0 32 36" aria-hidden="true"><polygon points="16,2 29.5,9.5 29.5,26.5 16,34 2.500,26.500 2.500,9.500" fill="none" stroke="currentColor" stroke-width="1.400" stroke-linejoin="round" opacity=".55"/><circle cx="16" cy="18" r="4" fill="currentColor"/><g stroke="currentColor" stroke-width="1.600" stroke-linecap="round"><path d="M16 9.500v2M16 24.500v2M7.500 18h2M22.500 18h2M10 12l1.400 1.400M20.600 22.600L22 24M22 12l-1.400 1.400M11.400 22.600L10 24"/></g></svg>',
  seasons:
    '<svg viewBox="0 0 32 36" aria-hidden="true"><polygon points="16,2 29.5,9.5 29.5,26.5 16,34 2.500,26.500 2.500,9.500" fill="none" stroke="currentColor" stroke-width="1.400" stroke-linejoin="round" opacity=".55"/><g fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round"><path d="M16 9.500v17M8.600 13.800l14.800 8.400M23.400 13.800L8.600 22.200"/><path d="M13.500 11.500L16 13.500l2.500-2M13.500 24.500l2.500-2 2.500 2"/></g></svg>',
  short:
    '<svg viewBox="0 0 32 36" aria-hidden="true"><polygon points="16,2 29.5,9.5 29.5,26.5 16,34 2.500,26.500 2.500,9.500" fill="none" stroke="currentColor" stroke-width="1.400" stroke-linejoin="round" opacity=".55"/><path d="M18 9l-6.500 10h4.500l-1.500 8 7-10.500h-4.500z" fill="currentColor"/></svg>',
  tight:
    '<svg viewBox="0 0 32 36" aria-hidden="true"><polygon points="16,2 29.5,9.5 29.5,26.5 16,34 2.500,26.500 2.500,9.500" fill="none" stroke="currentColor" stroke-width="1.400" stroke-linejoin="round" opacity=".55"/><polygon points="16,11 22,14.500 22,21.500 16,25 10,21.500 10,14.500" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round"/><circle cx="16" cy="18" r="1.800" fill="currentColor"/></svg>',
  storm:
    '<svg viewBox="0 0 32 36" aria-hidden="true"><polygon points="16,2 29.5,9.5 29.5,26.5 16,34 2.500,26.500 2.500,9.500" fill="none" stroke="currentColor" stroke-width="1.400" stroke-linejoin="round" opacity=".55"/><g fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round"><path d="M8.5 14.5c2-1.6 4-1.600 6 0s4 1.600 6 0 3-1.300 4-.6"/><path d="M8.5 19c2-1.600 4-1.600 6 0s4 1.600 6 0"/><path d="M11 23.500c1.700-1.300 3.400-1.300 5 0s3.300 1.300 5 0"/></g></svg>',
  zen: '<svg viewBox="0 0 32 36" aria-hidden="true"><polygon points="16,2 29.5,9.5 29.5,26.5 16,34 2.500,26.500 2.500,9.500" fill="none" stroke="currentColor" stroke-width="1.400" stroke-linejoin="round" opacity=".55"/><g fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round"><path d="M11 21.500a5 5 0 0 1 10 0"/><path d="M8 21.500a8 8 0 0 1 16 0" opacity=".6"/><path d="M8 25h16"/></g><circle cx="16" cy="21.500" r="1.600" fill="currentColor"/></svg>'
};
function modeOpen(m) {
  return !MODES[m].hidden && stagesDone() >= (MODES[m].need || 0);
} // Insel des Tages und Zen kommen mit den ersten Etappen dazu
function modeButtons(box, onPick, skip) {
  box.replaceChildren(
    ...Object.keys(MODES)
      .filter(m => m !== skip && modeOpen(m))
      .map(m => {
        const b = document.createElement('button'),
          ic = document.createElement('span'),
          l = document.createElement('span'),
          i = document.createElement('small'),
          bst = stats.bestBy[m];
        b.className = 'modeBtn';
        l.textContent = MODES[m].name;
        l.className = 'mName';
        ic.className = 'mIcon';
        ic.innerHTML = MODEICON[m] || '';
        i.textContent =
          m === 'daily'
            ? `Heute: ${dailyRule(todayNumber()).label}` + (stats.dailyDate === today() ? ` · gespielt mit ${stats.dailyBest} Punkten` : '')
            : MODES[m].info + (bst ? ` · Bestwert ${bst}` : '');
        b.title = MODES[m].info;
        b.append(ic, l, i);
        b.addEventListener('click', () => onPick(m, l));
        return b;
      })
  );
}
let armed = { id: '', t: 0 };
function startMode(m, lbl) {
  if (placed > 0 && !over && !(armed.id === m && performance.now() - armed.t < 3000)) {
    armed = { id: m, t: performance.now() };
    lbl.textContent = 'Laufende Insel verwerfen?';
    setTimeout(() => {
      lbl.textContent = MODES[m].name;
    }, 3000);
    return false;
  }
  armed = { id: '', t: 0 };
  menu.hidden = true;
  newGame(m);
  startMusic();
  return true;
}
$('otherMode').addEventListener('click', openJournal);
/* ---------- Einführung: eine kurze geführte Insel beim ersten Start, später aus dem Menü ---------- */
// Jeder Schritt erklärt genau eine Sache und endet mit dem nächsten gelegten Feld. `early` blendet die Aufträge noch aus.
const TUT = [
  { early: true, text: () => 'Tippe auf ein helles Feld am Inselrand, um den Wald zu legen.' },
  { early: true, text: () => 'Die Zahl am Feld zeigt die Punkte. Wald neben Wald bringt +10: leg den zweiten Wald an den ersten.' },
  { early: true, text: () => 'Jetzt ein Dorf. Leg es neben einen Wald und schau, was mit dem Wald passiert.' },
  {
    text: c =>
      (c.turned || 'Neben einem Dorf wird ein Wald zur Lichtung. ') +
      'Solche Verwandlungen sind Entdeckungen. Oben liegen jetzt Aufträge; bau die Insel in Ruhe zu Ende.'
  }
];
/* Damit jeder Schritt zeigt, was er ankündigt: die ersten Wälder liegen nicht am Dorf (sonst gäbe es die Verwandlung zu früh),
   das Dorf kommt neben einen Wald. Passt kein Feld, bleiben alle offen. */
function tutAllow(q, r) {
  const ns = neighbours(q, r);
  if (tut === 1) return !ns.some(n => n.type === 'dorf');
  if (tut === 2) return ns.some(n => n.type === 'wald') && !ns.some(n => n.type === 'dorf');
  if (tut === 3) return ns.some(n => n.type === 'wald' && !n.opt);
  return true;
}
let tut = 0,
  tutArmed = 0,
  tutGame = false;
const tutSeen = { gain: 0, turned: '' };
// wer die Ankunft gespielt hat, kennt die Aufträge schon; dieser Tipp kommt dann nicht noch einmal
function tutLearned() {
  stats.tut = 1;
  stats.tips = Object.assign(stats.tips || {}, { quest: 1 });
}
function showCoach() {
  const box = $('coach');
  document.body.classList.toggle('tut-early', !!tut && !!TUT[tut - 1].early);
  if (!tut) {
    box.hidden = true;
    return;
  }
  $('coachText').textContent = TUT[tut - 1].text(tutSeen);
  $('coachStep').textContent = `Ankunft ${tut} von ${TUT.length}`;
  $('coachSkip').textContent = tut === TUT.length ? 'Fertig' : 'Überspringen';
  box.hidden = false;
  box.classList.remove('tip');
  box.classList.remove('show');
  void box.offsetWidth;
  box.classList.add('show');
}
function endTut() {
  if (!tut) {
    $('coach').hidden = true;
    return;
  }
  tut = 0;
  tutLearned();
  saveStats();
  showCoach();
}
function startTut() {
  if (demo) {
    demo = false;
    clearInterval(demoTimer);
    $('intro').hidden = true;
    document.body.classList.remove('intro-on');
  }
  menu.hidden = true;
  $('settings').hidden = true;
  $('journal').hidden = true;
  newGame('short', 4242);
  startMusic();
  // feste Folge, damit die Erklärungen zur Kachel passen
  queue = ['wald', 'wald', 'dorf', 'wasser', 'feld'].map(t => {
    const it = newItem(t);
    it.opt = undefined;
    return it;
  });
  refreshFrontier();
  hud();
  showPreview(queue[0]);
  $('hint').hidden = true;
  tutGame = true;
  tutSeen.gain = 0;
  tutSeen.turned = '';
  tut = 1;
  showCoach();
}
// die übrigen Tipps schweigen, solange die Insel der Einführung läuft
on('newGame', () => {
  tutGame = false;
  document.body.classList.remove('tut-early');
});
// nach jedem Zug der Einführung den nächsten Hinweis zeigen
on('placed', ({ q, r, before }) => {
  if (!tut) return;
  tutSeen.gain = score - before.score;
  if (tut === 3) {
    // am liebsten den Wald neben dem neuen Dorf zeigen, sonst irgendeine Verwandlung auf der Insel
    const by = t => t && RBY[t.type + t.v],
      near = neighbours(q, r).find(t => t && t.type === 'wald' && by(t)),
      any = tiles.find(t => by(t) && by(t).near);
    tutSeen.turned = near
      ? `Der Wald ist zur ${by(near).name} geworden. `
      : any
        ? `${TYPES[any.type].name} neben ${TYPES[by(any).near].name} ist zu „${by(any).name}“ geworden. `
        : '';
  }
  if (tut < TUT.length && !over) {
    tut++;
    showCoach();
    if (tut === TUT.length) {
      tutLearned();
      saveStats();
    }
  } else endTut();
});
$('coachSkip').addEventListener('click', endTut);
$('openTut').addEventListener('click', () => {
  if (placed > 0 && !over && !demo && performance.now() - tutArmed > 3000) {
    tutArmed = performance.now();
    $('openTutLbl').textContent = 'Laufende Insel verwerfen?';
    setTimeout(() => {
      $('openTutLbl').textContent = 'Ankunft wiederholen';
    }, 3000);
    return;
  }
  tutArmed = 0;
  $('openTutLbl').textContent = 'Ankunft wiederholen';
  $('aboutBox').hidden = true;
  startTut();
});
/* ---------- Die Reise: sieben Reiseziele entlang der Inselkette, je drei Etappen in wechselnden Jahreszeiten. Die Entdeckungen sind die Sammelplätze der Reiseziele. ---------- */
const DEST = [
  { type: 'wald', name: 'Waldinsel' },
  { type: 'wiese', name: 'Wieseninsel' },
  { type: 'feld', name: 'Feldinsel' },
  { type: 'dorf', name: 'Dorfinsel' },
  { type: 'berg', name: 'Berginsel' },
  { type: 'wasser', name: 'Seeninsel' },
  { type: 'wueste', name: 'Wüsteninsel' }
];
const STAGES = {
  wald: [
    { season: 'spring', goal: ['area', 'wald', 7] },
    { season: 'autumn', goal: ['score', '', 860] },
    { night: true, goal: ['find', 'Glühwürmchenhain', 10] }
  ],
  wiese: [
    { season: 'summer', goal: ['area', 'wiese', 8] },
    { season: 'winter', goal: ['quests', '', 2] },
    { season: 'spring', goal: ['lands', '', 3] }
  ],
  feld: [
    { season: 'summer', goal: ['area', 'feld', 7] },
    { season: 'spring', goal: ['find', 'Kornspeicher', 6] },
    { season: 'autumn', goal: ['move', '', 70] }
  ],
  dorf: [
    { season: 'spring', goal: ['area', 'dorf', 8] },
    { season: 'summer', goal: ['score', '', 500] },
    { night: true, goal: ['find', 'Laternenfest', 7] }
  ],
  berg: [
    { season: 'winter', goal: ['area', 'berg', 5] },
    { season: 'summer', goal: ['score', '', 760] },
    { night: true, goal: ['quests', '', 4] }
  ],
  wasser: [
    { season: 'summer', goal: ['area', 'wasser', 7] },
    { season: 'autumn', goal: ['find', 'Regatta', 5] },
    { season: 'winter', goal: ['score', '', 570] }
  ],
  wueste: [
    { season: 'summer', goal: ['area', 'wueste', 5] },
    { season: 'spring', goal: ['find', 'Dünenmeer', 3] },
    { night: true, goal: ['find', 'Oase', 3] }
  ]
};
MODES.camp = {
  name: 'Reise',
  info: '',
  deck: 20,
  quests: 3,
  bonus: true,
  hidden: true,
  hint: 'Eine Etappe der Reise: Die Kacheln dieses Reiseziels kommen häufiger. Erreichst du das Ziel oben links, ist die Etappe geschafft, auch wenn die Insel noch nicht fertig ist.'
};
/* ---------- MILESTONES: Ziele über alle Inseln hinweg, je drei Stufen ---------- */
// `have` liest den Stand aus dem gespeicherten Fortschritt; `unit` beschreibt, was gezählt wird
const MILESTONES = [
  { id: 'isles', name: 'Inselbauer', unit: 'Inseln vollendet', steps: [5, 25, 100], have: () => stats.games || 0 },
  { id: 'tiles', name: 'Kachelleger', unit: 'Kacheln gelegt', steps: [100, 500, 2000], have: () => (stats.ms && stats.ms.tiles) || 0 },
  { id: 'quests', name: 'Auftragsbuch', unit: 'Aufträge erfüllt', steps: [20, 100, 400], have: () => stats.quests || 0 },
  { id: 'finds', name: 'Entdecker', unit: 'Entdeckungen gemacht', steps: [10, 25, 46], have: () => foundCount() },
  { id: 'stages', name: 'Weltreisender', unit: 'Etappen geschafft', steps: [3, 12, 21], have: () => stagesDone() },
  { id: 'best', name: 'Punktejäger', unit: 'Punkte auf einer Insel', steps: [600, 900, 1200], have: () => stats.best || 0 },
  { id: 'move', name: 'Großer Wurf', unit: 'Punkte in einem Zug', steps: [60, 90, 120], have: () => (stats.ms && stats.ms.move) || 0 },
  { id: 'area', name: 'Weites Land', unit: 'Kacheln im größten Gebiet', steps: [8, 12, 16], have: () => (stats.ms && stats.ms.area) || 0 },
  { id: 'daily', name: 'Tagesgast', unit: 'Inseln des Tages gespielt', steps: [3, 10, 30], have: () => (stats.ms && stats.ms.daily) || 0 },
  { id: 'streak', name: 'Treue Seele', unit: 'Tage in Folge', steps: [3, 7, 14], have: () => (stats.ms && stats.ms.streak) || 0 },
  { id: 'meets', name: 'Gern gesehen', unit: 'verschiedene Begegnungen', steps: [3, 6, 8], have: () => meetCount() }
];
/* ---------- Die Reise im Spiel: Etappen starten, Ziele prüfen, Entdeckungen freischalten ---------- */
let camp = null,
  campHit = false,
  campNews = '', // was die geschaffte Etappe freigeschaltet hat, für die Abschlusskarte
  campMove = 0; // bester einzelner Zug dieser Etappe
function campDone(t, i) {
  return !!(stats.camp && stats.camp[t] && stats.camp[t][i]);
}
function reached(t) {
  const i = DEST.findIndex(d => d.type === t);
  return i <= 0 || campDone(DEST[i - 1].type, 0);
}
function can(R) {
  return R.lv === 1 || (reached(R.isle) && (!R.rare || campDone(R.isle, R.special ? 1 : 0)));
} // die ersten sechs Verwandlungen gibt es immer, alles Weitere öffnet die Reise
const stageNow = () => (camp ? STAGES[camp.type][camp.i] : null);
const destOf = t => DEST.find(d => d.type === t);
// Zielarten einer Etappe: [Art, Landschaft oder Entdeckung, Menge]
const GOALS = {
  area: { text: g => `${TYPES[g[1]].name}-Gebiet mit ${g[2]}`, have: g => largest(g[1]) },
  count: { text: g => `${g[2]}× ${TYPES[g[1]].name} auf der Insel`, have: g => tiles.filter(t => t.type === g[1]).length },
  score: { text: g => `${g[2]} Punkte`, have: () => score },
  quests: { text: g => `${g[2]} Aufträge erfüllen`, have: () => questsDone },
  // eine bestimmte Entdeckung mehrfach auf der Insel
  find: { text: g => `${g[2]}× ${g[1]}`, have: g => tiles.filter(t => (RBY[t.type + t.v] || {}).name === g[1]).length },
  // ein einzelner Zug mit vielen Punkten
  move: { text: g => `Ein Zug mit ${g[2]} Punkten`, have: () => campMove },
  // mehrere Landschaften, jede mit einem zusammenhängenden Gebiet ab vier Kacheln
  lands: { text: g => `${g[2]} Landschaften mit Gebiet ab 3`, have: () => typesNow().filter(t => largest(t) >= 3).length }
};
const goalText = g => GOALS[g[0]].text(g);
const goalHave = g => GOALS[g[0]].have(g);
// wie ein Ziel gelingt, in einem Satz
function goalHow(g) {
  const R = g[0] === 'find' ? REACTIONS.find(x => x.name === g[1]) : null;
  return {
    area: 'Ein Gebiet sind gleiche Kacheln, die sich berühren.',
    count: 'Es zählt jede Kachel dieser Landschaft, egal wo sie liegt.',
    score: 'Passende Nachbarn, Entdeckungen und erfüllte Aufträge bringen Punkte.',
    quests: 'Felder mit ★ erfüllen einen der Aufträge oben.',
    find: R ? `Dazu braucht es: ${R.how || `${TYPES[R.type].name} neben ${TYPES[R.near].name}`}.` : '',
    move: 'Es zählt alles, was ein einzelner Zug bringt: Nachbarn, Entdeckungen und Aufträge zusammen.',
    lands: 'Ein Gebiet sind gleiche Kacheln, die sich berühren. Gebraucht werden mehrere Landschaften mit je einem solchen Gebiet.'
  }[g[0]];
}
// Erklärung zum Ziel der Etappe: was zählt, wie weit man ist und wie es gelingt
const goalHelp = g => `Ziel: ${goalText(g)}. Stand: ${Math.min(goalHave(g), g[2])} von ${g[2]}. ${goalHow(g)}`;
const stageSky = st => (st.night ? ['☾', 'Nacht'] : (S => [S.glyph, S.name])(SEASONS.find(S => S.key === st.season)));
function startStage(type, i) {
  if (demo) {
    demo = false;
    clearInterval(demoTimer);
    $('intro').hidden = true;
    document.body.classList.remove('intro-on');
  }
  $('journal').hidden = true;
  menu.hidden = true;
  camp = { type, i };
  MODES.camp.name = `${destOf(type).name} · Etappe ${i + 1}`;
  newGame('camp');
  startMusic();
  // beim ersten Mal das Prinzip, später jede neue Zielart einmal
  const goal = stageNow().goal;
  if (!(stats.tips && stats.tips.stage)) tipOnce('stage', 'Oben links steht das Ziel dieser Etappe. Tippe darauf für Stand und Hilfe.');
  else tipOnce('goal-' + goal[0], `Ziel dieser Etappe: ${goalText(goal)}. ${goalHow(goal)}`);
}
// nach jedem Zug: einmalige Tipps, dann prüfen, ob das Ziel der Etappe erreicht ist
on('placed', ({ q, r, before }) => {
  if (!demo && !tut) {
    if (questsDone > before.questsDone) tipOnce('quest', 'Die Karten oben sind Aufträge. Felder mit ★ erfüllen einen davon.');
    const t0 = map.get(key(q, r)); // würde hier etwas entstehen, das die Reise noch nicht geöffnet hat?
    for (const t of [t0].concat(t0 ? neighbours(q, r) : [])) {
      if (!t || t.opt) continue;
      const R = RBY[t.type + variantFor(t.q, t.r, t.type, t.opt, t.seed, true)];
      if (R && !can(R)) {
        // je einmal: für Entdeckungen ferner Inseln und für seltene der erreichten
        tipOnce(
          reached(R.isle) ? 'lock-rare' : 'lock',
          reached(R.isle)
            ? 'Hier entstünde etwas Seltenes. Es öffnet sich mit der ersten Etappe seiner Insel.'
            : 'Hier entstünde eine Verwandlung, die sich erst später auf deiner Reise öffnet.'
        );
        break;
      }
    }
  }
  if (!demo && !tut && queue[0] && queue[0].type === 'fluss')
    tipOnce('river', 'Neu im Beutel: der Fluss. Er wächst an Fluss und Wasser nebenan heran.');
  if (mode !== 'camp' || !camp) return;
  campMove = Math.max(campMove, score - before.score);
  if (placed === 3) tipOnce('swap', 'Passt eine Kachel nicht? „Tauschen“ holt die nächste, der Pfeil oben nimmt einen Zug zurück.');
  const st = stageNow();
  if (!campHit && goalHave(st.goal) >= st.goal[2]) {
    campHit = true;
    const first = !campDone(camp.type, camp.i);
    if (!stats.camp) stats.camp = {};
    if (!stats.camp[camp.type]) stats.camp[camp.type] = [0, 0, 0];
    stats.camp[camp.type][camp.i] = 1;
    saveStats();
    const nx = DEST[DEST.findIndex(d => d.type === camp.type) + 1];
    const won = !first
      ? 'Noch einmal geschafft'
      : camp.i === 0
        ? nx
          ? `${nx.name} erreicht · seltene Entdeckungen offen`
          : 'Seltene Entdeckungen offen'
        : camp.i === 1
          ? 'Besondere Entdeckungen offen'
          : `${destOf(camp.type).name} vollendet`;
    campNews = first ? won : '';
    celebrate('Etappe geschafft', won, 900, MODES.camp.name, '★');
    const newQuest = first && camp.i === 2 && QUEST_EXTRA.find(X => X.isle === camp.type);
    if (newQuest) {
      campNews += ` · neue Auftragsart: ${newQuest.name}`;
      celebrate('Neue Auftragsart', newQuest.text, 2600, 'Freigeschaltet', '★');
    }
    if (first && camp.type === 'wasser' && camp.i === 0) {
      campNews += ' · neue Landschaft: Fluss';
      celebrate('Neue Landschaft: Fluss', 'Ab der nächsten Insel im Beutel', 2600, 'Freigeschaltet', '≈');
    }
  }
  hud();
});
on('newGame', () => {
  campMove = 0;
  campNews = '';
});

/* ---------- Überfahrt: ein kurzer Moment zwischen Karte und Insel, der auf das nächste Ziel einstimmt. Dahinter baut sich die Insel schon auf. ---------- */
let voyageT = 0;
function voyage(type, i) {
  const box = $('voyage'),
    st = STAGES[type][i],
    sky = stageSky(st),
    S = st.night ? null : SEASONS.find(x => x.key === st.season),
    first = i === 0 && !campDone(type, 0),
    src = thumb('area', type);
  clearTimeout(voyageT);
  box.className = 'voyage ' + (st.night ? 'night' : st.season);
  $('voyageKicker').textContent = first ? 'Neues Reiseziel' : 'Die Reise geht weiter';
  $('voyageTitle').textContent = destOf(type).name;
  $('voyagePips').textContent = [0, 1, 2].map(k => (campDone(type, k) ? '●' : k === i ? '◉' : '○')).join(' ');
  $('voyageSky').textContent = `Etappe ${i + 1} · ${sky[0]} ${sky[1]}` + (S ? ` · ${S.note}` : ' · im Licht der Laternen');
  $('voyageGoal').textContent = 'Ziel: ' + goalText(st.goal);
  $('voyageArt').replaceChildren(...(src ? [Object.assign(document.createElement('img'), { src, alt: '' })] : []));
  $('journal').hidden = true;
  menu.hidden = true;
  box.hidden = false;
  sfxVoyage(type);
  let ready = false;
  const leave = () => {
    if (!ready || box.hidden) return;
    clearTimeout(voyageT);
    box.classList.add('out');
    voyageT = setTimeout(
      () => {
        box.hidden = true;
      },
      RM ? 0 : 520
    );
  };
  box.onclick = leave;
  // erst einblenden, dann die Insel dahinter aufbauen: so fällt ihr Aufbau nicht als Ruckeln auf
  voyageT = setTimeout(
    () => {
      startStage(type, i);
      ready = true;
      voyageT = setTimeout(leave, 2600);
    },
    RM ? 0 : 420
  );
}

/* Ist das Etappenziel erreicht, zeigt der Chip, was es noch zu holen gibt: den eigenen Bestwert dieser Etappe */
function campBest() {
  const best = ((stats.campBest || {})[camp.type] || [])[camp.i] || 0;
  return best > score ? ` · Bestwert ${best}` : best ? ' · neuer Bestwert' : ' · jetzt Punkte sammeln';
}
/* ---------- insularium teilen: Bild aus der laufenden Szene, Link und QR-Code ---------- */
// die Adresse, unter der das Spiel gerade läuft; außerhalb von GitHub Pages (Artifact, lokale Datei) die veröffentlichte
const GAME_URL =
    typeof location !== 'undefined' && /\.github\.io$/.test(location.hostname)
      ? location.origin + location.pathname.replace(/[^/]*$/, '')
      : 'https://konradmichalik.github.io/diorama/',
  SHARE_TEXT =
    'Probier mal insularium aus: ein ruhiges Legespiel, bei dem du Kachel für Kachel eine schwebende Insel baust und die Landschaft auf ihre Nachbarn reagiert. Läuft direkt im Browser, ohne Installation.';
const QR =
  '11111110011100101111001111111/10000010010001011100101000001/10111010100110001011001011101/10111010101011100101001011101/10111010101100001011101011101/10000010110100011100101000001/11111110101010101010101111111/00000000100100110000000000000/10111110000111100101001111100/01010001101111001111111110001/11001010100000110010010000000/01010101100100111000100011010/10010110110011110101000101100/10110100000000001001111110001/10101110001110011000100001100/00010000000100101010010100010/11011110010101000100000001100/11000001101101000111111110101/10100111010111111010001100100/10110000110010101010000100010/10011011110000000101111110111/00000000101101001000100011111/11111110011101111001101011100/10000010110001010001100010000/10111010111000100100111110111/10111010110101001011100001111/10111010101100110110011111110/10000010000100001010111101010/11111110110011100111000000100'.split(
    '/'
  );
let shareBlob = null;
/* Das Einladungsbild zeigt immer dieselbe kleine Musterinsel, nicht die laufende Partie: geteilt wird das Spiel, nicht ein Spielstand */
let inviteArt = null;
const renderInvite = plainly(function renderInvite(S) {
  if (inviteArt) return inviteArt;
  if (!pv || !thumbWorld) return null;
  const cv = pv.r.domElement,
    keepPR = pv.r.getPixelRatio(),
    keepSize = pv.r.getSize(new THREE.Vector2()),
    keepPos = pv.cam.position.clone(),
    keepAspect = pv.cam.aspect;
  const out = document.createElement('canvas');
  out.width = out.height = S;
  try {
    clearWorld(thumbWorld);
    [
      [0, 0, 'dorf', 'home', 96],
      [1, 0, 'feld', 'mill', 2301],
      [0, 1, 'wasser', 'boat', 771],
      [-1, 1, 'dorf', '#3', 4711],
      [-1, 0, 'wald', '#2', 5108],
      [0, -1, 'berg', '#3', 918],
      [1, -1, 'wiese', '#2', 1234]
    ].forEach(([q, r, type, opt, seed]) => {
      const [x, z] = pos(q, r);
      buildTile(thumbWorld, { type, opt, seed }, x, z);
    });
    flush(thumbWorld);
    pv.w.root.visible = false;
    thumbWorld.root.visible = true;
    pv.r.setPixelRatio(1);
    pv.r.setSize(S, S, false);
    pv.cam.aspect = 1;
    pv.cam.updateProjectionMatrix();
    pv.cam.position.set(7.4, 8.2, 10.6).multiplyScalar(1.22);
    pv.cam.lookAt(0, -0.55, 0);
    pv.cam.updateMatrixWorld();
    if (envMain) {
      waterMat.envMap = pv.env;
      winMat.envMap = pv.env;
    }
    pv.r.render(pv.s, pv.cam);
    out.getContext('2d').drawImage(cv, 0, 0, S, S);
    inviteArt = out;
  } catch (e) {}
  thumbWorld.root.visible = false;
  pv.w.root.visible = true;
  clearWorld(thumbWorld);
  pv.r.setPixelRatio(keepPR);
  pv.r.setSize(keepSize.x, keepSize.y, false);
  pv.cam.aspect = keepAspect;
  pv.cam.updateProjectionMatrix();
  pv.cam.position.copy(keepPos);
  pv.cam.lookAt(0, 0.12, 0);
  pv.r.render(pv.s, pv.cam);
  if (envMain) {
    waterMat.envMap = envMain;
    winMat.envMap = envMain;
  }
  return inviteArt;
});
function makeShareImage() {
  const W = 1200,
    H = 630,
    shot = document.createElement('canvas'),
    c = shot.getContext('2d'),
    font = (wt, px) => `${wt} ${px}px "Bricolage Grotesque","Avenir Next","Segoe UI",sans-serif`;
  shot.width = W;
  shot.height = H;
  const sky = c.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#5FAFD9');
  sky.addColorStop(0.7, '#CDE7F0');
  sky.addColorStop(1, '#F1F7F3');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,.82)'; // ein paar Haufenwolken unter der Insel
  for (const [x, y, r] of [
    [640, 560, 90],
    [760, 590, 120],
    [900, 570, 105],
    [1040, 600, 130],
    [1160, 560, 95],
    [560, 620, 110],
    [1210, 640, 120],
    [820, 650, 160],
    [1000, 520, 60],
    [700, 525, 55]
  ]) {
    c.beginPath();
    c.ellipse(x, y, r, r * 0.6, 0, 0, TAU);
    c.fill();
  }
  const art = renderInvite(900);
  if (art) c.drawImage(art, W - 730, H - 705, 760, 760);
  const g = c.createLinearGradient(0, 0, W * 0.6, 0);
  g.addColorStop(0, 'rgba(12,34,41,.92)');
  g.addColorStop(0.66, 'rgba(12,34,41,.62)');
  g.addColorStop(1, 'rgba(12,34,41,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  c.fillStyle = '#E9C46A';
  hexPath(c, 96, 150, 26);
  c.fill();
  c.fillStyle = '#F3EFE2';
  c.textBaseline = 'alphabetic';
  c.font = font(800, 104);
  // der Schriftzug wie im Spiel: statt der i-Punkte je eine goldene Kachel
  const word = 'ınsularıum';
  c.fillText(word, 62, 300);
  c.fillStyle = '#E9C46A';
  for (let k = 0; k < word.length; k++) {
    if (word[k] !== 'ı') continue;
    hexPath(c, 62 + c.measureText(word.slice(0, k)).width + c.measureText('ı').width / 2, 300 - 76, 15);
    c.fill();
  }
  c.fillStyle = '#D7E4E2';
  c.font = font(500, 34);
  c.fillText('Leg Kachel für Kachel', 66, 362);
  c.fillText('eine schwebende Insel.', 66, 406);
  c.fillStyle = '#E9C46A';
  c.font = font(600, 26);
  c.fillText('Jetzt im Browser spielen', 66, 506);
  c.fillStyle = '#F3EFE2';
  c.font = font(500, 24);
  c.fillText(GAME_URL.replace(/^https:\/\//, '').replace(/\/$/, ''), 66, 546);
  return shot;
}
function openShare() {
  menu.hidden = true;
  $('settings').hidden = true;
  let cvs = null;
  try {
    cvs = makeShareImage();
  } catch (e) {}
  const img = $('shareImg');
  img.hidden = !cvs;
  shareBlob = null;
  if (cvs) {
    img.src = cvs.toDataURL('image/jpeg', 0.9);
    try {
      cvs.toBlob(
        b => {
          shareBlob = b;
        },
        'image/jpeg',
        0.9
      );
    } catch (e) {}
  }
  $('shareMsg').textContent = '';
  $('shareUrl').textContent = GAME_URL.replace('https://', '');
  const box = $('shareBox');
  box.hidden = false;
  box.classList.remove('show');
  void box.offsetWidth;
  box.classList.add('show');
  $('shareGo').focus();
}
{
  /* QR-Code als SVG, einmal beim Start gezeichnet */
  const n = QR.length,
    ns = 'http://www.w3.org/2000/svg',
    svg = document.createElementNS ? document.createElementNS(ns, 'svg') : null;
  if (svg && n > 10) {
    let d = '';
    QR.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) if (row[x] === '1') d += `M${x} ${y}h1v1h-1z`;
    });
    svg.setAttribute('viewBox', `-2 -2 ${n + 4} ${n + 4}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'QR-Code zum Spiel');
    const bg = document.createElementNS(ns, 'rect'),
      p = document.createElementNS(ns, 'path');
    bg.setAttribute('x', -2);
    bg.setAttribute('y', -2);
    bg.setAttribute('width', n + 4);
    bg.setAttribute('height', n + 4);
    bg.setAttribute('rx', 2);
    bg.setAttribute('fill', '#F3EFE2');
    p.setAttribute('d', d);
    p.setAttribute('fill', '#14323B');
    svg.append(bg, p);
    $('shareQr').append(svg);
  }
}
$('shareGo').addEventListener('click', () => {
  const msg = $('shareMsg'),
    data = { title: 'insularium', text: SHARE_TEXT, url: GAME_URL };
  try {
    const file = shareBlob && typeof File === 'function' ? new File([shareBlob], 'insularium.jpg', { type: 'image/jpeg' }) : null;
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) data.files = [file];
    if (navigator.share) {
      navigator.share(data).catch(() => {});
      return;
    }
  } catch (e) {}
  try {
    navigator.clipboard.writeText(SHARE_TEXT + ' ' + GAME_URL).then(
      () => {
        msg.textContent = 'Text und Link sind kopiert.';
      },
      () => {
        msg.textContent = 'Kopieren nicht möglich. Der Link steht oben.';
      }
    );
  } catch (e) {
    msg.textContent = 'Kopieren nicht möglich. Der Link steht oben.';
  }
});
$('shareCopy').addEventListener('click', () => {
  const msg = $('shareMsg');
  try {
    navigator.clipboard.writeText(GAME_URL).then(
      () => {
        msg.textContent = 'Link kopiert.';
      },
      () => {
        msg.textContent = 'Kopieren nicht möglich. Der Link steht oben.';
      }
    );
  } catch (e) {
    msg.textContent = 'Kopieren nicht möglich. Der Link steht oben.';
  }
});
$('shareClose').addEventListener('click', () => {
  $('shareBox').hidden = true;
});
$('openShare').addEventListener('click', openShare);
$('introShare').addEventListener('click', openShare);
/* ---------- Meilensteine: zählen über alle Inseln mit und melden jede neu erreichte Stufe ---------- */
const mileTier = M => M.steps.filter(n => M.have() >= n).length;
const mileTiers = () => Object.fromEntries(MILESTONES.map(M => [M.id, mileTier(M)]));
const TIER_NAMES = ['', 'Bronze', 'Silber', 'Gold'];
function mileStats() {
  if (!stats.ms || typeof stats.ms !== 'object') stats.ms = {};
  return stats.ms;
}
// merkt sich die zuletzt gesehenen Stufen und feiert, was seither dazugekommen ist
let mileSeen = null;
on('newGame', () => {
  mileSeen = mileTiers();
  gameMiles = [];
});
let gameMiles = []; // auf dieser Insel erreichte Stufen, für die Abschlusskarte
function mileCheck() {
  if (!mileSeen) mileSeen = mileTiers();
  const out = [];
  for (const M of MILESTONES) {
    const now = mileTier(M);
    if (now <= (mileSeen[M.id] || 0)) continue;
    mileSeen[M.id] = now;
    out.push({ id: M.id, level: now, name: M.name, tier: TIER_NAMES[now], note: `${M.steps[now - 1]} ${M.unit}` });
  }
  return out;
}
on('placed', ({ before }) => {
  if (demo || tutGame) return;
  const ms = mileStats();
  ms.tiles = (ms.tiles || 0) + 1;
  ms.move = Math.max(ms.move || 0, score - before.score); // gemeldet wird am Ende der Insel, damit das Spiel ruhig bleibt
});
on('finished', () => {
  if (tutGame) return;
  const ms = mileStats();
  ms.area = Math.max(ms.area || 0, ...ORDER.map(t => largest(t)));
  if (mode === 'daily') ms.daily = (ms.daily || 0) + 1;
  ms.streak = Math.max(ms.streak || 0, stats.streak || 0);
  gameMiles = mileCheck();
});
function openMiles() {
  menu.hidden = true;
  const done = MILESTONES.reduce((n, M) => n + mileTier(M), 0),
    el = (tag, cls, text) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text !== undefined) e.textContent = text;
      return e;
    };
  $('milesLead').textContent = `${done} von ${MILESTONES.length * 3} Medaillen · gezählt wird über alle Inseln hinweg`;
  // je Errungenschaft eine Zeile mit drei Medaillen: Bronze, Silber, Gold
  $('milesList').replaceChildren(
    ...MILESTONES.map(M => {
      const row = el('div', 'medalLine' + (mileTier(M) === 3 ? ' full' : '')),
        head = el('div', 'medalHead'),
        set = el('div', 'medalSet'),
        have = M.have(),
        tier = mileTier(M),
        goal = M.steps[Math.min(tier, 2)],
        bar = el('span', 'questBar'),
        fill = el('i');
      fill.style.width = Math.min(100, (have / goal) * 100) + '%';
      bar.append(fill);
      head.append(
        el('b', '', M.name),
        el('small', '', tier === 3 ? `${have} ${M.unit}` : `${Math.min(have, goal)} von ${goal} ${M.unit}`),
        bar
      );
      M.steps.forEach((n, k) => {
        const box = el('span', 'medalItem' + (tier > k ? ' on' : ''));
        box.innerHTML = medalSvg(M.id, tier > k ? k + 1 : 0);
        box.append(el('small', '', String(n)));
        box.setAttribute('role', 'img');
        box.setAttribute('aria-label', `${TIER_NAMES[k + 1]}: ${n} ${M.unit}, ${tier > k ? 'erreicht' : 'noch offen'}`);
        set.append(box);
      });
      row.append(head, set);
      return row;
    })
  );
  // die Sammlung der Begegnungen: wen man schon getroffen hat, die anderen bleiben ein Fragezeichen
  const meets = document.createElement('div'),
    mh = document.createElement('b'),
    ml = document.createElement('div');
  meets.className = 'mile meets';
  mh.textContent = `Begegnungen · ${meetCount()} von ${Object.keys(ENCOUNTERS).length}`;
  ml.className = 'meetList';
  for (const t of Object.keys(ENCOUNTERS)) {
    const chip = document.createElement('span'),
      n = (stats.meet && stats.meet[t]) || 0;
    chip.className = n ? 'met' : '';
    chip.textContent = n ? `${ENCOUNTERS[t].name}${n > 1 ? ' ×' + n : ''}` : '?';
    chip.title = n ? TYPES[t].name : 'Noch nicht begegnet';
    ml.append(chip);
  }
  meets.append(mh, ml);
  $('milesList').append(meets);
  $('milesBox').hidden = false;
  $('milesClose').focus();
}
$('openMiles').addEventListener('click', openMiles);
$('milesClose').addEventListener('click', () => {
  $('milesBox').hidden = true;
});
/* ---------- Anzeigen oben und der Ergebnisschirm ---------- */
function renderEnd(record, animate, tripFrom) {
  const ms = (cfg().medals || []).map((v, i) => [MEDAL_NAMES[i], v]),
    mi = ms.findIndex(m => score >= m[1]),
    medal = ms[mi],
    nextM = ms
      .slice()
      .reverse()
      .find(m => score < m[1]);
  $('doneName').textContent = 'Insel ' + islandName() + ' · ' + cfg().name;
  $('doneTitle').textContent = record ? 'Neuer Bestwert' : medal ? `${medal[0]} für deine Insel` : 'Die Insel ist vollendet';
  $('doneText').textContent =
    (medal && record ? `${medal[0]} für deine Insel. ` : '') +
    (nextM ? `${nextM[0]} gibt es ab ${nextM[1]} Punkten.` : medal ? 'Mehr geht nicht: die höchste Auszeichnung.' : '') +
    (mode === 'daily' ? ` Serie: ${stats.streak} ${stats.streak === 1 ? 'Tag' : 'Tage'}.` : '');
  $('doneText').hidden = !$('doneText').textContent;
  $('dsTiles').textContent = placed;
  $('dsQuests').textContent = questsDone;
  $('dsBest').textContent = stats.bestBy[mode] || score;
  const box = $('done'),
    m = $('doneMedal');
  m.className = 'medal ' + (['gold', 'silver', 'bronze'][mi] || 'plain');
  m.setAttribute('aria-label', medal ? medal[0] : 'Ohne Auszeichnung');
  box.classList.toggle('record', !!record);
  let missed = false;
  if (mode === 'camp' && camp) {
    const st = stageNow(),
      ok2 = campHit || goalHave(st.goal) >= st.goal[2];
    $('doneTitle').textContent = ok2 ? 'Etappe geschafft' : 'Ziel verfehlt';
    if (!ok2) {
      // ein verfehltes Ziel sieht nicht wie ein Erfolg aus: stille Plakette ohne Stern, kein Glanz
      m.className = 'medal missed';
      m.setAttribute('aria-label', 'Ziel verfehlt');
    }
    missed = !ok2;
    $('doneText').hidden = true; // Ziel und Stand stehen in der Etappen-Zeile
  }
  box.classList.toggle('missed', missed);
  $('otherMode').textContent = 'Reisekarte';
  $('coach').hidden = true;
  {
    const failed = mode === 'camp' && camp && !(campHit || goalHave(stageNow().goal) >= stageNow().goal[2]);
    const journeyDone = !failed && mode === 'camp' && !nextStage();
    $('again').textContent = failed
      ? 'Noch einmal'
      : journeyDone
        ? 'Die Reise vollenden'
        : nextStage() && mode !== 'zen'
          ? 'Weiterreisen'
          : 'Neue Insel';
    $('again').dataset.go = failed || mode === 'zen' ? '' : journeyDone ? 'finale' : nextStage() ? 'next' : '';
  }
  clearInterval(countTimer);
  const out = $('doneScore'),
    tray = box.closest('.tray');
  box.classList.remove('anim', 'skip');
  tray.classList.remove('ending');
  if (!animate || RM) {
    renderActs(0);
    out.textContent = score;
    return;
  }
  /* Abschluss in drei Takten: erst gehört der Blick der Insel, dann steigt die Karte auf (Auszeichnung, Punkte),
     danach erzählen die Zeilen nacheinander von Etappe, Entdeckungen und Meilensteinen. Ein Tipp auf die Karte überspringt alles. */
  const BEAT = 1.1,
    dur = Math.min(1400, 500 + score * 1.2),
    rowsAt = BEAT + 0.45 + dur / 1000 + 0.25;
  renderActs(rowsAt);
  [...$('acts').children].forEach((row, k) => sfxStep(k, parseFloat(row.style.getPropertyValue('--d')) + 0.15));
  box.style.setProperty('--b', BEAT + 's');
  void box.offsetWidth;
  box.classList.add('anim');
  tray.classList.add('ending');
  const t0 = performance.now() + BEAT * 1000 + 450;
  out.textContent = '0';
  countTimer = setInterval(() => {
    const k = box.classList.contains('skip') ? 1 : Math.min(1, (performance.now() - t0) / dur);
    if (k < 0) return;
    out.textContent = Math.round(score * (1 - Math.pow(1 - k, 3)));
    if (k >= 1) {
      clearInterval(countTimer);
      out.classList.remove('bump');
      void out.offsetWidth;
      out.classList.add('bump');
    }
  }, 33);
  /* Statt Konfetti: über der fertigen Insel steigen ein paar warme Lichter in den Abendhimmel */
  const layer = $('cheers'),
    n = RM || missed ? 0 : medal || record ? 14 : 8; // Lichter steigen nur, wenn es etwas zu feiern gibt
  for (let k = 0; k < n; k++) {
    const p = document.createElement('i'),
      sz = 4 + Math.random() * 4;
    p.className = 'glim';
    p.style.left = 18 + Math.random() * 64 + '%';
    p.style.top = 22 + Math.random() * 18 + '%';
    p.style.width = p.style.height = sz + 'px';
    p.style.setProperty('--t', BEAT + 0.4 + Math.random() * 2.6 + 's');
    p.style.setProperty('--s', 4 + Math.random() * 2.5 + 's');
    p.style.setProperty('--x', Math.random() * 60 - 30 + 'px');
    layer.append(p);
    setTimeout(() => p.remove(), 9500 + BEAT * 1000);
  }
}
// ein Tipp auf die Abschlusskarte zeigt sofort alles
$('done').addEventListener('click', e => {
  if (!e.target.closest('button')) $('done').classList.add('skip');
});
function hud() {
  const S = seasonAt(over ? placed - 1 : placed);
  const sc = $('score');
  const zen = mode === 'zen',
    shown = zen ? tiles.length : score;
  if (sc.textContent !== String(shown)) {
    sc.textContent = shown;
    sc.classList.remove('bump');
    void sc.offsetWidth;
    sc.classList.add('bump');
  }
  $('scoreLbl').textContent = zen ? 'Kacheln' : 'Punkte';
  $('left').textContent = zen ? '∞' : Math.max(0, remaining);
  dialP = zen ? [0.02, 0.38, 0.72, 1][zenDay] : Math.max(dialP, over ? 1 : placed / Math.max(1, placed + remaining));
  document.body.dataset.mode = mode;
  $('zenBar').hidden = !zen;
  $('zenDay').textContent = ZEN_DAY[zenDay];
  $('zenDay').setAttribute('aria-label', 'Tageszeit: ' + ZEN_DAY[zenDay] + '. Tippen wechselt sie.');
  for (const k of ORDER) $('zt-' + k).setAttribute('aria-pressed', String(zen && queue[0] && queue[0].type === k));
  $('zt-wueste').hidden = !desertOpen();
  $('zt-fluss').hidden = !riverOpen();
  const sd = $('sunDot');
  sd.setAttribute('cx', (60 - 50 * Math.cos(Math.PI * dialP)).toFixed(1));
  sd.setAttribute('cy', (58 - 50 * Math.sin(Math.PI * dialP)).toFixed(1));
  sd.setAttribute('fill', dayOf(dialP) > 0.6 ? '#F28C4B' : '#FFD15C'); // zum Abend hin wird die Sonne orange, wie auf der Insel
  // Stürmische Insel: eine Sturmwolke auf dem Bogen zeigt, wann der nächste Sturm kommt, und die bedrohte Kachel wird markiert
  markStorm();
  const sp = mode === 'storm' && !over ? (placed + stormIn()) / Math.max(1, placed + remaining) : 2;
  $('stormDot').setAttribute('visibility', sp <= 1 ? 'visible' : 'hidden');
  if (sp <= 1)
    $('stormDot').setAttribute(
      'transform',
      `translate(${(60 - 50 * Math.cos(Math.PI * sp)).toFixed(1)} ${(58 - 50 * Math.sin(Math.PI * sp)).toFixed(1)})`
    );
  $('play').hidden = over;
  $('done').hidden = !over;
  if (over) $('hint').hidden = true;
  if (queue[0]) {
    $('curName').textContent = TYPES[queue[0].type].name;
    $('curRule').textContent =
      mode === 'zen'
        ? 'Frei bauen, ohne Wertung'
        : TYPES[queue[0].type].rule +
          (S && S.type === queue[0].type ? ' · jetzt doppelt' : '') +
          (S && S.key === 'winter' && queue[0].type !== 'wasser' ? ' · +5 je Eisfläche' : '');
    $('curReact').hidden = !!queue[0].opt;
    $('curReact').textContent =
      '✦ neben ' +
      REACT[queue[0].type]
        .filter(R => !R.rare && can(R))
        .map(R => TYPES[R.near].name)
        .join(' · ');
  }
  const chip = it => {
    const c = document.createElement('span');
    c.className = 'chip';
    const d = document.createElement('i');
    d.style.background = TYPES[it.type].dot;
    c.append(d, TYPES[it.type].name);
    return c;
  };
  $('after').hidden = over || queue.length < 2 || zen;
  if (queue[1]) $('swapChip').replaceChildren(chip(queue[1]));
  $('next').hidden = queue.length < 3;
  if (queue[2]) $('afterList').replaceChildren(chip(queue[2]));
  $('undo').hidden = !lastMove || demo;
  if (S !== shownSeason) {
    shownSeason = S;
    setSeason(S);
    if (S && !demo && !over && placed > 0 && placed !== toastAt) {
      toastAt = placed;
      celebrate(S.name + ' beginnt', S.note, 350, 'Jahreszeit', S.glyph);
    }
  }
  const tag = document.createElement('button');
  tag.type = 'button';
  tag.className = 'tag';
  tag.title = 'Spielart erklären';
  tag.textContent =
    mode === 'camp' && camp
      ? (st =>
          `${stageSky(st)[0]} ${goalText(st.goal)} · ${campHit ? '✓' : Math.min(goalHave(st.goal), st.goal[2]) + '/' + st.goal[2]}` +
          (campHit ? campBest() : ''))(stageNow())
      : mode === 'daily'
        ? `Insel des Tages · ${dailyRule(runBase).short}`
        : mode === 'storm'
          ? `≋ Sturm in ${stormIn()} ${stormIn() === 1 ? 'Zug' : 'Zügen'}` + (stormAt ? '' : ' · alles geschützt')
          : S
            ? `${S.glyph} ${S.name} · ${TYPES[S.type].name} ×2 · noch ${SLEN - (placed % SLEN)}`
            : cfg().name;
  const rule = gameRule();
  tag.addEventListener('click', () =>
    showInfo(
      cfg().name,
      mode === 'camp' && camp ? goalHelp(stageNow().goal) : cfg().hint || cfg().info + '. ' + HINT,
      rule
        ? [
            rule.night ? 'Diese Insel spielt bei Nacht.' : S ? `Hier ist ${S.name}: ${S.note}.` : '',
            rule.more ? `${TYPES[rule.more].name} kommt häufiger.` : ''
          ]
            .filter(Boolean)
            .join(' ')
        : S
          ? `Jetzt ist ${S.name}: ${S.note}. Noch ${SLEN - (placed % SLEN)} ${SLEN - (placed % SLEN) === 1 ? 'Kachel' : 'Kacheln'} bis zur nächsten Jahreszeit.`
          : ''
    )
  );
  $('quests').replaceChildren(
    ...(mode !== 'free' && !over && !demo ? [tag] : []),
    ...(over
      ? []
      : quests.map((qu, qi) => {
          const d = document.createElement('button'),
            t = document.createElement('span');
          d.type = 'button';
          d.className = 'quest' + (fresh.delete(qi) ? ' fresh' : '');
          t.textContent = '★ ' + qu.text;
          const pic =
            qu.kind === 'score' || questBadge(qu)
              ? Object.assign(document.createElement('span'), { className: 'qBadge', textContent: questBadge(qu) || qu.n })
              : thumb(qu.kind, qu.type)
                ? Object.assign(document.createElement('img'), { className: 'qImg', src: thumb(qu.kind, qu.type), alt: '' })
                : null;
          const col = document.createElement('span'),
            sh = document.createElement('span');
          col.className = 'qBody';
          t.className = 'qLong';
          sh.className = 'qShort';
          sh.textContent =
            qu.kind === 'area'
              ? `${TYPES[qu.type].name}-Gebiet ${qu.n}`
              : qu.kind === 'count'
                ? `${qu.n}× ${TYPES[qu.type].name}`
                : qu.kind === 'score'
                  ? 'Punkte im Zug'
                  : qu.kind === 'fill'
                    ? qu.n === 6
                      ? 'Lücke schließen'
                      : qu.n + ' Nachbarn'
                    : questBadge(qu)
                      ? QUEST_EXTRA.find(X => X.kind === qu.kind).short
                      : `Dorf, ${qu.n} Arten`;
          d.setAttribute('aria-label', 'Auftrag: ' + qu.text);
          col.append(t, sh);
          if (pic) d.append(pic);
          d.append(col);
          d.setAttribute('aria-haspopup', 'dialog');
          d.title = 'Auftrag erklären';
          d.addEventListener('click', () => showQuest(qu));
          if (qu.kind === 'area' || qu.kind === 'count') {
            if (qu.n <= 8) {
              const row = document.createElement('div');
              row.className = 'pips';
              for (let k = 0; k < qu.n; k++) {
                const pip = document.createElement('i');
                if (k < qu.p) pip.className = 'on';
                row.append(pip);
              }
              col.append(row);
            } else {
              const b = document.createElement('b');
              b.textContent = Math.min(qu.p, qu.n) + '/' + qu.n;
              col.append(b);
            }
          }
          return d;
        }))
  );
  layoutView();
}
/* ---------- Übersichten aus der Kopfzeile: ein Tipp auf die Punkte zeigt, woher sie kommen; ein Tipp auf den Kachelbogen zeigt, was noch im Beutel liegt ---------- */
on('placed', ({ before }) => {
  pts.best = Math.max(pts.best, score - before.score);
});
const PTS_KINDS = [
  { key: 'tile', name: 'Kacheln legen', color: '#6BA849' },
  { key: 'find', name: 'Verwandlungen', color: '#E9C46A' },
  { key: 'quest', name: 'Aufträge', color: '#F28C4B' },
  { key: 'gap', name: 'Lücken gefüllt', color: '#3FA0CE' },
  { key: 'meet', name: 'Begegnung', color: '#C2513E' },
  { key: 'storm', name: 'Sturm', color: '#9AA39D' }
];
const sheetEl = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};
function openScore() {
  if (demo || mode === 'zen') return;
  const C = cfg(),
    medals = (C.medals || []).map((v, i) => [MEDAL_NAMES[i], v]).reverse(), // Bronze zuerst
    have = medals.filter(m => score >= m[1]).pop(),
    next = medals.find(m => score < m[1]),
    best = stats.bestBy[mode] || 0;
  $('scoreKicker').textContent = `Insel ${islandName()} · ${C.name}`;
  $('scoreSeal').textContent = have ? have[0][0] : '';
  $('scoreSeal').className = 'sheetSeal' + (have ? ' ' + have[0].toLowerCase() : '');
  $('scoreSeal').hidden = !have;
  $('scoreTitle').textContent = `${score} Punkte`;
  $('scoreNote').textContent = next
    ? `Noch ${next[1] - score} bis ${next[0]}` + (remaining ? ` · ${remaining} ${remaining === 1 ? 'Kachel' : 'Kacheln'} übrig` : '')
    : medals.length
      ? 'Die höchste Auszeichnung ist erreicht.'
      : '';
  // Balken und Zeilen: jede Quelle mit ihrem Anteil
  const plus = PTS_KINDS.filter(K => pts[K.key] > 0),
    sum = plus.reduce((n, K) => n + pts[K.key], 0) || 1;
  $('ptsBar').replaceChildren(
    ...plus.map(K => {
      const seg = sheetEl('i');
      seg.style.flexGrow = pts[K.key];
      seg.style.background = K.color;
      return seg;
    })
  );
  $('ptsBar').setAttribute('aria-label', plus.map(K => `${K.name} ${pts[K.key]}`).join(', ') || 'Noch keine Punkte');
  $('ptsRows').replaceChildren(
    ...PTS_KINDS.filter(K => pts[K.key] !== 0 || K.key === 'tile' || K.key === 'quest').map(K => {
      const row = sheetEl('div', 'ptsRow'),
        dot = sheetEl('i', 'hexDot');
      dot.style.background = K.color;
      row.append(
        dot,
        sheetEl('span', '', K.name),
        sheetEl('b', '', (pts[K.key] > 0 ? '+' : '') + pts[K.key]),
        sheetEl('small', '', pts[K.key] > 0 ? Math.round((pts[K.key] / sum) * 100) + ' %' : '')
      );
      return row;
    })
  );
  $('medalHead').hidden = $('medalRow').hidden = !medals.length;
  $('medalRow').replaceChildren(
    ...medals.map(m => {
      const box = sheetEl('div', 'medalBox' + (score >= m[1] ? ' on' : '')),
        seal = sheetEl('span', 'sheetSeal small ' + m[0].toLowerCase(), m[0][0]);
      box.append(seal, sheetEl('b', '', m[0]), sheetEl('small', '', 'ab ' + m[1]));
      return box;
    })
  );
  const st = mode === 'camp' && camp ? stageNow() : null;
  $('scoreFoot').textContent =
    [
      pts.best ? `Bester Zug: +${pts.best}` : '',
      best ? `Bestwert hier: ${best}` : '',
      runTime >= 60 ? `Spielzeit: ${fmtTime(runTime)}` : '',
      st ? `Ziel der Etappe: ${goalText(st.goal)}` : ''
    ]
      .filter(Boolean)
      .join(' · ') || 'Lege die erste Kachel.';
  menu.hidden = true;
  $('scoreBox').hidden = false;
  $('scoreClose').focus({ preventScroll: true });
  sfxUi('tick');
}
/* Der Tageslauf als kleines Himmelsbild: Himmel in der Farbe der Stunde, die Sonne auf ihrem Bogen über der Insel, zur Nacht hin Mond und Sterne */
const SKY_AT = [
  [0, '#F3B58A', '#F9DDB8'], // Morgenrot
  [0.1, '#C9DCE4', '#F8E6CC'], // früher Morgen: das Rot verblasst, ohne grau zu werden
  [0.24, '#7FBEDF', '#CFE8F1'], // Vormittag
  [0.55, '#5FA9D6', '#BFE0EE'], // Mittag
  [0.78, '#E9925A', '#F6CF9A'], // Abendrot
  [1, '#152447', '#3A527F'] // Nacht
];
function skyBand(p, nightIsle) {
  const k = nightIsle ? 1 : Math.max(0, Math.min(1, p)),
    hi = SKY_AT.findIndex(s => s[0] >= k) || 1,
    A = SKY_AT[hi - 1],
    B = SKY_AT[hi],
    f = (k - A[0]) / (B[0] - A[0] || 1),
    blend = (a, b) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), f).getHexString(),
    top = blend(A[1], B[1]),
    low = blend(A[2], B[2]),
    night = Math.max(0, (k - 0.72) / 0.28), // ab dem Abend kommen Sterne und Mond hervor
    X = t => 30 + 260 * t,
    Y = t => 86 - 62 * Math.sin(Math.PI * t),
    sx = X(k).toFixed(1),
    sy = Y(k).toFixed(1),
    marks = [
      [0.02, 'Morgen'],
      [0.5, 'Mittag'],
      [0.72, 'Abend'],
      [0.98, 'Nacht']
    ],
    uk = nightIsle || k >= 1 ? 1 : dayOf(k),
    now = uk < 0.2 ? 0 : uk < 0.6 ? 1 : uk < 0.9 ? 2 : 3, // dieselben Grenzen wie der Text darunter
    // die Insel selbst als Miniatur: auf der Reise die Insel der Etappe, sonst die Landschaft, die am häufigsten liegt
    count = {},
    isleType =
      mode === 'camp' && camp
        ? camp.type
        : (tiles.forEach(t => MINI[t.type] && (count[t.type] = (count[t.type] || 0) + 1)),
          Object.keys(count).sort((x, y) => count[y] - count[x])[0] || 'wiese'),
    isleMini = miniIsle(isleType);
  let dots = '';
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    dots += `<circle cx="${X(t).toFixed(1)}" cy="${Y(t).toFixed(1)}" r="${t <= k ? 1.7 : 1.2}" fill="#fff" opacity="${t <= k ? 0.85 : 0.35}"/>`;
  }
  const stars = [
    [38, 16],
    [71, 30],
    [104, 12],
    [139, 26],
    [176, 10],
    [205, 30],
    [236, 15],
    [271, 28],
    [296, 12],
    [58, 44],
    [250, 44],
    [154, 44]
  ]
    .map(
      ([x, y], i) =>
        `<circle cx="${x}" cy="${y}" r="${i % 3 ? 0.9 : 1.4}" fill="#fff" opacity="${(night * (0.5 + (i % 4) * 0.15)).toFixed(2)}"/>`
    )
    .join('');
  return (
    `<svg viewBox="0 0 320 118" preserveAspectRatio="xMidYMid slice" aria-hidden="true">` +
    `<defs><linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${low}"/></linearGradient>` +
    `<radialGradient id="sunG"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".9"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient></defs>` +
    `<rect width="320" height="118" fill="url(#skyG)"/>` +
    stars +
    // zwei Wolken, die zur Nacht hin verblassen
    `<g fill="#fff" opacity="${(0.75 * (1 - night)).toFixed(2)}"><ellipse cx="78" cy="34" rx="20" ry="6"/><ellipse cx="92" cy="30" rx="12" ry="6"/><ellipse cx="238" cy="50" rx="24" ry="6"/><ellipse cx="224" cy="46" rx="12" ry="5"/></g>` +
    dots +
    // Mond am Ende des Bogens
    `<g transform="translate(${X(1)} ${Y(1) - 8})" opacity="${(0.45 + 0.55 * night).toFixed(2)}"><circle r="8" fill="#E9EDFA"/><circle cx="4" cy="-3" r="7" fill="${top}"/></g>` +
    // Sonne mit Schein; in der Nacht ist sie untergegangen
    (k < 0.97
      ? `<circle cx="${sx}" cy="${sy}" r="24" fill="url(#sunG)"/><circle cx="${sx}" cy="${sy}" r="8.5" fill="${k > 0.7 ? '#FFB45C' : '#FFD766'}"/>`
      : '') +
    // die Insel am Horizont, davor das Wolkenmeer
    isleMini.replace('<svg ', `<svg x="124" y="47" width="72" height="59.5" style="filter:brightness(${(1 - 0.45 * night).toFixed(2)})" `) +
    `<path d="M0 100q40-9 80 0t80 0 80 0 80 0v18H0z" fill="#fff" opacity="${(0.55 - 0.3 * night).toFixed(2)}"/>` +
    `<path d="M0 107q40-8 80 0t80 0 80 0 80 0v11H0z" fill="#fff" opacity="${(0.7 - 0.35 * night).toFixed(2)}"/>` +
    marks
      .map(
        ([t, name], i) =>
          `<text x="${X(t).toFixed(1)}" y="113" text-anchor="${i === 0 ? 'start' : i === 3 ? 'end' : 'middle'}" font-size="8.5" font-weight="${i === now ? 800 : 600}" fill="${night > 0.5 ? '#F3EFE2' : '#14323B'}" opacity="${i === now ? 1 : 0.55}" letter-spacing=".8">${name.toUpperCase()}</text>`
      )
      .join('') +
    '</svg>'
  );
}
function tileChip(type, count, note) {
  const box = sheetEl('div', 'bagTile'),
    src = thumb('count', type);
  if (src) box.append(Object.assign(document.createElement('img'), { src, alt: '' }));
  else {
    const dot = sheetEl('i', 'hexDot big');
    dot.style.background = TYPES[type].dot;
    box.append(dot);
  }
  box.append(sheetEl('b', '', TYPES[type].name), sheetEl('small', '', note !== undefined ? note : count + '×'));
  return box;
}
function openBag() {
  if (demo) return;
  const C = cfg(),
    zen = mode === 'zen',
    rule = gameRule(),
    S = seasonAt(placed),
    counts = {};
  for (const t of bag) counts[t] = (counts[t] || 0) + 1;
  const left = Object.keys(counts).sort((a, b) => counts[b] - counts[a] || ORDER.indexOf(a) - ORDER.indexOf(b)),
    u = over ? 1 : dayOf(dialP),
    phase = u < 0.2 ? 'Morgen' : u < 0.45 ? 'Mittag' : u < 0.6 ? 'Nachmittag' : u < 0.74 ? 'Abend' : u < 0.9 ? 'Dämmerung' : 'Nacht';
  $('bagKicker').textContent = `Insel ${islandName()} · ${C.name}`;
  $('bagTitle').textContent = zen ? 'Kacheln ohne Ende' : `${remaining} ${remaining === 1 ? 'Kachel' : 'Kacheln'} übrig`;
  $('bagNote').textContent = zen
    ? 'Du wählst selbst, was du legst.'
    : `${placed} gelegt · ${phase}` + (rule && rule.night ? ' · diese Insel liegt in der Nacht' : '');
  $('bagSky').innerHTML = skyBand(dialP, !!(rule && rule.night));
  $('bagSky').setAttribute('aria-label', `Tageslauf: ${phase}`);
  $('bagNext').replaceChildren(...queue.slice(0, 2).map((it, i) => tileChip(it.type, 0, i ? 'danach' : 'jetzt')));
  $('bagHead').hidden = $('bagGrid').hidden = zen || !left.length;
  $('bagGrid').replaceChildren(...left.map(t => tileChip(t, counts[t])));
  $('bagFoot').textContent = zen
    ? ''
    : [
        left.length
          ? 'Ist der Beutel leer, wird neu gemischt: jede Landschaft kommt wieder.'
          : 'Der Beutel wird beim nächsten Zug neu gemischt.',
        rule && rule.more ? `Hier steckt ${MORE_NAMES[rule.more] || 'eine Landschaft öfter'} im Beutel.` : '',
        S ? `${S.name}: ${S.note}.` : '',
        C.bonus ? 'Aufträge und gefüllte Lücken bringen Kacheln dazu.' : ''
      ]
        .filter(Boolean)
        .join(' ');
  menu.hidden = true;
  $('bagBox').hidden = false;
  $('bagClose').focus({ preventScroll: true });
  sfxUi('tick');
}
for (const [btn, open, box, close] of [
  ['scoreBtn', openScore, 'scoreBox', 'scoreClose'],
  ['bagBtn', openBag, 'bagBox', 'bagClose']
]) {
  $(btn).addEventListener('click', open);
  $(btn).addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      open();
    }
  });
  $(close).addEventListener('click', () => {
    $(box).hidden = true;
  });
}
/* ---------- Intro: eine Insel baut sich von selbst auf, bis man startet ---------- */
let introDark = false;
function startIntro() {
  $('introJournal').textContent = 'Reisekarte';
  $('introNext').textContent = nextText();
  $('introFree').textContent = arrived() ? 'Weiterreisen' : 'Reise beginnen';
  buildWelcome();
  // Grund zum Wiederkommen: die Insel des Tages mit ihrer Regel, ob sie heute schon gespielt ist und die Serie
  $('introDaily').hidden = !modeOpen('daily');
  $('introDaily').textContent =
    `Insel des Tages · ${dailyRule(todayNumber()).short} · ` +
    (stats.dailyDate === today() ? `heute ${stats.dailyBest} Punkte` : 'heute noch offen') +
    (stats.streak > 1 && (stats.lastDaily === today() || stats.lastDaily === dayBefore(today())) ? ` · Serie ${stats.streak} Tage` : '');
  $('introModesBtn').textContent = Object.keys(MODES).filter(modeOpen).length > 1 ? 'Freie Insel und mehr' : 'Freie Insel';
  demo = true;
  document.body.classList.add('intro-on');
  $('intro').hidden = false;
  newGame('free');
  if (!RM) demoTimer = setInterval(demoStep, 1150);
}
/* Willkommen: wer zum ersten Mal ankommt, wischt durch drei Blätter, die zeigen, was dieses Spiel ausmacht */
const WELCOME = [
  [
    'Nachbarn zählen',
    'Jede Kachel bringt Punkte für passende Nachbarn. Manche verwandeln sich dabei.',
    () =>
      '<svg viewBox="-46 -36 92 66" aria-hidden="true"><ellipse cx="0" cy="26" rx="40" ry="4" fill="rgba(20,50,59,.16)"/>' +
      miniTile('wald', -21.5, 4) +
      miniTile('dorf', 21.5, 4) +
      '<g class="wcSpark"><circle cx="0" cy="-22" r="10" fill="#E9C46A"/><path d="M0 -27v10M-5 -22h10" stroke="#14323B" stroke-width="2.2" stroke-linecap="round"/></g></svg>'
  ],
  [
    'Eine Reise über sieben Inseln',
    'Jede hat ihr eigenes Licht, ihre Musik und drei Etappen.',
    () => '<span class="wcIsles">' + miniIsle('wald') + miniIsle('feld') + miniIsle('berg') + '<i>' + miniBalloon() + '</i></span>'
  ],
  [
    'In deinem Tempo',
    'Kein Zeitdruck. Leg an, schau der Insel zu und komm wieder, wann du magst.',
    () =>
      '<svg viewBox="-46 -36 92 66" aria-hidden="true"><circle class="wcSun" cx="30" cy="-20" r="11" fill="#E9C46A"/><ellipse cx="0" cy="26" rx="22" ry="3.5" fill="rgba(20,50,59,.16)"/>' +
      miniTile('wiese', 0, 8) +
      '<path d="M0 1v-22" stroke="#14323B" stroke-width="2" stroke-linecap="round"/><path d="M1 -21l13 5-13 5z" fill="#D9573F"/></svg>'
  ]
];
let wcAt = 0;
function buildWelcome() {
  const first = !arrived(),
    track = $('wcTrack');
  $('welcome').hidden = !first;
  $('intro').classList.toggle('first', first);
  if (!first) return;
  track.innerHTML = WELCOME.map(
    ([title, text, art], k) =>
      `<section class="wcSlide" aria-label="${k + 1} von ${WELCOME.length}"><span class="wcArt">${art()}</span><b>${title}</b><small>${text}</small></section>`
  ).join('');
  $('wcDots').innerHTML = WELCOME.map(() => '<i></i>').join('');
  track.scrollLeft = 0;
  wcShow(0);
}
function wcShow(k) {
  wcAt = k;
  [...$('wcDots').children].forEach((d, i) => d.classList.toggle('on', i === k));
  [...$('wcTrack').children].forEach((sl, i) => sl.classList.toggle('on', i === k));
  $('introFree').textContent = k < WELCOME.length - 1 ? 'Weiter' : 'Reise beginnen';
}
$('wcTrack').addEventListener(
  'scroll',
  () => {
    const t = $('wcTrack'),
      k = Math.max(0, Math.min(WELCOME.length - 1, Math.round(t.scrollLeft / (t.clientWidth || 1))));
    if (k !== wcAt) wcShow(k);
  },
  { passive: true }
);
$('wcTrack').addEventListener('keydown', ev => {
  const d = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
  if (d) wcGo(wcAt + d);
});
function wcGo(k) {
  const t = $('wcTrack');
  k = Math.max(0, Math.min(WELCOME.length - 1, k));
  if (t.scrollTo) t.scrollTo({ left: k * t.clientWidth, behavior: RM ? 'auto' : 'smooth' });
  wcShow(k);
}
/* der Hauptknopf blättert weiter, bis das letzte Blatt erreicht ist; gibt true zurück, solange er nur blättert */
function welcomeStep() {
  if ($('welcome').hidden || wcAt >= WELCOME.length - 1) return false;
  wcGo(wcAt + 1);
  return true;
}
function demoStep() {
  if (!demo) return;
  if (tiles.length > 22 || remaining <= 2) {
    newGame('free');
    return;
  }
  const cells = [...frontier.values()].sort((a, b) => b.g - a.g),
    c = cells[Math.floor(Math.random() * Math.min(3, cells.length))];
  if (c) place(c.q, c.r);
}
function endIntro(m) {
  demo = false;
  clearInterval(demoTimer);
  $('intro').hidden = true;
  $('settings').hidden = true;
  document.body.classList.remove('intro-on');
  newGame(m);
  startMusic();
}
$('introDaily').addEventListener('click', () => endIntro('daily'));
/* ---------- Ton: alles wird im Browser erzeugt, es gibt keine Audiodateien ---------- */
let ac = null,
  sfxBus = null,
  musBus = null,
  pluckBus = null,
  noiseBuf = null,
  musicOn = false,
  musicTimer = 0,
  nextBar = 0,
  barNo = 0;
const SCALE = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99, 880];
const MUSVOL = 0.42;
/* iPhone: der Stummschalter schaltet Web-Audio ab, solange die Seite nicht als Wiedergabe gilt. Neuere Systeme kennen dafür eine Einstellung, ältere brauchen ein stilles Audio-Element, das mitläuft. */
let hush = null,
  unlocked = false;
function unlockAudio() {
  if (unlocked && ac && ac.state === 'running' && (musicOn || !settings.music)) return;
  if (!settings.sound && !settings.music) return;
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
  } catch (e) {}
  if (!audio()) return;
  if (ac.state !== 'running') {
    try {
      ac.resume();
    } catch (e) {}
  }
  if (unlocked) return;
  unlocked = true;
  try {
    const b = ac.createBufferSource();
    b.buffer = ac.createBuffer(1, 1, 22050);
    b.connect(ac.destination);
    b.start(0);
  } catch (e) {}
  startMusic(); // die Musik beginnt mit der ersten Berührung, also schon im Menü
  if (!navigator.audioSession && /iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document) {
    try {
      hush = new Audio(
        'data:audio/wav;base64,UklGRvQHAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YdAHAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA=='
      );
      hush.loop = true;
      hush.setAttribute('playsinline', '');
      const p = hush.play();
      if (p && p.catch) p.catch(() => {});
    } catch (e) {}
  }
}
for (const type of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(type, unlockAudio, { capture: true, passive: true });
function audio() {
  if (ac) {
    if (ac.state !== 'running' && ac.state !== 'closed') {
      try {
        ac.resume();
      } catch (e) {}
    }
    return ac;
  }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const master = ac.createGain();
    master.gain.value = 0.9;
    master.connect(ac.destination);
    sfxBus = ac.createGain();
    sfxBus.gain.value = 0.8;
    sfxBus.connect(master);
    musBus = ac.createGain();
    musBus.gain.value = 0;
    musBus.connect(master);
    const echo = ac.createDelay(1),
      fb = ac.createGain(),
      wet = ac.createGain();
    echo.delayTime.value = 0.44;
    fb.gain.value = 0.34;
    wet.gain.value = 0.5;
    echo.connect(fb);
    fb.connect(echo);
    echo.connect(wet);
    wet.connect(musBus);
    pluckBus = ac.createGain();
    pluckBus.connect(musBus);
    pluckBus.connect(echo);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
  } catch (e) {
    ac = null;
  }
  return ac;
}
function envelope(g, at, attack, peak, decay) {
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(peak, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
}
function osc(type, f, at, dur, peak, dest, glideTo, attack) {
  const o = ac.createOscillator(),
    g = ac.createGain(),
    a = attack || 0.006;
  o.type = type;
  o.frequency.setValueAtTime(f, at);
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, at + dur);
  envelope(g, at, a, peak, dur);
  o.connect(g);
  g.connect(dest);
  o.start(at);
  o.stop(at + a + dur + 0.05);
}
function noise(at, dur, peak, dest, type, f0, f1, q) {
  const src = ac.createBufferSource(),
    fl = ac.createBiquadFilter(),
    g = ac.createGain();
  src.buffer = noiseBuf;
  src.loop = true;
  fl.type = type;
  fl.frequency.setValueAtTime(f0, at);
  if (f1) fl.frequency.exponentialRampToValueAtTime(f1, at + dur);
  fl.Q.value = q || 0.8;
  envelope(g, at, 0.01, peak, dur);
  src.connect(fl);
  fl.connect(g);
  g.connect(dest);
  src.start(at);
  src.stop(at + dur + 0.1);
}
/* jede Landschaft klingt beim Aufsetzen anders */
const TEXTURE = {
  wald(t) {
    for (let k = 0; k < 3; k++) noise(t + k * 0.07, 0.07, 0.07, sfxBus, 'highpass', 3200);
  },
  feld(t) {
    noise(t, 0.28, 0.06, sfxBus, 'bandpass', 2600, 1400, 1.2);
  },
  wasser(t) {
    osc('sine', 300, t, 0.13, 0.2, sfxBus, 720);
    osc('sine', 520, t + 0.1, 0.1, 0.09, sfxBus, 940);
    noise(t, 0.16, 0.05, sfxBus, 'bandpass', 1300, 700, 1.5);
  },
  wiese(t) {
    for (const dt of [0, 0.09, 0.21]) osc('sine', 2300, t + dt, 0.06, 0.045, sfxBus, 3100);
  },
  dorf(t) {
    osc('sine', 1318.5, t, 1.0, 0.09, sfxBus);
    osc('sine', 1975.5, t, 0.55, 0.04, sfxBus);
    osc('sine', 2637, t, 0.3, 0.02, sfxBus);
  },
  berg(t) {
    noise(t, 0.5, 0.3, sfxBus, 'lowpass', 320, 90);
    osc('sine', 72, t, 0.4, 0.28, sfxBus, 40);
  },
  fluss(t) {
    osc('sine', 340, t, 0.12, 0.16, sfxBus, 620);
    noise(t, 0.34, 0.07, sfxBus, 'bandpass', 1700, 800, 1.2);
  },
  wueste(t) {
    noise(t, 0.6, 0.16, sfxBus, 'bandpass', 2400, 900);
    osc('sine', 392, t + 0.05, 0.3, 0.05, sfxBus, 330);
  }
};
function sfxPlace(type, g, bonus) {
  if (demo || !settings.sound || !audio()) return;
  const t0 = ac.currentTime + 0.02,
    land = t0 + (RM ? 0 : 0.36);
  if (!RM) noise(t0, 0.3, 0.05, sfxBus, 'bandpass', 1900, 520, 0.7);
  osc('sine', 125, land, 0.24, 0.5, sfxBus, 46, 0.004);
  noise(land, 0.09, 0.18, sfxBus, 'lowpass', 950, 220);
  TEXTURE[type](land + 0.05);
  if (type === moodKey()) {
    // die Landschaft, nach der die Insel heißt, landet etwas voller: ein warmer Grundton in der Tonart der Insel
    const f = CHORDS[0][0] * Math.pow(2, theme().semi / 12);
    osc('sine', f, land + 0.02, 1.1, 0.07, sfxBus);
    osc('sine', f * 1.5, land + 0.06, 0.8, 0.028, sfxBus);
  }
  if (g > 0) {
    const k = Math.min(SCALE.length - 1, Math.round(g / 10) + 1);
    osc('triangle', SCALE[k], land + 0.13, 0.7, 0.15, sfxBus);
    osc('sine', SCALE[k] * 2, land + 0.13, 0.4, 0.045, sfxBus);
  }
  if (bonus) [4, 6, 8, 9].forEach((n, k) => osc('triangle', SCALE[n], land + 0.42 + k * 0.1, 0.8, 0.12, sfxBus));
}
// eine Verwandlung: ein kurzes Aufglitzern, das nach oben läuft; Seltenes und Besonderes klingen voller
function sfxTurn(wait, grade, k) {
  if (demo || !settings.sound || !audio()) return;
  const t = ac.currentTime + wait,
    base = Math.min(PLUCK.length - 3, 1 + (k || 0));
  noise(t, 0.35, 0.035, sfxBus, 'bandpass', 5200, 2600, 0.8);
  [0, 1, 2].slice(0, 2 + (grade ? 1 : 0)).forEach((n, i) => {
    osc('sine', PLUCK[base + n] * 2, t + i * 0.07, 0.5, 0.05, sfxBus);
    osc('triangle', PLUCK[base + n], t + i * 0.07, 0.45, 0.04, sfxBus);
  });
  if (grade === 2) osc('sine', PLUCK[base] / 2, t, 1.1, 0.07, sfxBus);
}
function sfxUi(kind) {
  if (demo || !settings.sound || !audio()) return;
  const t = ac.currentTime + 0.01;
  if (kind === 'swap') {
    osc('triangle', 660, t, 0.08, 0.09, sfxBus);
    osc('triangle', 880, t + 0.06, 0.1, 0.08, sfxBus);
  } else if (kind === 'undo') osc('sine', 520, t, 0.2, 0.13, sfxBus, 250);
  else osc('triangle', 900, t, 0.05, 0.05, sfxBus);
}
function sfxEnd(wait, missed) {
  if (!settings.sound || !audio()) return;
  const t = ac.currentTime + (wait || 0.6);
  // Ziel verfehlt: zwei ruhige, absteigende Töne statt des aufsteigenden Schlussklangs
  if (missed) [4, 2].forEach((n, k) => osc('sine', SCALE[n], t + k * 0.32, 1.6, 0.07, sfxBus));
  else [0, 2, 4, 7].forEach((n, k) => osc('triangle', SCALE[n], t + k * 0.16, 1.8, 0.1, sfxBus));
}
// leiser Einzelton für jede Zeile der Abschlusskarte, Schritt für Schritt höher
function sfxStep(k, wait) {
  if (!settings.sound || !audio()) return;
  osc('triangle', PLUCK[Math.min(PLUCK.length - 1, 2 + k)], ac.currentTime + wait, 0.5, 0.05, sfxBus);
}

/* Hintergrundmusik: weiche Akkordflächen und einzelne gezupfte Töne mit Echo, nachts ruhiger und dunkler */
const CHORDS = [
  [130.81, 196, 246.94, 329.63],
  [110, 164.81, 196, 261.63],
  [87.31, 130.81, 164.81, 220],
  [98, 146.83, 196, 246.94]
];
const PLUCK = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
/* Jede Insel der Reise färbt dasselbe Thema anders: Reihenfolge und Lage der Akkorde, Tonvorrat, Tempo, Dichte und Klang der Zupftöne.
   order: Folge der vier Akkorde · semi: Transposition in Halbtönen · open: nur Grundton und Quinte · drone: ein liegender Klang
   pluck: Tonvorrat in Hz · count: Zupfstellen je Takt · skip: Anteil ausgelassener · steady: gleichmäßiger Takt statt freiem · run: aufsteigende Läufe
   oct: Lage der Zupftöne · lp: Helligkeit der Fläche · bell: gelegentlicher Glockenton */
const THEME0 = { order: [0, 1, 2, 3], semi: 0, pluck: PLUCK, count: 4, skip: 0.22, bar: 6, oct: 1, lp: 950 };
const THEMES = {
  // tiefer und dunkler: die Mollseite des Themas, wenige warme Töne
  wald: {
    order: [1, 2, 0, 3],
    semi: 0,
    pluck: [440, 523.25, 587.33, 659.25, 783.99, 880],
    count: 3,
    skip: 0.3,
    bar: 6.6,
    oct: 0.5,
    lp: 760
  },
  // hell und etwas schneller, mehr Zupftöne
  wiese: { order: [0, 3, 1, 2], semi: 2, pluck: PLUCK, count: 5, skip: 0.2, bar: 5.4, oct: 1, lp: 1150 },
  // wiegender Dreiertakt
  feld: {
    order: [2, 0, 3, 0],
    semi: 0,
    pluck: [523.25, 587.33, 659.25, 783.99, 880],
    count: 3,
    skip: 0.08,
    bar: 5.7,
    oct: 1,
    lp: 980,
    steady: true
  },
  // die wärmste Fassung, ab und zu eine Glocke
  dorf: { order: [0, 2, 1, 3], semi: -2, pluck: PLUCK, count: 4, skip: 0.25, bar: 6, oct: 1, lp: 900, bell: true },
  // weit und langsam: offene Quinten, viel Raum
  berg: {
    order: [3, 0, 2, 0],
    semi: -5,
    pluck: [523.25, 783.99, 1046.5, 1174.66, 1567.98],
    count: 2,
    skip: 0.15,
    bar: 7.5,
    oct: 1,
    lp: 1250,
    open: true
  },
  // fließend: perlende Läufe aufwärts
  wasser: {
    order: [2, 1, 0, 3],
    semi: 3,
    pluck: [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5],
    count: 6,
    skip: 0.1,
    bar: 6,
    oct: 1,
    lp: 1050,
    run: true
  },
  // ein liegender Klang, darüber eine Tonleiter mit fremdem Einschlag, sparsam
  wueste: {
    order: [0, 0, 0, 0],
    semi: 2,
    pluck: [523.25, 554.37, 659.25, 698.46, 783.99, 830.61, 932.33, 1046.5],
    count: 3,
    skip: 0.35,
    bar: 7,
    oct: 0.5,
    lp: 820,
    drone: true
  }
};
const theme = () => THEMES[moodKey()] || THEME0;
function playBar(t, n) {
  const TH = theme(),
    BAR = TH.bar,
    key = Math.pow(2, TH.semi / 12),
    base = CHORDS[TH.order[n % 4]],
    chord = TH.drone ? [base[0], base[0] * 1.5, base[0] * 2] : TH.open ? [base[0], base[0] * 1.5, base[0] * 2, base[0] * 3] : base,
    lp = ac.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = TH.lp - 400 * nightK;
  lp.connect(musBus);
  chord.forEach((f, k) => {
    for (const det of [-5, 6]) {
      const o = ac.createOscillator(),
        g = ac.createGain();
      o.type = k === 0 ? 'sine' : 'triangle';
      o.frequency.value = f * key;
      o.detune.value = det;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.05, t + 2.2);
      g.gain.linearRampToValueAtTime(0.035, t + BAR - 0.5);
      g.gain.linearRampToValueAtTime(0.0001, t + BAR + 1.8);
      o.connect(g);
      g.connect(lp);
      o.start(t);
      o.stop(t + BAR + 2);
    }
  });
  const count = nightK > 0.5 ? Math.max(2, TH.count - 2) : TH.count,
    start = Math.floor(Math.random() * TH.pluck.length);
  for (let k = 0; k < count; k++) {
    if (Math.random() < TH.skip) continue;
    const when = t + ((k + (TH.steady || TH.run ? 0.1 : Math.random() * 0.6)) * BAR) / count,
      note = TH.run ? TH.pluck[(start + k) % TH.pluck.length] : TH.pluck[Math.floor(Math.random() * TH.pluck.length)],
      f = note * key * TH.oct * (nightK > 0.5 ? 0.5 : 1);
    osc('sine', f, when, 1.7, 0.085, pluckBus);
    osc('triangle', f * 2, when, 0.45, 0.018, pluckBus);
  }
  if (TH.bell && n % 4 === 3 && nightK < 0.5) {
    // Dorfglocke: Grundton mit zwei leisen Obertönen, lang ausklingend
    const f = base[0] * key * 4,
      when = t + BAR * 0.5;
    osc('sine', f, when, 3.2, 0.05, pluckBus);
    osc('sine', f * 2.4, when, 1.6, 0.014, pluckBus);
    osc('sine', f * 3.01, when, 1, 0.008, pluckBus);
  }
}
/* Überfahrt: ein paar Töne aus dem Thema der nächsten Insel kündigen ihre Stimmung an */
function sfxVoyage(type) {
  const TH = THEMES[type];
  if (!TH || !musicOn || !ac || ac.state !== 'running') return;
  const key = Math.pow(2, TH.semi / 12),
    base = CHORDS[TH.order[0]],
    notes = TH.drone || TH.open ? [base[0] * 2, base[0] * 3, base[0] * 4, base[0] * 6] : base.map(f => f * 2),
    t0 = ac.currentTime + 0.5;
  notes.forEach((f, k) => {
    osc('sine', f * key, t0 + k * 0.3, 1.9, 0.07, pluckBus);
    osc('triangle', f * key * 2, t0 + k * 0.3, 0.5, 0.014, pluckBus);
  });
}
/* Abschluss der Reise: jede Insel bringt den Grundton ihres Themas mit, am Ende ruht alles auf dem Akkord des Hauptthemas */
function sfxFinale(step) {
  if (!musicOn || !ac || ac.state !== 'running') return;
  const t0 = ac.currentTime + 0.7;
  DEST.forEach((d, k) => {
    const TH = THEMES[d.type],
      f = CHORDS[TH.order[0]][0] * Math.pow(2, TH.semi / 12) * 2;
    osc('sine', f, t0 + k * step, 2.2, 0.07, pluckBus);
    osc('triangle', f * 2, t0 + k * step, 0.5, 0.014, pluckBus);
  });
  const end = t0 + DEST.length * step + 0.3;
  [...CHORDS[0], CHORDS[0][0] * 4].forEach((f, k) => {
    osc('sine', f * 2, end + k * 0.22, 3.6, 0.065, pluckBus);
    osc('triangle', f * 4, end + k * 0.22, 0.6, 0.012, pluckBus);
  });
}
/* Dorffest: drei helle Töne, kurz und leise */
function sfxFeast() {
  if (!ac || ac.state !== 'running') return;
  const t0 = ac.currentTime + 0.05;
  [659.25, 783.99, 1046.5].forEach((f, k) => osc('triangle', f, t0 + k * 0.11, 0.5, 0.04, sfxBus));
}
/* Zeitraffer: jede Kachel ein leiser Ton, die Folge steigt über die Insel hinweg an */
function sfxLapse(i, n) {
  if (!ac || ac.state !== 'running') return;
  const f = PLUCK[Math.floor((i / Math.max(1, n)) * PLUCK.length * 2) % PLUCK.length] * (i / Math.max(1, n) > 0.5 ? 1 : 0.5);
  osc('sine', f, ac.currentTime + 0.02, 0.5, 0.03, sfxBus);
}
/* Reisekarte: eine Etappe ist neu geschafft, der Ballon zieht weiter */
function sfxTrip() {
  if (!settings.sound || !audio()) return;
  const t = ac.currentTime + 0.5;
  osc('triangle', 783.99, t, 0.5, 0.06, sfxBus);
  [523.25, 659.25, 783.99, 1046.5].forEach((f, k) => osc('sine', f, t + 0.7 + k * 0.14, 0.7, 0.045, sfxBus));
}
let themeWas = null;
function scheduleMusic() {
  if (!musicOn || !ac || ac.state !== 'running') return;
  if (nextBar < ac.currentTime) nextBar = ac.currentTime + 0.1;
  if (theme() !== themeWas) {
    themeWas = theme();
    barNo = 0; // jede Insel beginnt ihr Thema mit dem ersten Akkord
  }
  while (nextBar < ac.currentTime + 1.5) {
    playBar(nextBar, barNo++);
    nextBar += theme().bar;
  }
}
function startMusic() {
  if (musicOn || !settings.music || !audio()) return;
  musicOn = true;
  musBus.gain.setTargetAtTime(MUSVOL, ac.currentTime, 1.5);
  musicTimer = setInterval(scheduleMusic, 400);
  scheduleMusic();
}
function stopMusic() {
  musicOn = false;
  clearInterval(musicTimer);
  if (ac) musBus.gain.setTargetAtTime(0, ac.currentTime, 0.4);
}
document.addEventListener('visibilitychange', () => {
  if (!ac) return;
  if (document.hidden) {
    ac.suspend();
    if (hush) hush.pause();
  } else if (settings.music || settings.sound) {
    ac.resume();
    if (hush) {
      const p = hush.play();
      if (p && p.catch) p.catch(() => {});
    }
  }
});

/* ---------- Geräuschkulisse: wer nah an die Insel heranfährt, hört leise, was dort liegt. Wind in den Bäumen, Wasser, Wiese, Berg, nachts Grillen. ---------- */
const amb = { on: false, bus: null, layers: {}, next: 0, mix: {}, close: 0, birdAt: 0, cricketAt: 0, lapAt: 0, dropAt: 0 };
const AMB_LAYERS = {
  // Filter, Mittenfrequenz, Güte, Grundpegel, Tempo und Tiefe des langsamen An- und Abschwellens
  wald: ['bandpass', 1100, 0.6, 0.34, 0.13, 0.8],
  wiese: ['highpass', 3800, 0.5, 0.16, 0.21, 0.5],
  feld: ['bandpass', 2600, 0.9, 0.16, 0.17, 0.8],
  // Wasser hat fast kein Dauerrauschen (das klänge wie ein Lüfter): es lebt von einzelnen Wellen und Glucksern, siehe stepAmbience
  wasser: ['lowpass', 420, 0.5, 0.07, 0.19, 0.9],
  berg: ['bandpass', 330, 0.8, 0.36, 0.07, 0.85],
  wueste: ['bandpass', 520, 0.5, 0.28, 0.05, 0.85]
};
function ambStart() {
  if (amb.on || !audio() || !sfxBus) return;
  amb.on = true;
  amb.bus = ac.createGain();
  amb.bus.gain.value = 0;
  amb.bus.connect(sfxBus);
  for (const key in AMB_LAYERS) {
    const [type, f, q, , rate, depth] = AMB_LAYERS[key],
      src = ac.createBufferSource(),
      fl = ac.createBiquadFilter(),
      swell = ac.createGain(),
      g = ac.createGain(),
      lfo = ac.createOscillator(),
      lg = ac.createGain();
    src.buffer = noiseBuf;
    src.loop = true;
    src.playbackRate.value = 0.9 + Math.random() * 0.2; // jede Schicht läuft leicht versetzt, damit sie nicht gleich klingen
    fl.type = type;
    fl.frequency.value = f;
    fl.Q.value = q;
    swell.gain.value = 1 - depth / 2;
    lfo.frequency.value = rate;
    lg.gain.value = depth / 2;
    lfo.connect(lg);
    lg.connect(swell.gain);
    // ein zweites, langsameres Schwellen mit krummem Tempo: so kommen Böen und Pausen statt eines gleichmäßigen Rauschens
    const gust = ac.createGain(),
      lfo2 = ac.createOscillator(),
      lg2 = ac.createGain();
    gust.gain.value = 0.55;
    lfo2.frequency.value = rate * 0.37 + 0.011;
    lg2.gain.value = 0.45;
    lfo2.connect(lg2);
    lg2.connect(gust.gain);
    lfo2.start();
    g.gain.value = 0;
    src.connect(fl);
    fl.connect(swell);
    swell.connect(gust);
    gust.connect(g);
    g.connect(amb.bus);
    src.start();
    lfo.start();
    amb.layers[key] = g;
  }
}
/* Regen: ein weiches, breites Rauschen, das in Lautstärke und Klangfarbe ständig leicht schwankt, dazu vereinzelte runde Tropfen.
   Kurze, helle Rauschstöße klängen wie Knistern, ein gleichförmiges schmales Rauschen wie ein Lüfter. */
const rainSnd = { on: false, g: null, lp: null, dropAt: 0 };
function stepRainSound(k, now) {
  if (!ac || ac.state !== 'running' || !sfxBus) return;
  if (!rainSnd.on) {
    if (k < 0.1) return;
    const src = ac.createBufferSource(),
      hp = ac.createBiquadFilter(),
      lp = ac.createBiquadFilter(),
      g = ac.createGain();
    src.buffer = noiseBuf;
    src.loop = true;
    hp.type = 'highpass';
    hp.frequency.value = 420;
    hp.Q.value = 0.3;
    lp.type = 'lowpass';
    lp.frequency.value = 3200;
    lp.Q.value = 0.2;
    g.gain.value = 0;
    src.connect(hp);
    hp.connect(lp);
    lp.connect(g);
    g.connect(sfxBus);
    src.start();
    Object.assign(rainSnd, { on: true, g, lp });
  }
  const at = ac.currentTime;
  rainSnd.g.gain.setTargetAtTime(k < 0.1 ? 0 : 0.05 * k * (0.8 + Math.random() * 0.4), at, 0.6);
  rainSnd.lp.frequency.setTargetAtTime(2400 + Math.random() * 1800, at, 0.8);
  if (k > 0.3 && now > rainSnd.dropAt) {
    rainSnd.dropAt = now + 0.25 + Math.random() * 0.9;
    const f = 700 + Math.random() * 900;
    osc('sine', f, at + 0.02 + Math.random() * 0.2, 0.06, 0.035 * k, sfxBus, f * 1.7, 0.004);
  }
}
/* Welche Landschaften liegen um den Blickpunkt, und wie nah ist die Kamera? Zwei- bis dreimal je Sekunde reicht. */
function stepAmbience(now) {
  if (now < amb.next) return;
  amb.next = now + 0.35;
  const want = settings.sound && !demo && !document.hidden && tiles.length > 0;
  stepRainSound(want ? wx.rain : 0, now);
  if (!want) {
    if (amb.on) amb.bus.gain.setTargetAtTime(0, ac.currentTime, 0.3);
    return;
  }
  if (!ac || ac.state !== 'running') return; // erst nach der ersten Berührung gibt es Ton
  ambStart();
  if (!amb.on) return;
  const dist = camera.position.distanceTo(controls.target),
    far = Math.max(controls.minDistance + 4, isle.need * 0.95),
    close = Math.max(0, Math.min(1, (far - dist) / (far - controls.minDistance - 1.5))),
    mix = { wald: 0, wiese: 0, feld: 0, wasser: 0, berg: 0, wueste: 0, dorf: 0 };
  let sum = 0;
  // Was vorn liegt, klingt lauter als das, was hinter der Inselmitte liegt: beim Drehen ändert sich die Mischung
  let cdx = camera.position.x - controls.target.x,
    cdz = camera.position.z - controls.target.z;
  const cl = Math.hypot(cdx, cdz) || 1,
    reach = 2.2 + dist * 0.28;
  cdx /= cl;
  cdz /= cl;
  for (const t of tiles) {
    const [x, z] = pos(t.q, t.r),
      ox = x - controls.target.x,
      oz = z - controls.target.z,
      near = Math.max(0, 1 - Math.hypot(ox, oz) / (reach * 1.6)),
      front = Math.max(0, Math.min(1, 0.5 + (ox * cdx + oz * cdz) / reach)),
      w = near * (0.12 + front * front),
      key = t.type === 'fluss' ? 'wasser' : t.type;
    mix[key] += w;
    sum += w;
  }
  if (isWinter()) {
    // gefrorenes Wasser rauscht und gluckst nicht
    sum = sum - mix.wasser < 1e-6 ? 0 : sum - mix.wasser;
    mix.wasser = 0;
  }
  amb.close = close;
  amb.mix = mix;
  const at = ac.currentTime,
    night = nightK > 0.55;
  amb.bus.gain.setTargetAtTime(close * close * 0.42, at, 0.5);
  for (const key in amb.layers) {
    const share = sum ? mix[key] / sum : 0;
    amb.layers[key].gain.setTargetAtTime(share * AMB_LAYERS[key][3] * (night && key !== 'wasser' ? 0.6 : 1), at, 0.6);
  }
  if (close < 0.25 || !sum) return;
  // einzelne Stimmen: Vögel am Tag über Wald und Wiese, Grillen in der Nacht über Wiese und Feld
  const green = (mix.wald + mix.wiese * 0.6) / sum,
    open = (mix.wiese + mix.feld) / sum;
  if (!night && green > 0.2 && now > amb.birdAt) {
    amb.birdAt = now + 2.5 + Math.random() * 7 * (1.2 - green);
    const f = 2400 + Math.random() * 1800,
      n = 2 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++)
      osc(
        'sine',
        f * (1 + (k % 2) * 0.12),
        at + 0.05 + k * (0.09 + Math.random() * 0.04),
        0.09,
        0.05 * close * green,
        amb.bus,
        f * 1.25,
        0.012
      );
  }
  // Wasser: eine Welle läuft an und verebbt, dazwischen ein leises Glucksen
  const wet = mix.wasser / sum;
  if (wet > 0.12 && now > amb.lapAt) {
    amb.lapAt = now + 1.6 + Math.random() * 2.6;
    const src = ac.createBufferSource(),
      fl = ac.createBiquadFilter(),
      g = ac.createGain(),
      dur = 0.9 + Math.random() * 0.7,
      peak = 0.5 * wet * (0.6 + Math.random() * 0.4);
    src.buffer = noiseBuf;
    src.loop = true;
    src.playbackRate.value = 0.6 + Math.random() * 0.3;
    fl.type = 'bandpass';
    fl.Q.value = 0.9;
    fl.frequency.setValueAtTime(500, at);
    fl.frequency.exponentialRampToValueAtTime(1500, at + dur * 0.35); // die Welle läuft auf: heller
    fl.frequency.exponentialRampToValueAtTime(600, at + dur); // und zieht sich zurück
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(fl);
    fl.connect(g);
    g.connect(amb.bus);
    src.start(at);
    src.stop(at + dur + 0.1);
  }
  if (wet > 0.12 && now > amb.dropAt) {
    amb.dropAt = now + 0.7 + Math.random() * 2.4;
    const n = 1 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++) {
      const f = 380 + Math.random() * 420;
      osc('sine', f, at + 0.04 + k * (0.07 + Math.random() * 0.08), 0.07, 0.16 * wet, amb.bus, f * 1.9, 0.004);
    }
  }
  if (night && open > 0.15 && now > amb.cricketAt) {
    amb.cricketAt = now + 0.9 + Math.random() * 1.6;
    for (let k = 0; k < 5; k++) osc('sine', 4300, at + 0.03 + k * 0.045, 0.03, 0.1 * close * open, amb.bus, 0, 0.004);
  }
}
/* ---------- Eingabe ---------- */
const ray = new THREE.Raycaster(),
  ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
  hit = new THREE.Vector3(),
  ndc = new THREE.Vector2();
function cellAt(ev) {
  const b = canvas.getBoundingClientRect();
  ndc.set(((ev.clientX - b.left) / b.width) * 2 - 1, -((ev.clientY - b.top) / b.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  if (!ray.ray.intersectPlane(ground, hit)) return null;
  const fr = hit.z / (1.5 * R),
    fq = hit.x / (1.732 * R) - fr / 2,
    fs = -fq - fr;
  let q = Math.round(fq),
    r = Math.round(fr);
  const s = Math.round(fs);
  const dq = Math.abs(q - fq),
    dr = Math.abs(r - fr),
    ds = Math.abs(s - fs);
  if (dq > dr && dq > ds) q = -r - s;
  else if (dr > ds) r = -q - s;
  return frontier.get(key(q, r)) || null;
}
/* Verlorene Finger: geht ein Loslassen unterwegs verloren (auf dem iPhone etwa bei einer Systemgeste), hält die Kamerasteuerung
   den Finger weiter für aufgelegt und deutet danach jede Bewegung als Zwei-Finger-Zoom. Deshalb wird aufgeräumt, sobald
   kein Finger mehr auf dem Bild liegt, und noch einmal, bevor ein erster Finger neu aufsetzt. */
const touchIds = new Set();
function dropTouches() {
  for (const id of touchIds) canvas.dispatchEvent(new PointerEvent('pointercancel', { pointerId: id, pointerType: 'touch' }));
  touchIds.clear();
}
addEventListener(
  'pointerdown',
  ev => {
    if (ev.pointerType !== 'touch' || ev.target !== canvas) return;
    if (ev.isPrimary) dropTouches();
    touchIds.add(ev.pointerId);
  },
  { capture: true }
);
for (const type of ['touchend', 'touchcancel'])
  addEventListener(
    type,
    ev => {
      if (!ev.touches.length) dropTouches();
    },
    { capture: true, passive: true }
  );
addEventListener('blur', dropTouches);
document.addEventListener('visibilitychange', dropTouches);
let down = null;
canvas.addEventListener('pointerdown', ev => {
  down = { x: ev.clientX, y: ev.clientY, t: performance.now() };
  if (!demo) startMusic();
});
canvas.addEventListener('pointermove', ev => {
  if (ev.pointerType !== 'mouse' || ev.buttons) return;
  kb = -1;
  hover = cellAt(ev);
  canvas.style.cursor = hover ? 'pointer' : 'grab';
});
canvas.addEventListener('pointerleave', () => {
  hover = null;
});
canvas.addEventListener('pointerup', ev => {
  if (!down) return;
  const moved = Math.hypot(ev.clientX - down.x, ev.clientY - down.y),
    dt = performance.now() - down.t;
  down = null;
  if (moved > 8 || dt > 500) return;
  if (meetTap(ev)) return;
  const c = cellAt(ev);
  if (c) place(c.q, c.r);
});
canvas.addEventListener(
  'wheel',
  () => {
    autoDist = false;
  },
  { passive: true }
);
canvas.addEventListener(
  'touchstart',
  ev => {
    if (ev.touches.length > 1) autoDist = false;
  },
  { passive: true }
);
canvas.addEventListener('keydown', ev => {
  if (ev.key === 'g' && meetGreet()) return; // G wie grüßen: die Begegnung ohne Zeiger
  const cells = kbCells();
  if (!cells.length) return;
  if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') kb = (kb + 1) % cells.length;
  else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') kb = (kb - 1 + cells.length) % cells.length;
  else if ((ev.key === 'Enter' || ev.key === ' ') && kb >= 0) {
    ev.preventDefault();
    place(cells[kb].q, cells[kb].r);
    return;
  } else return;
  ev.preventDefault();
  const around = [
    ...new Set(
      neighbours(cells[kb].q, cells[kb].r)
        .filter(Boolean)
        .map(t => TYPES[t.type].name)
    )
  ];
  $('say').textContent = `Feld ${kb + 1} von ${cells.length}, ${cells[kb].g} Punkte, neben ${around.join(', ') || 'nichts'}.`;
});
addEventListener('keydown', ev => {
  if (ev.key === 'Escape') {
    menu.hidden = true;
    $('settings').hidden = true;
    $('questInfo').hidden = true;
    $('journal').hidden = true;
    $('milesBox').hidden = true;
    $('questsBox').hidden = true;
    $('scoreBox').hidden = true;
    $('bagBox').hidden = true;
    $('modesBox').hidden = true;
    $('shareBox').hidden = true;
    $('aboutBox').hidden = true;
    $('bestsBox').hidden = true;
    if (!$('card').hidden) $('card').hidden = true;
    else if (photo) exitPhoto();
    else if (calm) exitCalm();
  }
  if (ev.shiftKey && (ev.key === 'D' || ev.key === 'd') && !(ev.target && ev.target.tagName === 'TEXTAREA')) {
    settings.fps = !settings.fps;
    applySettings();
  }
});
/* ---------- Menü ---------- */
const menu = $('menu');
function menuInfo() {
  $('menuAgainInfo').textContent = cfg().name;
  $('journeyLbl').textContent = journeyLabel();
  $('openPhoto').hidden = !stats.games || demo;
  $('openMiles').hidden = !stats.games;
  // eine Gruppe ohne sichtbaren Eintrag verschwindet samt Überschrift
  for (const group of menu.querySelectorAll('.menuGroup')) group.hidden = ![...group.querySelectorAll('button')].some(b => !b.hidden);
  $('menuModes').querySelector('span').textContent =
    Object.keys(MODES).filter(modeOpen).length > 1 ? 'Freie Insel und mehr' : 'Freie Insel';
  $('statsText').textContent =
    `${stats.games} ${stats.games === 1 ? 'Insel' : 'Inseln'} gebaut · ${stats.quests} ${stats.quests === 1 ? 'Auftrag' : 'Aufträge'} erfüllt` +
    (stats.streak ? ` · Tagesserie ${stats.streak}` : '');
}
$('menuBtn').addEventListener('click', () => {
  menu.hidden = !menu.hidden;
  if (!menu.hidden) menuInfo();
});
canvas.addEventListener('pointerdown', () => {
  menu.hidden = true;
});
/* ---------- Knöpfe der Ablage und des Ergebnisschirms ---------- */
/* Zen: Landschaft und Tageszeit frei wählen */
$('zenTypes').replaceChildren(
  ...ORDER.map(k => {
    const b = document.createElement('button'),
      d = document.createElement('i');
    b.id = 'zt-' + k;
    b.className = 'zt';
    b.setAttribute('aria-pressed', 'false');
    d.style.background = TYPES[k].dot;
    b.append(d, TYPES[k].name);
    b.addEventListener('click', () => {
      if (mode !== 'zen') return;
      zenType = k;
      queue = [newItem(k)];
      refreshFrontier();
      hud();
      showPreview(queue[0]);
      sfxUi('tick');
    });
    return b;
  })
);
$('zenDay').addEventListener('click', () => {
  zenDay = (zenDay + 1) % 4;
  hud();
  sfxUi('tick');
});
$('undo').addEventListener('click', undo);
$('swap').addEventListener('click', swap);
$('again').addEventListener('click', () =>
  $('again').dataset.go === 'next' ? goNext() : $('again').dataset.go === 'finale' ? openFinale() : newGame(mode)
);
$('introFree').addEventListener('click', () => {
  if (!welcomeStep()) goNext();
});
$('qiClose').addEventListener('click', () => {
  $('questInfo').hidden = true;
});
/* ---------- Einstellungen ---------- */
const openSettings = () => {
  menu.hidden = true;
  $('settings').hidden = false;
};
$('introSettings').addEventListener('click', openSettings);
$('openSettings').addEventListener('click', openSettings);
$('settingsClose').addEventListener('click', () => {
  $('settings').hidden = true;
});
for (const [id, k] of [
  ['setSound', 'sound'],
  ['setMusic', 'music'],
  ['setNumbers', 'numbers'],
  ['setBig', 'big'],
  ['setSpin', 'spin'],
  ['setWeather', 'weather'],
  ['setBlur', 'tilt'],
  ['setCap', 'cap30'],
  ['setFps', 'fps']
])
  $(id).addEventListener('click', () => {
    settings[k] = !settings[k];
    applySettings();
    if (k === 'music' && settings.music) startMusic();
    if (k === 'numbers' && tiles.length) refreshFrontier();
    sfxUi('tick');
  });
for (const q of ['auto', 'ultra', 'high', 'mid', 'low', 'min'])
  $('q-' + q).addEventListener('click', () => {
    settings.quality = q;
    if (q === 'auto') {
      settings.autoLevel = -1;
      appliedQuality = null;
    }
    applySettings();
  });
let resetArmed = 0;
$('resetStats').addEventListener('click', ev => {
  const b = ev.currentTarget;
  if (performance.now() - resetArmed > 3000) {
    resetArmed = performance.now();
    b.textContent = 'Wirklich?';
    setTimeout(() => {
      if (b.textContent === 'Wirklich?') b.textContent = 'Löschen';
    }, 3000);
    return;
  }
  Object.assign(stats, { best: 0, games: 0, quests: 0, dailyDate: '', dailyBest: 0, streak: 0, lastDaily: '', bestBy: {} });
  saveStats();
  try {
    localStorage.removeItem('diorama-best');
  } catch (e) {}
  resetArmed = 0;
  b.textContent = 'Gelöscht';
});

/* Jeder Dialog bekommt oben rechts dasselbe Schließen-Zeichen; es löst den Knopf in der Fußzeile aus, damit beide Wege dasselbe tun */
for (const [box, btn] of [
  ['journal', 'jrClose'],
  ['milesBox', 'milesClose'],
  ['scoreBox', 'scoreClose'],
  ['bagBox', 'bagClose'],
  ['questsBox', 'questsClose'],
  ['modesBox', 'mbClose'],
  ['questInfo', 'qiClose'],
  ['settings', 'settingsClose'],
  ['aboutBox', 'aboutClose'],
  ['bestsBox', 'bestsClose']
]) {
  const x = document.createElement('button');
  x.type = 'button';
  x.className = 'xClose';
  x.setAttribute('aria-label', 'Schließen');
  x.innerHTML =
    '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  x.addEventListener('click', () => $(btn).click());
  $(box).prepend(x);
}
/* ---------- Spielstand sichern: der Fortschritt liegt nur im Browser, also lässt er sich als Datei mitnehmen ---------- */
const BACKUP_KEYS = ['diorama-stats', 'diorama-settings'];
const saveNote = text => {
  $('saveNote').textContent = text;
};
// Der Browser darf lokale Daten sonst nach einiger Zeit verwerfen; gefragt wird erst, wenn es etwas zu verlieren gibt.
async function keepStorage() {
  try {
    if (!navigator.storage || !navigator.storage.persist) return false;
    return (await navigator.storage.persisted()) || (await navigator.storage.persist());
  } catch (e) {
    return false;
  }
}
async function storageNote() {
  if (textBackup()) $('saveOut').textContent = 'Als Text sichern';
  const safe = await keepStorage();
  const home = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  saveNote(
    safe || home
      ? 'Reise, Entdeckungen und Inseln liegen in diesem Browser. Eine Datei schützt sie beim Gerätewechsel.'
      : 'Reise, Entdeckungen und Inseln liegen nur in diesem Browser und können nach längerer Pause verloren gehen. Sichere sie als Datei oder leg das Spiel auf den Home-Bildschirm.'
  );
}
// In der eingebetteten Ansicht (ohne Versionskennung) sind Dateien gesperrt; dort geht der Spielstand als Text hin und her
const textBackup = () => VERSION === 'dev';
function backupData() {
  const data = { app: 'insularium', format: 1, saved: new Date().toISOString(), store: {} };
  for (const k of BACKUP_KEYS) {
    try {
      const v = localStorage.getItem(k);
      if (v) data.store[k] = JSON.parse(v);
    } catch (e) {}
  }
  return data;
}
function readBackup(text) {
  let data = null;
  try {
    data = JSON.parse(text);
  } catch (e) {}
  const s = data && (data.app === 'insularium' || data.app === 'diorama') && data.store && data.store['diorama-stats'];
  return s && typeof s === 'object' && !Array.isArray(s) ? data : null;
}
$('saveOut').addEventListener('click', async () => {
  if (textBackup()) {
    const box = $('saveText');
    box.value = JSON.stringify(backupData());
    box.hidden = false;
    box.select();
    let copied = false;
    try {
      await navigator.clipboard.writeText(box.value);
      copied = true;
    } catch (e) {}
    saveNote(
      (copied ? 'Text kopiert. ' : 'Markiere den Text und kopiere ihn. ') + 'Bewahre ihn auf, die Bilder der Inseln sind nicht enthalten.'
    );
    return;
  }
  const name = `insularium-spielstand-${today()}.json`;
  const blob = new Blob([JSON.stringify(backupData())], { type: 'application/json' });
  try {
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'insularium Spielstand' });
      saveNote('Spielstand geteilt. Leg die Datei an einem sicheren Ort ab.');
      return;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  saveNote(`Gesichert als ${name}.`);
});
let pendingBackup = null;
$('saveIn').addEventListener('click', () => {
  if (pendingBackup) {
    // zweiter Tipp: der gelesene Stand ersetzt den jetzigen
    try {
      for (const k of BACKUP_KEYS) if (pendingBackup.store[k]) localStorage.setItem(k, JSON.stringify(pendingBackup.store[k]));
      localStorage.removeItem('diorama-resume');
    } catch (e) {
      saveNote('Der Spielstand ließ sich nicht speichern.');
      return;
    }
    location.reload();
    return;
  }
  if (textBackup()) {
    const box = $('saveText');
    if (box.hidden || !box.value.trim()) {
      box.value = '';
      box.hidden = false;
      box.focus();
      $('saveIn').textContent = 'Einlesen';
      saveNote('Füge den gesicherten Text ein und tippe auf Einlesen.');
      return;
    }
    offerBackup(readBackup(box.value));
    return;
  }
  $('saveFile').click();
});
$('saveFile').addEventListener('change', async ev => {
  const file = ev.target.files && ev.target.files[0];
  ev.target.value = '';
  if (!file) return;
  offerBackup(readBackup(await file.text()));
});
// zeigt, was gefunden wurde; der nächste Tipp auf den Knopf ersetzt den Spielstand
function offerBackup(data) {
  if (!data) {
    saveNote('Das ist keine insularium-Sicherung.');
    return;
  }
  const s = data.store['diorama-stats'];
  pendingBackup = data;
  $('saveIn').textContent = 'Jetzt ersetzen';
  saveNote(
    `Gefunden: ${Object.keys(s.found || {}).length} Entdeckungen, ${s.games || 0} Inseln, gesichert am ${String(data.saved || '').slice(0, 10)}. Der jetzige Spielstand wird ersetzt.`
  );
  setTimeout(() => {
    pendingBackup = null;
    $('saveIn').textContent = 'Wiederherstellen';
  }, 8000);
}
$('openSettings').addEventListener('click', storageNote);
$('introSettings').addEventListener('click', storageNote);
// nach der ersten fertigen Insel gibt es etwas zu verlieren
on('finished', () => {
  keepStorage();
});
/* ---------- Debug-Panel: misst jedes Bild, zeigt den Verlauf und führt ein Protokoll zum Kopieren ---------- */
const DN = 180;
const dbg = {
  ft: new Float32Array(DN),
  js: new Float32Array(DN),
  i: 0,
  n: 0,
  win: [],
  winJs: 0,
  winT: 0,
  log: [],
  events: [],
  long: 0,
  start: performance.now(),
  tick: 0,
  calls: 0,
  tris: 0,
  gpu: ''
};
try {
  const gl = renderer.getContext(),
    ext = gl.getExtension('WEBGL_debug_renderer_info');
  dbg.gpu = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || '');
} catch (e) {}
const dbgTime = () => {
  const s = Math.round((performance.now() - dbg.start) / 1000);
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
};
function dbgEvent(text) {
  dbg.events.push(dbgTime() + '  ' + text);
  if (dbg.events.length > 40) dbg.events.shift();
}
const pct = (sorted, p) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] : 0);
const tierLabel = () => (TIERS[quality.level] ? TIERS[quality.level].name : '?') + (settings.quality === 'auto' ? ' (Auto)' : '');
function dbgFrame(ms, jsMs) {
  dbg.ft[dbg.i] = ms;
  dbg.js[dbg.i] = jsMs;
  dbg.i = (dbg.i + 1) % DN;
  dbg.n = Math.min(DN, dbg.n + 1);
  if (ms > 50) dbg.long++;
  dbg.win.push(ms);
  dbg.winJs += jsMs;
  dbg.winT += ms;
  if (dbg.winT >= 5000) {
    const w = dbg.win.sort((a, b) => a - b);
    dbg.log.push({
      t: dbgTime(),
      fps: Math.round((1000 * w.length) / dbg.winT),
      p95: Math.round(pct(w, 0.95)),
      max: Math.round(w[w.length - 1]),
      js: +(dbg.winJs / w.length).toFixed(1),
      tier: tierLabel(),
      tiles: tiles.length,
      calls: dbg.calls,
      tris: dbg.tris,
      focus: document.hasFocus()
    });
    if (dbg.log.length > 120) dbg.log.shift();
    dbg.win = [];
    dbg.winJs = 0;
    dbg.winT = 0;
  }
  if (settings.fps && dbg.tick++ % 12 === 0) dbgDraw();
}
function dbgStats() {
  const a = Array.from(dbg.ft.subarray(0, dbg.n)).sort((x, y) => x - y),
    sum = a.reduce((x, y) => x + y, 0);
  let js = 0;
  for (let k = 0; k < dbg.n; k++) js += dbg.js[k];
  return {
    fps: a.length ? (1000 * a.length) / sum : 0,
    med: pct(a, 0.5),
    p95: pct(a, 0.95),
    low: a.length ? 1000 / pct(a, 0.99) : 0,
    js: dbg.n ? js / dbg.n : 0
  };
}
function dbgDraw() {
  const st = dbgStats(),
    t = TIERS[quality.level],
    f = v => v.toFixed(1).replace('.', ',');
  $('dbgFps').textContent = Math.round(st.fps);
  $('dbgText').textContent = [
    'Bildzeit    ' + f(st.med) + ' ms (95 %: ' + f(st.p95) + ')',
    'Tiefpunkt   ' + Math.round(st.low) + ' Bilder/s (1 %)',
    'Rechenzeit  ' + f(st.js) + ' ms je Bild',
    'Ruckler     ' + dbg.long + ' über 50 ms',
    'Aufrufe     ' + dbg.calls + ' · ' + Math.round(dbg.tris / 1000) + ' Tsd. Dreiecke',
    'Stufe       ' + tierLabel() + (settings.cap30 ? ' · 30er-Grenze' : ''),
    'Auflösung   ' + canvas.width + '×' + canvas.height + ' · ×' + renderer.getPixelRatio().toFixed(2).replace('.', ','),
    'Schatten    ' +
      (t && t.shadow ? sun.shadow.mapSize.x + (t.live ? ', laufend' : ', fest') : 'aus') +
      (settings.tilt ? ' · Unschärfe an' : ''),
    'Kacheln     ' + tiles.length + (document.hasFocus() ? '' : ' · ohne Fokus, halbe Rate')
  ].join('\n');
  const cv = $('dbgGraph'),
    c = cv.getContext && cv.getContext('2d');
  if (!c) return;
  const w = cv.width,
    h = cv.height,
    top = 50,
    bw = w / DN;
  c.clearRect(0, 0, w, h);
  for (let k = 0; k < dbg.n; k++) {
    const idx = (dbg.i - dbg.n + k + DN) % DN,
      ms = dbg.ft[idx],
      y = Math.min(h, (ms / top) * h),
      x = (DN - dbg.n + k) * bw;
    c.fillStyle = ms > 34 ? '#F2765A' : ms > 20 ? '#F2C94C' : '#7FD08A';
    c.fillRect(x, h - y, Math.max(1, bw - 0.5), y);
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.fillRect(x, h - Math.min(h, (dbg.js[idx] / top) * h), Math.max(1, bw - 0.5), 1.5);
  }
  c.fillStyle = 'rgba(255,255,255,0.35)';
  for (const ms of [16.7, 33.3]) c.fillRect(0, h - (ms / top) * h, w, 1);
}
function dbgReport() {
  const st = dbgStats(),
    L = [];
  L.push('insularium Leistungsprotokoll, Laufzeit ' + dbgTime());
  L.push('Grafikkarte: ' + (dbg.gpu || 'unbekannt'));
  L.push(
    'Bildschirm: ' +
      screen.width +
      '×' +
      screen.height +
      ', Seite ' +
      Math.round(document.body.getBoundingClientRect().height) +
      ' hoch' +
      (navigator.standalone ? ', Home-Screen-App' : '') +
      ', Fenster ' +
      innerHeight +
      ', Wurzel ' +
      document.documentElement.clientHeight
  );
  L.push(
    'Fenster: ' +
      innerWidth +
      '×' +
      innerHeight +
      ', Gerätefaktor ' +
      devicePixelRatio +
      ', Zeichenfläche ' +
      canvas.width +
      '×' +
      canvas.height +
      (small ? ', kleine/Touch-Geräteklasse' : '')
  );
  L.push(
    'Einstellungen: Stufe ' +
      tierLabel() +
      ', 30er-Grenze ' +
      (settings.cap30 ? 'an' : 'aus') +
      ', Unschärfe ' +
      (settings.tilt ? 'an' : 'aus') +
      ', Drehung ' +
      (settings.spin ? 'an' : 'aus')
  );
  L.push(
    'Letzte ' +
      dbg.n +
      ' Bilder: ' +
      Math.round(st.fps) +
      ' Bilder/s, Bildzeit Median ' +
      st.med.toFixed(1) +
      ' ms, 95 % ' +
      st.p95.toFixed(1) +
      ' ms, schwächstes 1 % ' +
      Math.round(st.low) +
      ' Bilder/s, Rechenzeit ' +
      st.js.toFixed(1) +
      ' ms'
  );
  L.push('Ruckler über 50 ms seit Start: ' + dbg.long + ' · Zeichenaufrufe ' + dbg.calls + ', Dreiecke ' + dbg.tris);
  L.push(
    '',
    'Verlauf in 5-Sekunden-Schritten',
    'Zeit | Bilder/s | 95 % ms | max ms | Rechenzeit ms | Stufe | Kacheln | Aufrufe | Dreiecke | Fokus'
  );
  for (const e of dbg.log) L.push([e.t, e.fps, e.p95, e.max, e.js, e.tier, e.tiles, e.calls, e.tris, e.focus ? 'ja' : 'nein'].join(' | '));
  L.push('', 'Ereignisse');
  for (const e of dbg.events) L.push(e);
  L.push('', navigator.userAgent);
  return L.join('\n');
}
$('dbgCopy').addEventListener('click', () => {
  const out = $('dbgOut'),
    text = dbgReport(),
    btn = $('dbgCopy');
  out.value = text;
  out.hidden = false;
  out.focus && out.focus();
  out.select && out.select();
  const done = ok => {
    btn.textContent = ok ? 'Kopiert' : 'Markiert, bitte kopieren';
    setTimeout(() => {
      btn.textContent = 'Protokoll kopieren';
    }, 2500);
  };
  try {
    navigator.clipboard.writeText(text).then(
      () => done(true),
      () => done(false)
    );
  } catch (e) {
    done(false);
  }
});
$('dbgClose').addEventListener('click', () => {
  settings.fps = false;
  applySettings();
});
/* ---------- Tiefenunschärfe (Stufe Ultra): das Bild wird in eine Textur gezeichnet und nach Abstand zur Schärfeebene weichgezeichnet ---------- */
const dof = {
  on: false,
  rt: null,
  size: '',
  mat: null,
  quad: null,
  scene: new THREE.Scene(),
  cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
};
function dofSet(on) {
  dof.on = on && renderer.capabilities.isWebGL2;
  // die durchscheinenden Randfelder schreiben dann ihre Tiefe mit, sonst würden sie mit dem Wolkenmeer dahinter unscharf
  for (const m of [MARK.n, MARK.b, MARK.s, MARK.o, markLine]) {
    m.depthWrite = dof.on;
    m.needsUpdate = true;
  }
  if (!dof.on && dof.rt) {
    dof.rt.dispose();
    dof.rt = null;
    dof.size = '';
  }
}
function dofTarget() {
  const s = renderer.getDrawingBufferSize(new THREE.Vector2()),
    id = s.x + 'x' + s.y;
  if (dof.rt && dof.size === id) return;
  if (dof.rt) dof.rt.dispose();
  dof.size = id;
  // bei sehr dichter Auflösung glättet die Pixelzahl schon selbst: dann genügt die halbe Kantenglättung
  dof.rt = new THREE.WebGLRenderTarget(s.x, s.y, {
    samples: renderer.getPixelRatio() > 2 ? 2 : 4,
    depthTexture: new THREE.DepthTexture(s.x, s.y)
  });
  // Die Textur soll genau die Werte tragen, die sonst auf dem Bildschirm landen (sRGB, gemischt wie dort):
  // so sieht Durchscheinendes in Ultra aus wie in allen anderen Stufen. three schreibt nur für so gekennzeichnete Ziele sRGB.
  dof.rt.isXRRenderTarget = true;
  dof.rt.texture.encoding = THREE.sRGBEncoding;
  dof.rt.texture.internalFormat = 'RGBA8';
  if (!dof.mat) {
    dof.mat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      uniforms: {
        tColor: { value: null },
        tDepth: { value: null },
        uNear: { value: 0.1 },
        uFar: { value: 100 },
        uFocus: { value: 10 },
        uRange: { value: 3 },
        uMax: { value: 6 },
        uPx: { value: new THREE.Vector2() }
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        #include <packing>
        uniform sampler2D tColor; uniform sampler2D tDepth;
        uniform float uNear, uFar, uFocus, uRange, uMax; uniform vec2 uPx; varying vec2 vUv;
        float coc(vec2 uv){
          float z = -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, uNear, uFar);
          return clamp((abs(z - uFocus) - uRange * 0.55) / uRange, 0.0, 1.0);
        }
        void main(){
          float c0 = coc(vUv);
          vec4 sum = texture2D(tColor, vUv); float w = 1.0;
          // Proben auf einer Spirale: 14, wo das Bild unscharf ist, 5 in scharfen Flächen (dort zählt nur, ob Unscharfes hereinragt).
          // Scharfe Nachbarn bluten nicht in unscharfe Flächen und umgekehrt nur so weit, wie sie selbst unscharf sind.
          int taps = c0 > 0.03 ? 14 : 5;
          for (int i = 1; i <= 14; i++) {
            if (i > taps) break;
            float f = float(i), r = sqrt(f / float(taps)), a = f * 2.39996;
            vec2 uv = vUv + vec2(cos(a), sin(a)) * r * uPx * uMax * max(c0, 0.1);
            float ci = coc(uv), wi = mix(ci, 1.0, c0) * step(0.001, max(c0, ci));
            sum += texture2D(tColor, uv) * wi; w += wi;
          }
          gl_FragColor = sum / w;
        }`
    });
    dof.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), dof.mat);
    dof.quad.frustumCulled = false;
    dof.scene.add(dof.quad);
  }
  dof.mat.uniforms.tColor.value = dof.rt.texture;
  dof.mat.uniforms.tDepth.value = dof.rt.depthTexture;
  dof.mat.uniforms.uPx.value.set(1 / s.x, 1 / s.y);
}
/* zeichnet ein Bild: mit Tiefenunschärfe, wenn die Stufe sie hat, sonst direkt */
function drawScene() {
  if (!dof.on || photo) {
    renderer.render(scene, camera);
    return;
  }
  dofTarget();
  const u = dof.mat.uniforms,
    dist = camera.position.distanceTo(controls.target);
  u.uNear.value = camera.near;
  u.uFar.value = camera.far;
  u.uFocus.value = dist;
  u.uRange.value = Math.max(1.6, dist * 0.42); // nah dran wirkt die Insel wie ein Modell: schmale Schärfe
  u.uMax.value = (renderer.getPixelRatio() * viewH) / 190;
  renderer.setRenderTarget(dof.rt);
  renderer.render(scene, camera);
  dof.calls = renderer.info.render.calls;
  dof.tris = renderer.info.render.triangles;
  renderer.setRenderTarget(null);
  renderer.render(dof.scene, dof.cam);
}
/* ---------- Grafikstufen ---------- */
const TIERS = [
  {
    key: 'min',
    name: 'Minimal',
    lod: 0,
    ratio: 1,
    shadow: 0,
    soft: false,
    live: false,
    extras: false,
    info: 'Ohne Schatten, ohne Wolkenmeer und Schwebeteilchen, einfache Auflösung.'
  },
  {
    key: 'low',
    name: 'Niedrig',
    lod: 0,
    ratio: 1,
    shadow: 1024,
    soft: false,
    live: false,
    extras: true,
    info: 'Einfache, feste Schatten in einfacher Auflösung. Wolken werfen keine Schatten.'
  },
  {
    key: 'mid',
    name: 'Mittel',
    lod: 1,
    ratio: 1.5,
    shadow: 2048,
    soft: true,
    live: false,
    extras: true,
    info: 'Weiche, feste Schatten und schärferes Bild. Wolken werfen keine Schatten.'
  },
  {
    key: 'high',
    name: 'Hoch',
    lod: 1,
    ratio: 2,
    shadow: 4096,
    soft: true,
    live: true,
    extras: true,
    info: 'Volle Auflösung, feine Schatten, Wolkenschatten wandern flüssig mit.'
  },
  {
    // nur von Hand wählbar: Auto geht nie über „Hoch“ hinaus
    key: 'ultra',
    name: 'Ultra',
    lod: 2,
    ratio: 2.5,
    shadow: 4096,
    soft: true,
    live: true,
    extras: true,
    dof: true,
    lush: true,
    info: 'Für starke Geräte: echte Tiefenunschärfe, rundere Formen, dichteres Gras und Blumen. Die Auflösung regelt sich nach, wenn es ruckelt.'
  }
];
/* Detailstufen der häufigsten Formen: Baumkronen und Büsche, Nadelbäume, Steine. Die Geometrie wird getauscht, die Kacheln bleiben, wie sie sind. */
const LOD_GEO = {
  blob: [jitter(new THREE.SphereGeometry(1, 6, 4), 0.12, 4), G_.blob, jitter(new THREE.SphereGeometry(1, 12, 8), 0.12, 4)],
  cone: [new THREE.ConeGeometry(1, 1, 5, 1), G_.cone, new THREE.ConeGeometry(1, 1, 12, 1)],
  rock: [jitter(new THREE.IcosahedronGeometry(0.1, 0), 0.035, 5), G_.rock, G_.rock]
};
function setLod(k) {
  for (const key in LOD_GEO) MAIN.L[key].im.geometry = LOD_GEO[key][k];
}
const quality = { lush: false, ratio: 1, level: -1, buf: [], skip: 0, live: false, locked: false, trial: null };
function setShadow(size) {
  if (sun.shadow.mapSize.x === size && sun.shadow.map) return;
  sun.shadow.mapSize.set(size, size);
  if (sun.shadow.map) {
    sun.shadow.map.dispose();
    sun.shadow.map = null;
  }
}
function setLevel(l) {
  if (l === quality.level) {
    showTier();
    return;
  } // ein umgelegter Schalter in den Einstellungen baut nicht die ganze Grafik neu auf
  const t = TIERS[l],
    type = t.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  let recompile = false;
  quality.level = l;
  quality.ratio = t.ratio;
  quality.live = t.live;
  setLod(t.lod);
  const lushNow = !!t.lush;
  if (lushNow !== quality.lush) {
    quality.lush = lushNow;
    if (tiles.length) rebuildAll(); // dichteres Gras und Blumen gehören zur Kachel: einmal neu aufbauen
  }
  dofSet(!!t.dof);
  quality.skip = 60;
  quality.buf.length = 0;
  if (sun.castShadow !== t.shadow > 0) {
    sun.castShadow = t.shadow > 0;
    recompile = true;
  }
  if (renderer.shadowMap.type !== type) {
    renderer.shadowMap.type = type;
    recompile = true;
  }
  if (t.shadow) setShadow(small ? Math.min(2048, t.shadow) : t.shadow);
  for (const c of clouds) c.g.castShadow = t.live;
  if (fillLight.visible !== t.extras) {
    fillLight.visible = t.extras;
    recompile = true;
  }
  sea.visible = t.extras;
  motes.visible = t.extras;
  if (recompile)
    scene.traverse(o => {
      if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true;
    });
  renderer.shadowMap.needsUpdate = true;
  resize();
  showTier();
  dbgEvent('Stufe ' + tierLabel() + (quality.trial ? ', Probelauf' : ''));
}
function showTier() {
  const t = TIERS[quality.level];
  if (!t) return;
  $('tierInfo').textContent = (settings.quality === 'auto' ? `Auto, aktuell ${t.name}. ` : '') + t.info;
}
/* Auto stuft nur herunter, wenn es wirklich hilft: bringt eine Stufe keinen Gewinn, bremst etwas anderes und sie wird zurückgenommen. Die gefundene Stufe wird gemerkt. */
/* Ultra regelt nur die Auflösung nach: hält das Gerät die Bildrate nicht, wird das Bild in zwei Schritten gröber gerechnet, alles andere bleibt */
function watchUltra(dt) {
  if (!document.hasFocus() || document.hidden || quality.skip-- > 0) {
    quality.buf.length = 0;
    return;
  }
  quality.buf.push(dt);
  if (quality.buf.length < 120) return;
  const avg = quality.buf.sort((a, b) => a - b)[60];
  quality.buf.length = 0;
  if (avg > (settings.cap30 ? 0.04 : 0.021) && quality.ratio > 1.5) {
    quality.ratio -= 0.5;
    quality.skip = 60;
    resize();
    dbgEvent('Ultra: Auflösung auf ' + quality.ratio);
  }
}
function watchQuality(dt) {
  if (settings.quality === 'ultra' && !demo) return watchUltra(dt);
  if (settings.quality !== 'auto' || quality.locked || demo) return;
  if (!document.hasFocus() || document.hidden) {
    quality.buf.length = 0;
    return;
  } // gedrosselte Fenster sagen nichts über das Gerät
  if (quality.skip > 0) {
    quality.skip--;
    return;
  } // nach einem Stufenwechsel übersetzt die Grafikkarte neu: diese Hänger nicht mitmessen
  quality.buf.push(dt);
  if (quality.buf.length < 120) return;
  /* Der Median zählt: einzelne Hänger behebt keine niedrigere Stufe */
  const avg = quality.buf.sort((a, b) => a - b)[60],
    limit = settings.cap30 ? 0.04 : 0.021;
  quality.buf.length = 0;
  if (quality.trial) {
    if (avg > quality.trial.avg * 0.85) {
      setLevel(quality.trial.level);
      quality.locked = true;
    }
    quality.trial = null;
    rememberAuto();
    return;
  }
  if (avg > limit && quality.level > 0) {
    quality.trial = { level: quality.level, avg };
    setLevel(quality.level - 1);
  }
}
let lastDraw = 0;
function rememberAuto() {
  settings.autoLevel = quality.level;
  try {
    localStorage.setItem('diorama-settings', JSON.stringify(settings));
  } catch (e) {}
}
let appliedQuality = null;
function applySettings() {
  if (settings.music) {
    if (ac) startMusic();
  } else stopMusic();
  document.body.classList.toggle('no-numbers', !settings.numbers);
  document.body.classList.toggle('tilt', !!settings.tilt);
  document.body.classList.toggle('big', !!settings.big);
  if (!demo && !over) controls.autoRotate = settings.spin && !RM;
  if (settings.quality !== appliedQuality) {
    // nur wenn die Grafikstufe selbst gewählt wurde, nicht bei jedem anderen Schalter
    appliedQuality = settings.quality;
    quality.locked = false;
    quality.trial = null;
    const fixed = TIERS.findIndex(t => t.key === settings.quality),
      remembered = settings.autoLevel >= 0 && settings.autoLevel <= 3 ? Math.min(small ? 2 : 3, settings.autoLevel + 1) : small ? 2 : 3; // jede Sitzung probiert eine Stufe höher
    setLevel(fixed >= 0 ? fixed : remembered);
  }
  $('dbg').hidden = !settings.fps;
  if (!settings.fps) $('dbgOut').hidden = true;
  for (const [id, k] of [
    ['setSound', 'sound'],
    ['setMusic', 'music'],
    ['setNumbers', 'numbers'],
    ['setBig', 'big'],
    ['setSpin', 'spin'],
    ['setWeather', 'weather'],
    ['setBlur', 'tilt'],
    ['setCap', 'cap30'],
    ['setFps', 'fps']
  ])
    $(id).setAttribute('aria-checked', String(!!settings[k]));
  for (const q of ['auto', 'ultra', 'high', 'mid', 'low', 'min']) $('q-' + q).setAttribute('aria-pressed', String(settings.quality === q));
  try {
    localStorage.setItem('diorama-settings', JSON.stringify(settings));
  } catch (e) {}
}
/* ---------- Fenstergröße, Ausrichtung und Anordnung der Anzeigen ---------- */
let sized = '',
  viewW = 0, // Größe der Zeichenfläche in CSS-Pixeln: einmal gelesen, damit die Bildschleife das Layout nicht befragt
  viewH = 0;
function resize() {
  const w = (viewW = canvas.clientWidth),
    h = (viewH = canvas.clientHeight),
    pr = Math.min(quality.ratio, window.devicePixelRatio || 1),
    id = w + 'x' + h + '@' + pr;
  if (id !== sized) {
    sized = id;
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
  } // das Telefon meldet beim Scrollen und Drehen oft dieselbe Größe mehrfach
  camera.aspect = w / h;
  camera.fov = w < h ? 40 : 28;
  camera.updateProjectionMatrix();
  layoutView();
  if (tiles.length) measure();
}
/* Die Ablage verdeckt den unteren Rand: das Bild so verschieben, dass die Insel in der freien Fläche sitzt */
function layoutView() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    tr = document.querySelector('.tray'),
    th = +tr.offsetHeight || 150;
  if (!(w > 0 && h > 0)) return;
  const flat = w > h && h <= 520;
  if (!demo && !flat && isle.room !== 1) {
    isle.room = 1;
    if (tiles.length) measure();
  }
  if (photo || document.body.classList.contains('calm')) {
    camera.clearViewOffset();
    return;
  } // im Fotomodus, beim Zuschauen und im Zeitraffer sitzt die Insel in der Bildmitte
  const r = tr.getBoundingClientRect ? tr.getBoundingClientRect() : null;
  if (demo) {
    /* Intro: Schriftzug oben, Knöpfe unten, die Insel schwebt frei dazwischen; im flachen Querformat steht beides links */
    const top = document.querySelector('.introTop'),
      acts = document.querySelector('.introActs'),
      a = top && top.offsetHeight ? top.getBoundingClientRect().bottom : h * 0.2,
      b = acts && acts.offsetHeight ? acts.getBoundingClientRect().top : h * 0.7;
    const room = flat ? 1 : Math.max(0.3, Math.min(1, (b - a) / h));
    if (flat) camera.setViewOffset(w, h, -Math.round(w * 0.22), 0, w, h);
    else camera.setViewOffset(w, h, 0, Math.round(h / 2 - (a + b) / 2), w, h);
    if (room !== isle.room) {
      isle.room = room; // die Insel rückt so weit weg, dass sie zwischen Schriftzug und Knöpfe passt
      if (tiles.length) measure();
    }
  } else if (flat && r && r.left > w * 0.4) {
    /* Querformat am Telefon: links die Aufträge, rechts die Ablage. Die Insel sitzt mittig in der freien Fläche dazwischen
       und rückt so weit weg, dass sie in deren Breite passt. */
    const qs = document.querySelector('.quests'),
      qr = qs && qs.offsetHeight ? qs.getBoundingClientRect() : null,
      left = qr ? qr.right + 6 : 0,
      right = r.left - 6,
      room = Math.max(0.5, Math.min(1, (right - left) / h));
    camera.setViewOffset(w, h, Math.round(w / 2 - (left + right) / 2), -8, w, h);
    if (room !== isle.room) {
      isle.room = room;
      if (tiles.length) measure();
    }
  } else {
    if (!demo && isle.room !== 1) {
      isle.room = 1;
      if (tiles.length) measure();
    }
    /* Hochformat: Aufträge stehen über der Insel, die Ablage darunter; die Insel sitzt in der Mitte der freien Fläche dazwischen */
    const qs = document.querySelector('.quests'),
      qr = qs && qs.offsetHeight ? qs.getBoundingClientRect() : null,
      top = qr && qr.width > w * 0.6 ? qr.bottom : 70,
      bottom = r && r.top > h * 0.4 ? r.top : h - th - 14;
    camera.setViewOffset(w, h, 0, Math.round(h / 2 - (top + bottom) / 2), w, h);
    const de = document.documentElement;
    if (de && de.style) de.style.setProperty('--tray-h', Math.max(0, Math.round(h - bottom)) + 'px'); // so hoch steht die Ablage: Erfolgsmeldungen setzen darüber auf
  }
}
/* Home-Screen-App auf iPhone und iPad: die Wurzel bekommt volle Bildschirmhöhe (siehe Stilregel html.alone), danach neu vermessen */
if (navigator.standalone === true) {
  document.documentElement.classList.add('alone');
  for (const ms of [0, 300, 1200])
    setTimeout(() => {
      try {
        resize();
      } catch (e) {}
    }, ms);
}
addEventListener('resize', resize);
on('newGame', () => setTimeout(layoutView, 60));
/* iPhone und iPad vergrößern die Seite bei Spreizgeste und Doppelklick: hier unerwünscht, gezoomt wird die Insel */
for (const type of ['gesturestart', 'gesturechange', 'dblclick'])
  document.addEventListener(type, ev => ev.preventDefault(), { passive: false });
addEventListener('orientationchange', () => setTimeout(resize, 250));
if (window.visualViewport) visualViewport.addEventListener('resize', resize);
/* ---------- Bildschleife ---------- */
function bounce(p) {
  const n = 7.5625,
    d = 2.75;
  if (p < 1 / d) return n * p * p;
  if (p < 2 / d) return n * (p -= 1.5 / d) * p + 0.75;
  if (p < 2.5 / d) return n * (p -= 2.25 / d) * p + 0.9375;
  return n * (p -= 2.625 / d) * p + 0.984375;
}
const clock = new THREE.Clock(),
  tmp = new THREE.Vector3();
let T = 0,
  lastSel = null,
  fc2 = 0;
const soft = { x: 0, z: 0, r: 1.6 };
let woke = true,
  lastActive = 0,
  owed = 0; // Zeit der Bilder, die nicht gezeichnet wurden
for (const type of ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchstart'])
  addEventListener(
    type,
    () => {
      woke = true;
    },
    { passive: true, capture: true }
  );
on('placed', () => {
  woke = true;
});
function frame() {
  const f0 = performance.now(),
    raw = clock.getDelta(),
    now = f0 / 1000;
  if (raw < 1) watchQuality(raw); // auch sehr langsame Geräte zählen, nur Pausen des Fensters nicht
  /* Akku: ruht das Spiel einige Sekunden, genügen 30 Bilder; jede Berührung weckt es sofort.
     Ohne Fokus (etwa in einem Fenster neben dem Chat) reicht jedes zweite Bild.
     Ein Bild, das nicht gezeichnet wird, rechnet auch nichts: seine Zeit bekommt das nächste. */
  if (woke || anims.length || lookBusy) {
    lastActive = now;
    woke = false;
  }
  owed += Math.min(0.05, raw);
  const rest = now - lastActive,
    gap = rest > 6 || settings.cap30 ? 0.031 : 0;
  // Spielzeit: zählt nur während einer laufenden Insel, bei sichtbarer Seite und solange in den letzten anderthalb Minuten etwas geschah
  if (!demo && !over && !calm && tiles.length && !document.hidden && rest < 90) {
    const add = Math.min(1, raw);
    runTime += add;
    stats.time = (stats.time || 0) + add;
    if (!stats.timeSince) stats.timeSince = new Date().toISOString().slice(0, 10);
  }
  if (!((document.hasFocus() || fc2++ & 1) && now - lastDraw > gap) && bootFrames < 0) {
    requestAnimationFrame(frame);
    return;
  }
  const dt = Math.min(0.1, owed),
    ease = f => (RM ? 1 : 1 - Math.pow(1 - f, dt * 60)); // Nachziehen je Zeit, nicht je Bild: gleich schnell bei 30, 60 und 120 Bildern
  owed = 0;
  T += RM ? 0 : dt;

  /* fallende Kacheln */
  for (const a of anims) {
    if (a.tear) {
      stepTear(a, now);
      continue;
    }
    const pending = a.lapse !== undefined && now < a.t0, // Zeitraffer: die Kachel ist noch nicht an der Reihe
      k = Math.max(0, Math.min(1, (now - a.t0) / 0.62)),
      dy = pending ? 500 : (a.h || 1.7) * (1 - bounce(k));
    if (a.lapse !== undefined && !pending && !a.shown) lapseShow(a);
    a.g.position.y = dy;
    a.wg.position.y = dy;
    for (const rg of a.ranges) {
      const arr = rg.p.im.instanceMatrix.array;
      arr.set(rg.base, rg.s * 16);
      if (dy) for (let i = 0, n = rg.base.length / 16; i < n; i++) arr[(rg.s + i) * 16 + 13] += dy;
      rg.p.touch(rg.s, rg.s + rg.base.length / 16);
    }
    a.done = k >= 1;
  }
  if (anims.length) anims = anims.filter(a => !a.done);
  stepMovers(T);
  stepMeet(T);
  if (demo && nightK > 0.45 !== introDark) $('intro').classList.toggle('dark', (introDark = nightK > 0.45)); // Schrift auf dem Himmel: nachts hell
  stepFish();
  stepCalm(now);
  stepWinter(T);
  flush(MAIN);

  /* Tageszeit folgt dem Stapel */
  if (!over) {
    const rule = gameRule();
    dayMax = rule && rule.night ? ZEN_U[3] : Math.max(dayMax, dayOf(placed / Math.max(1, placed + remaining))); // auch auf der Reise und in jeder Jahreszeit vergeht der Tag
  }
  stepLook(dt);
  const target = calm ? calmDay() : photo && photoDay !== null ? ZEN_U[photoDay] : over ? 1 : mode === 'zen' ? ZEN_U[zenDay] : dayMax,
    dayMoving = Math.abs(target - uDay) > 0.002;
  uDay += (target - uDay) * (RM ? 1 : Math.min(1, dt * 0.7));
  /* Schatten nur neu berechnen, wenn sich etwas Sichtbares ändert, sonst in jedem dritten Bild */
  fc++;
  // beim Zuschauen wandert die Sonne ständig, aber langsam: dort genügt jedes dritte Bild
  if (anims.length || (dayMoving && (calm !== 'watch' || fc % 3 === 0)) || (quality.live && fc & 1) || fc % 30 === 0)
    renderer.shadowMap.needsUpdate = true; // Wolken ziehen langsam: jedes zweite Bild genügt
  stepWeather(dt);
  stepVisitors(dt);
  stepFeasts(now);
  stepGlitter();
  stepStorm(dt);
  stepMood(dt);
  applyDay(uDay);
  sun.position.x += isle.c.x;
  sun.position.z += isle.c.z;
  sun.target.position.set(isle.c.x, 0, isle.c.z);
  sun.target.updateMatrixWorld();
  windU.value = T;
  flowU.value = T;
  updateAtmosphere();

  /* Kamera folgt der wachsenden Insel */
  tmp.copy(isle.c).sub(controls.target).multiplyScalar(ease(0.06));
  controls.target.add(tmp);
  camera.position.add(tmp);
  if (autoDist) {
    tmp.copy(camera.position).sub(controls.target);
    const d = tmp.length(),
      nd = d + (isle.need - d) * ease(0.05);
    camera.position.copy(controls.target).add(tmp.multiplyScalar(nd / d));
  }
  controls.maxDistance = isle.need * 1.6;
  controls.autoRotateSpeed = 0.5 * dt * 60; // die Drehung hängt an der Zeit, nicht an der Bildrate
  controls.update();
  /* der Dunst beginnt immer erst hinter der Insel, sonst färbt er sie beim Herauszoomen himmelblau */
  const fogAt = Math.max(26, camera.position.distanceTo(controls.target) + isle.ext + 4);
  if (Math.abs(fogAt - scene.fog.near) > 0.05 || Math.abs(scene.fog.far - fogAt - 44 * moodNow.haze) > 0.2) {
    scene.fog.near = fogAt;
    scene.fog.far = fogAt + 44 * moodNow.haze;
  }

  /* Markierungen */
  const sel = over ? null : selected();
  if (sel !== lastSel) {
    if (lastSel && lastSel.mark) lastSel.mark.material = lastSel.best ? MARK.b : MARK.n;
    if (sel && sel.mark) sel.mark.material = MARK.s;
    lastSel = sel;
  }
  const pulse = 0.5 + 0.5 * Math.sin(T * 3);
  MARK.b.opacity = 0.5 + pulse * 0.22;
  for (let i = 0; i < labels.length; i++) {
    const l = labels[i];
    if (l.el.hidden) continue;
    pv3.set(l.x, 0.06, l.z).project(camera);
    const sx = Math.round((pv3.x * 0.5 + 0.5) * viewW * 10) / 10,
      sy = Math.round((-pv3.y * 0.5 + 0.5) * viewH * 10) / 10,
      vis = pv3.z < 1 ? 'visible' : 'hidden';
    // ob Wolke oder Landschaft davorstehen, ändert sich langsam: reihum genügt jedes vierte Bild
    if (l.op === undefined || (fc + i) % 4 === 0) l.hid = behindCloud(l.x, 0.06, l.z) || behindLand(l.x, 0.06, l.z);
    const op = l.hid ? '0' : '';
    if (sx !== l.sx || sy !== l.sy) {
      l.sx = sx;
      l.sy = sy;
      l.el.style.transform = `translate(${sx}px,${sy}px) translate(-50%,-50%)`; // steht die Kamera still, entsteht nicht einmal die Zeichenkette
    }
    if (vis !== l.vis) {
      l.vis = vis;
      l.el.style.visibility = vis;
    }
    if (op !== l.op) {
      l.op = op;
      l.el.style.opacity = op;
    } // steht die Kamera still, wird nichts angefasst
  }

  waterTex.offset.set(T * 0.018, T * 0.011);
  for (const b of animated.blades) b.rotation.z = -T * 0.9;
  for (const o of animated.homes) {
    o.b.position.y = Math.sin(T * 0.8 + o.ph) * 0.02;
    o.b.rotation.z = Math.sin(T * 0.5 + o.ph) * 0.025;
  }
  if (!isWinter())
    for (const o of animated.boats) {
      // im Winter liegen die Boote fest im Eis
      o.b.position.y = -0.1 + Math.sin(T * 1.6 + o.ph) * 0.006;
      o.b.rotation.z = Math.sin(T * 1.1 + o.ph) * 0.04;
    }
  for (const s of smoke) {
    const p = (T * 0.14 + s.ph) % 1;
    s.m.position.set(
      s.base.x + Math.sin(p * 5 + s.ph * 9) * 0.05 + p * 0.14,
      s.base.y + p * 0.65,
      s.base.z + Math.cos(p * 4 + s.ph) * 0.04
    );
    s.m.scale.setScalar((0.02 + p * 0.07) * (1 + 0.7 * wx.snow)); // wenn es schneit, wird kräftiger geheizt
    s.m.material.opacity = (1 - p) * (0.5 + 0.3 * wx.snow) * Math.min(1, p * 8);
  }
  const drift = ease(0.03);
  soft.x += (isle.c.x - soft.x) * drift;
  soft.z += (isle.c.z - soft.z) * drift;
  soft.r += (isle.ext * 0.55 - soft.r) * drift; // wächst die Insel, ziehen Wolken und Vögel gemächlich nach
  const cr = soft.r;
  for (const c of clouds) {
    c.t += dt * c.v * moodNow.drift; // je Insel ziehen die Wolken anders schnell, hoch und zahlreich
    const a = c.a + c.t;
    c.g.position.set(soft.x + Math.cos(a) * (c.r - 2 + cr), c.y + moodNow.cloudY, soft.z + Math.sin(a) * (c.r - 2 + cr));
    c.g.rotation.y = -a;
    const cs = Math.min(1, moodNow.cloudN - c.i);
    c.g.visible = cs > 0.01; // eine Wolke, die es auf dieser Insel nicht gibt, kostet auch keinen Zeichenaufruf und keinen Schatten
    if (c.g.visible) c.g.scale.setScalar(cs);
  }
  for (const b of birds) {
    // Art der Vögel je Insel: Schwalben flink und tief, Störche und Möwen gemächlich, Greifvögel gleiten hoch oben mit erhobenen Schwingen
    b.t += dt * 0.35 * moodNow.birdV;
    b.fl += dt * 9 * moodNow.flap;
    const a = b.t + b.off,
      rr = moodNow.birdR + cr;
    b.g.position.set(
      soft.x + Math.cos(a) * rr,
      moodNow.birdY + Math.sin(T * 0.5 + b.ph) * 0.25,
      soft.z + Math.sin(a) * rr + Math.sin(b.ph) * 0.5
    );
    b.g.rotation.y = -a;
    const bs = Math.min(1, moodNow.birdN - b.i);
    b.g.visible = bs > 0.01;
    if (!b.g.visible) continue;
    b.g.scale.setScalar(moodNow.birdSize * bs);
    const f = Math.sin(b.fl + b.ph) * moodNow.flapA + (0.6 - moodNow.flapA) * 0.35;
    b.l.rotation.z = f;
    b.r.rotation.z = -f;
  }
  if (flies.base.length && flies.p.material.opacity > 0.01) {
    // tagsüber unsichtbar: dann auch nicht rechnen und hochladen
    const fp = flies.p.geometry.attributes.position;
    flies.base.forEach((b, i) =>
      fp.setXYZ(i, b[0] + Math.sin(T * 0.6 + b[3]) * 0.2, b[1] + Math.sin(T * 0.9 + b[3] * 2) * 0.12, b[2] + Math.cos(T * 0.5 + b[3]) * 0.2)
    );
    fp.needsUpdate = true;
  }
  stepAmbience(T);
  drawScene();
  dbg.calls = dof.on && !photo ? dof.calls : renderer.info.render.calls;
  dbg.tris = dof.on && !photo ? dof.tris : renderer.info.render.triangles;
  lastDraw = now;
  /* Das Ladebild geht erst, wenn acht Bilder in Folge zügig kamen: dann ist das Vorwärmen wirklich durch */
  if (bootFrames >= 0) {
    bootFrames = raw < 0.08 ? bootFrames + 1 : 0;
    if (bootFrames >= 8 && f0 - bootT > 900) {
      bootFrames = -1;
      hideLoader();
      dbgEvent('Ladebild aus nach ' + Math.round(f0 - bootT) + ' ms');
    }
  }
  if (raw < 0.5) dbgFrame(raw * 1000, performance.now() - f0);
  requestAnimationFrame(frame);
}
/* ---------- Start; der Spielstand übersteht ein Neuladen der Seite ---------- */
/* Vorwärmen hinter dem Ladebild: jede Landschaft einmal bauen und zeichnen, damit die Grafikkarte ihre Programme und Texturen vor dem ersten Zug fertig hat */
function warmUp(done) {
  const kinds = [
    ['wald'],
    ['wiese'],
    ['feld'],
    ['feld', 'mill'],
    ['dorf'],
    ['dorf', 'church'],
    ['dorf', 'home'],
    ['berg'],
    ['wueste'],
    ['fluss'],
    ['wasser'],
    ['wasser', 'boat']
  ];
  try {
    kinds.forEach(([type, opt], i) => {
      const [x, z] = pos((i % 3) - 1, Math.floor(i / 3) - 1);
      buildTile(MAIN, { type, opt, seed: i * 977 + 5 }, x, z);
    });
    flush(MAIN);
    renderer.compile(scene, camera);
  } catch (e) {}
  let n = 0;
  const step = () => {
    try {
      renderer.shadowMap.needsUpdate = true;
      windU.value = n;
      renderer.render(scene, camera);
    } catch (e) {}
    if (++n < 3) requestAnimationFrame(step);
    else {
      for (const t of typesNow()) {
        thumb('area', t);
        thumb('count', t);
      }
      thumb('fill');
      thumb('mix');
      resetWorld();
      done();
    }
  };
  requestAnimationFrame(step);
}
function hideLoader() {
  const el = $('loader');
  if (!el || el.hidden) return;
  el.classList.add('out');
  setTimeout(() => {
    el.hidden = true;
  }, 520);
}
let bootFrames = -1,
  bootT = performance.now();
function start(data) {
  resize();
  applySettings();
  warmUp(() => {
    if (data && Array.isArray(data.tiles) && data.tiles.length) {
      for (const t of data.tiles) addTile(t.q, t.r, t);
      queue = (data.queue || []).map(t => ({ type: t.type, opt: t.opt, seed: t.seed }));
      remaining = data.mode === 'zen' ? Infinity : data.remaining | 0;
      score = data.score | 0;
      placed = data.placed | 0;
      over = !!data.over;
      desertGame = data.mode !== 'daily' && desertOpen();
      riverGame = data.mode !== 'daily' && riverOpen();
      camp = data.mode === 'camp' && data.camp && STAGES[data.camp.type] ? { type: data.camp.type, i: data.camp.i | 0 } : null;
      campHit = !!data.campHit;
      gifted = data.gifted || {};
      runTime = data.time || 0;
      if (data.pts) pts = data.pts;
      else pts = { tile: data.score | 0, find: 0, quest: 0, gap: 0, meet: 0, storm: 0, best: 0 };
      meetDone = !!data.meet;
      gameMeet = null;
      meetAt = meetDone || data.mode === 'zen' ? Infinity : (data.placed | 0) + 2;
      if (data.mode === 'camp' && !camp) data.mode = 'free';
      if (camp) MODES.camp.name = `${destOf(camp.type).name} · Etappe ${camp.i + 1}`;
      mode = MODES[data.mode] ? data.mode : 'free';
      zenType = TYPES[data.zenType] ? data.zenType : 'wald';
      zenDay = (data.zenDay | 0) % 4;
      quests = Array.isArray(data.quests) ? data.quests : [];
      questsDone = data.questsDone | 0;
      questLv = data.questLv && typeof data.questLv === 'object' ? data.questLv : {};
      tileSt.s = data.ts | 0;
      questSt.s = data.qs | 0;
      bag = Array.isArray(data.bag) ? data.bag.filter(t => TYPES[t]) : [];
      lastTypes = Array.isArray(data.lastTypes) ? data.lastTypes : [];
      runBase = data.runBase | 0;
      while (quests.length < cfg().quests) quests.push(genQuest());
      $('hint').textContent = cfg().hint || HINT;
      fill();
      refreshFrontier();
      hud();
      showPreview(over ? null : queue[0]);
      if (over) {
        renderEnd(false);
        controls.autoRotate = !RM;
      }
      $('hint').hidden = placed > 0 || over;
      dayMax = dayOf(placed / Math.max(1, placed + remaining));
      uDay = over ? 1 : dayMax;
    } else {
      try {
        // frühere Links trugen einen Inselcode: er wird nur noch aus der Adresse genommen
        if (new URLSearchParams(location.search).has('insel')) history.replaceState(null, '', location.pathname);
      } catch (e) {}
      startIntro();
    }
    controls.target.copy(isle.c);
    camera.position.copy(isle.c).add(new THREE.Vector3(0.58, 0.52, 0.72).normalize().multiplyScalar(isle.need));
    /*TESTHOOK*/
    bootFrames = 0;
    setTimeout(() => {
      if (bootFrames >= 0) {
        bootFrames = -1;
        hideLoader();
        dbgEvent('Ladebild aus nach Zeitgrenze');
      }
    }, 4500); // langsame Geräte nicht ewig warten lassen // Notausgang, falls keine Bilder kommen
    requestAnimationFrame(frame);
  });
}
/* ---------- Fotomodus und Postkarte ---------- */
const NAME_A = [
  'Linden',
  'Mühlen',
  'Birken',
  'Schilf',
  'Nebel',
  'Morgen',
  'Abend',
  'Wind',
  'Korn',
  'Enten',
  'Stein',
  'Tannen',
  'Lerchen',
  'Honig',
  'Wolken',
  'Sonnen',
  'Mond',
  'Quell',
  'Hasel',
  'Erlen'
];
const NAME_B = ['au', 'hain', 'grund', 'höhe', 'bucht', 'wacht', 'eck', 'ruh', 'feld', 'horst', 'tal', 'born'];
const islandName = b => {
  const h = Math.imul((b === undefined ? runBase : b) ^ 0x5bd1e995, 2246822519) >>> 0;
  return NAME_A[h % NAME_A.length] + NAME_B[(h >>> 8) % NAME_B.length];
};
const dateText = () => {
  const d = new Date();
  return d.getDate() + '.' + (d.getMonth() + 1) + '.' + d.getFullYear();
};
let photo = false,
  photoDay = null;
/* Das aktuelle Bild der Insel, mittig auf w×h zugeschnitten und für den Moment schärfer gerechnet */
function grab(w, h, shift) {
  const cw = canvas.clientWidth,
    ch = canvas.clientHeight,
    s = Math.max(w / cw, h / ch),
    pr = Math.min(3, Math.max(renderer.getPixelRatio(), s));
  camera.clearViewOffset();
  renderer.setPixelRatio(pr);
  renderer.setSize(cw, ch, false);
  sized = '';
  if (shift) camera.setViewOffset(cw, ch, (-w / s) * shift, 0, cw, ch); // rückt die Insel aus der Mitte, etwa neben einen Schriftzug
  renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
  if (shift) camera.clearViewOffset();
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const c = out.getContext('2d'),
    src = renderer.domElement,
    sw = (w / s) * pr,
    sh = (h / s) * pr;
  c.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, w, h);
  resize();
  return out;
}
function rounded(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function hexPath(c, x, y, r) {
  c.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = (Math.PI / 3) * k - Math.PI / 2;
    c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  c.closePath();
}
function makeCard() {
  const tall = canvas.clientHeight > canvas.clientWidth,
    W = tall ? 1080 : 1500,
    H = tall ? 1440 : 1060,
    m = 44,
    pw = W - 2 * m,
    ph = tall ? 1060 : 790;
  const shot = grab(pw, ph),
    card = document.createElement('canvas');
  card.width = W;
  card.height = H;
  const c = card.getContext('2d'),
    font = (wt, px) => `${wt} ${px}px "Bricolage Grotesque","Avenir Next","Segoe UI",sans-serif`;
  c.fillStyle = '#F6F0DF';
  c.fillRect(0, 0, W, H);
  c.save();
  rounded(c, m, m, pw, ph, 22);
  c.clip();
  c.drawImage(shot, m, m);
  c.restore();
  c.strokeStyle = 'rgba(20,50,59,.16)';
  c.lineWidth = 2;
  rounded(c, m, m, pw, ph, 22);
  c.stroke();
  const y0 = m + ph,
    mid = y0 + (H - y0) / 2,
    S = seasonAt(Math.max(0, placed - 1));
  c.textBaseline = 'alphabetic';
  c.fillStyle = '#14323B';
  c.font = font(800, tall ? 76 : 70);
  c.fillText(islandName(), m + 6, mid + 4);
  c.fillStyle = '#4F6A70';
  c.font = font(500, tall ? 31 : 29);
  c.fillText(
    [cfg().name, mode === 'zen' ? tiles.length + ' Kacheln' : score + ' Punkte · ' + placed + ' Kacheln', dateText()].join('  ·  '),
    m + 8,
    mid + (tall ? 58 : 52)
  );
  /* Stempel und Schriftzug rechts */
  const sx = W - m - 86,
    sy = mid - 6;
  c.save();
  c.translate(sx, sy);
  c.rotate(-0.12);
  hexPath(c, 0, 0, 74);
  c.fillStyle = '#E9C46A';
  c.fill();
  hexPath(c, 0, 0, 62);
  c.strokeStyle = 'rgba(20,50,59,.55)';
  c.lineWidth = 3;
  c.setLineDash([7, 7]);
  c.stroke();
  c.setLineDash([]);
  c.fillStyle = '#14323B';
  c.textAlign = 'center';
  c.font = font(800, 20);
  c.fillText('insularium', 0, -14);
  c.font = font(800, 40);
  c.fillText(S ? S.glyph.replace('\uFE0E', '') : '★', 0, 30);
  c.restore();
  return card;
}
function enterPhoto() {
  if (demo) return;
  photo = true;
  photoDay = null;
  menu.hidden = true;
  document.body.classList.add('photo');
  for (const m of marks) m.visible = false;
  outlines.visible = false;
  controls.autoRotate = false;
  layoutView();
  $('photoBar').hidden = false;
  $('photoDay').textContent = 'Licht: wie jetzt';
  $('photoTake').focus();
}
function exitPhoto() {
  photo = false;
  photoDay = null;
  document.body.classList.remove('photo');
  $('photoBar').hidden = true;
  $('card').hidden = true;
  controls.autoRotate = over ? !RM : settings.spin && !RM;
  refreshFrontier();
  layoutView();
}
let cardBlob = null;
function takePhoto() {
  let cvs = null;
  try {
    cvs = makeCard();
  } catch (e) {}
  if (!cvs) {
    $('say').textContent = 'Die Postkarte konnte nicht erstellt werden.';
    return;
  }
  $('cardImg').src = cvs.toDataURL('image/jpeg', 0.92);
  $('cardNote').textContent = '';
  cardBlob = null;
  try {
    cvs.toBlob(
      b => {
        cardBlob = b;
      },
      'image/jpeg',
      0.92
    );
  } catch (e) {}
  const box = $('card');
  box.hidden = false;
  box.classList.remove('show');
  void box.offsetWidth;
  box.classList.add('show');
  $('cardShare').focus();
  sfxUi('tick');
}
function shareCard() {
  const name =
      'diorama-' +
      islandName()
        .toLowerCase()
        .replace(/[^a-zäöüß]/g, '') +
      '.jpg',
    note = $('cardNote');
  try {
    const file = cardBlob && typeof File === 'function' ? new File([cardBlob], name, { type: 'image/jpeg' }) : null;
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: 'insularium · ' + islandName() }).catch(() => {});
      return;
    }
  } catch (e) {}
  try {
    const a = document.createElement('a');
    a.href = $('cardImg').src;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    note.textContent = 'Gespeichert. Falls nichts passiert: Bild gedrückt halten und sichern.';
  } catch (e) {
    note.textContent = 'Bild gedrückt halten und sichern.';
  }
}
$('photoBack').addEventListener('click', exitPhoto);
$('photoTake').addEventListener('click', takePhoto);
$('photoDay').addEventListener('click', () => {
  photoDay = photoDay === null ? 0 : photoDay === 3 ? null : photoDay + 1;
  $('photoDay').textContent = 'Licht: ' + (photoDay === null ? 'wie jetzt' : ZEN_DAY[photoDay]);
});
$('cardClose').addEventListener('click', () => {
  $('card').hidden = true;
});
$('cardShare').addEventListener('click', shareCard);
$('openPhoto').addEventListener('click', enterPhoto);
$('postcard').addEventListener('click', enterPhoto);
/* ---------- Stand der Partie und Aktualisierung: die Web-App auf dem Home-Bildschirm hat kein Neuladen, also prüft das Spiel selbst ---------- */
const VERSION = '51d62d6d';
const snap = () => ({
  tiles: tiles.map(({ q, r, type, opt, seed, v, big }) => ({ q, r, type, opt, seed, v, big: big ? 1 : 0 })),
  gifted: { ...gifted },
  time: Math.round(runTime),
  queue,
  remaining,
  score,
  pts,
  placed,
  over,
  mode,
  quests,
  questsDone,
  questLv,
  ts: tileSt.s,
  qs: questSt.s,
  zenType,
  zenDay,
  bag,
  lastTypes,
  runBase,
  camp,
  campHit,
  meet: meetDone
});
// Service Worker nur in der veröffentlichten Fassung: er hält Spiel, Bibliothek und Schriften für den Start ohne Netz vor
if (VERSION !== 'dev' && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
let newBuild = '';
function checkUpdate(manual) {
  const note = $('versionNote');
  if (VERSION === 'dev') {
    if (manual) note.textContent = 'In dieser Ansicht gibt es keine Aktualisierungen.';
    return;
  }
  if (manual) note.textContent = 'Suche …';
  let stamp = '';
  fetch('version.json?t=' + Date.now(), { cache: 'no-store' })
    .then(r => {
      stamp = r.headers.get('last-modified') || ''; // wann die ausgelieferte Fassung zuletzt geändert wurde
      return r.ok ? r.json() : null;
    })
    .then(v => {
      if (v && v.build === VERSION && stamp) {
        // dies ist die eigene Fassung: ihr Datum merken, damit es auch ohne Netz und nach einer neueren Veröffentlichung stimmt
        try {
          localStorage.setItem('diorama-built', JSON.stringify({ build: VERSION, date: stamp }));
        } catch (e) {}
        showBuilt();
      }
      if (!v || !v.build || v.build === VERSION) {
        if (manual) note.textContent = 'Du spielst die neueste Version.';
        return;
      }
      newBuild = String(v.build).replace(/[^\w.-]/g, '');
      let tried = '';
      try {
        tried = sessionStorage.getItem('diorama-tried') || '';
      } catch (e) {}
      if (tried === newBuild) {
        if (manual) note.textContent = 'Die neue Version wird noch verteilt. Bitte in ein paar Minuten erneut versuchen.';
        return;
      }
      if (manual) note.textContent = 'Neue Version gefunden.';
      if (demo) applyUpdate();
      else $('update').hidden = false;
    })
    .catch(() => {
      if (manual) note.textContent = 'Keine Verbindung.';
    });
}
function applyUpdate() {
  try {
    sessionStorage.setItem('diorama-tried', newBuild);
    if (!demo && !over && placed > 0) localStorage.setItem('diorama-resume', JSON.stringify(snap()));
  } catch (e) {}
  location.replace(location.pathname + '?v=' + newBuild);
}
function takeResume() {
  try {
    const raw = localStorage.getItem('diorama-resume');
    if (!raw) return null;
    localStorage.removeItem('diorama-resume');
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}
$('updateBtn').addEventListener('click', applyUpdate);
$('updateLater').addEventListener('click', () => {
  $('update').hidden = true;
});
$('checkUpdate').addEventListener('click', () => checkUpdate(true));
/* Über insularium: Version und Datum der eigenen Fassung */
function showBuilt() {
  let seen = null;
  try {
    seen = JSON.parse(localStorage.getItem('diorama-built') || 'null');
  } catch (e) {}
  const d = seen && seen.build === VERSION ? new Date(seen.date) : null;
  $('aboutVersion').textContent = VERSION === 'dev' ? 'Vorschau' : VERSION;
  $('aboutDate').textContent =
    d && !isNaN(d)
      ? d.toLocaleDateString('de-DE', { day: 'numeric', month: 'short', year: 'numeric' })
      : VERSION === 'dev'
        ? '–'
        : 'noch nicht bekannt';
}
showBuilt();
$('openAbout').addEventListener('click', () => {
  menuInfo(); // füllt auch die Zeile mit gebauten Inseln und erfüllten Aufträgen
  menu.hidden = true;
  if (!$('aboutIsles').firstChild) $('aboutIsles').innerHTML = ['wald', 'feld', 'berg', 'wasser', 'wueste'].map(t => miniIsle(t)).join('');
  $('versionNote').textContent = '';
  $('aboutBox').hidden = false;
  $('aboutClose').focus();
  checkUpdate(false); // holt nebenbei das Datum, falls es noch fehlt
});
// Einladung und Einführung liegen auf dieser Seite; wer sie öffnet, verlässt sie
$('openShare').addEventListener('click', () => {
  $('aboutBox').hidden = true;
});
$('aboutClose').addEventListener('click', () => {
  $('aboutBox').hidden = true;
});
/* iOS beendet die App im Hintergrund ohne Vorwarnung: die laufende Insel wird beim Verlassen gesichert und beim nächsten Start fortgesetzt */
function keepRunning() {
  try {
    if (!demo && !over && !tut && placed > 0) localStorage.setItem('diorama-resume', JSON.stringify(snap()));
    else localStorage.removeItem('diorama-resume');
  } catch (e) {}
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) keepRunning();
  else checkUpdate(false);
});
addEventListener('pagehide', keepRunning);
setInterval(() => checkUpdate(false), 20 * 60 * 1000);
setTimeout(() => checkUpdate(false), 4000);
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => (demo ? {} : snap()));
const boot = data => start(data && Array.isArray(data.tiles) && data.tiles.length ? data : takeResume() || {});
if (hot && hot.ready) hot.ready(boot);
else boot((hot && hot.data) || {});
})();
