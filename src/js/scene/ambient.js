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
