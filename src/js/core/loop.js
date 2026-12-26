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
