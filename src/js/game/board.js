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
