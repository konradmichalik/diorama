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
  lastActive = 0;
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
    dt = Math.min(0.05, raw),
    now = f0 / 1000;
  if (raw < 1) watchQuality(raw); // auch sehr langsame Geräte zählen, nur Pausen des Fensters nicht
  T += RM ? 0 : dt;

  /* fallende Kacheln */
  for (const a of anims) {
    const k = Math.max(0, Math.min(1, (now - a.t0) / 0.62)),
      dy = (a.h || 1.7) * (1 - bounce(k));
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
  stepFish();
  flush(MAIN);

  /* Tageszeit folgt dem Stapel */
  if (!over) {
    const rule = gameRule();
    dayMax =
      rule && rule.night
        ? ZEN_U[3]
        : mode === 'seasons' || (rule && (rule.season || mode === 'camp'))
          ? 0.3
          : Math.max(dayMax, 0.06 + 0.84 * (placed / Math.max(1, placed + remaining)));
  }
  stepLook(dt);
  const target = photo && photoDay !== null ? ZEN_U[photoDay] : over ? 1 : mode === 'zen' ? ZEN_U[zenDay] : dayMax,
    dayMoving = Math.abs(target - uDay) > 0.002;
  uDay += (target - uDay) * (RM ? 1 : Math.min(1, dt * 0.7));
  /* Schatten nur neu berechnen, wenn sich etwas Sichtbares ändert, sonst in jedem dritten Bild */
  fc++;
  if (anims.length || dayMoving || (quality.live && fc & 1) || fc % 30 === 0) renderer.shadowMap.needsUpdate = true; // Wolken ziehen langsam: jedes zweite Bild genügt
  applyDay(uDay);
  sun.position.x += isle.c.x;
  sun.position.z += isle.c.z;
  sun.target.position.set(isle.c.x, 0, isle.c.z);
  sun.target.updateMatrixWorld();
  windU.value = T;
  flowU.value = T;
  updateAtmosphere();

  /* Kamera folgt der wachsenden Insel */
  tmp
    .copy(isle.c)
    .sub(controls.target)
    .multiplyScalar(RM ? 1 : 0.06);
  controls.target.add(tmp);
  camera.position.add(tmp);
  if (autoDist) {
    tmp.copy(camera.position).sub(controls.target);
    const d = tmp.length(),
      nd = d + (isle.need - d) * (RM ? 1 : 0.05);
    camera.position.copy(controls.target).add(tmp.multiplyScalar(nd / d));
  }
  controls.maxDistance = isle.need * 1.6;
  controls.update();
  /* der Dunst beginnt immer erst hinter der Insel, sonst färbt er sie beim Herauszoomen himmelblau */
  const fogAt = Math.max(26, camera.position.distanceTo(controls.target) + isle.ext + 4);
  if (Math.abs(fogAt - scene.fog.near) > 0.05) {
    scene.fog.near = fogAt;
    scene.fog.far = fogAt + 44;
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
  for (const l of labels) {
    if (l.el.hidden) continue;
    const [sx, sy, sz] = toScreen(l.x, 0.06, l.z),
      tf = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) translate(-50%,-50%)`,
      vis = sz < 1 ? 'visible' : 'hidden',
      op = behindCloud(l.x, 0.06, l.z) || behindLand(l.x, 0.06, l.z) ? '0' : '';
    if (tf !== l.tf) {
      l.tf = tf;
      l.el.style.transform = tf;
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
  for (const o of animated.boats) {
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
    s.m.scale.setScalar(0.02 + p * 0.07);
    s.m.material.opacity = (1 - p) * 0.5 * Math.min(1, p * 8);
  }
  soft.x += (isle.c.x - soft.x) * 0.03;
  soft.z += (isle.c.z - soft.z) * 0.03;
  soft.r += (isle.ext * 0.55 - soft.r) * 0.03; // wächst die Insel, ziehen Wolken und Vögel gemächlich nach
  const cr = soft.r;
  for (const c of clouds) {
    const a = c.a + T * c.v;
    c.g.position.set(soft.x + Math.cos(a) * (c.r - 2 + cr), c.y, soft.z + Math.sin(a) * (c.r - 2 + cr));
    c.g.rotation.y = -a;
  }
  for (const b of birds) {
    const a = T * 0.35 + b.off,
      rr = 1.6 + cr;
    b.g.position.set(soft.x + Math.cos(a) * rr, 2.3 + Math.sin(T * 0.5 + b.ph) * 0.25, soft.z + Math.sin(a) * rr + Math.sin(b.ph) * 0.5);
    b.g.rotation.y = -a;
    const f = Math.sin(T * 9 + b.ph) * 0.6;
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
  /* ohne Fokus (etwa in einem Fenster neben dem Chat) reicht jedes zweite Bild */
  /* Akku: ruht das Spiel einige Sekunden, genügen 30 Bilder; jede Berührung weckt es sofort */
  if (woke || anims.length || lookBusy) {
    lastActive = now;
    woke = false;
  }
  const rest = now - lastActive,
    gap = rest > 6 || settings.cap30 ? 0.031 : 0;
  if ((document.hasFocus() || fc2++ & 1) && now - lastDraw > gap) {
    renderer.render(scene, camera);
    tripFrame(T);
    lastDraw = now;
    dbg.calls = renderer.info.render.calls;
    dbg.tris = renderer.info.render.triangles;
  }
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
