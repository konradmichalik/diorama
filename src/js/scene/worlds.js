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
