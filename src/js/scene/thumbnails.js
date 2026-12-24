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
