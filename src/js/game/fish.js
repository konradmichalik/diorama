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
