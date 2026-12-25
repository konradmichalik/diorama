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
