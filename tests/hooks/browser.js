window.__put = (type, q, r, opt) => {
  queue = [newItem(type)];
  queue[0].opt = opt;
  refreshFrontier();
  place(q, r);
};
window.__end = sc => {
  score = sc;
  placed = 31;
  questsDone = 5;
  remaining = 0;
  finish();
  refreshFrontier();
  hud();
  showPreview(null);
};
window.__cells = () => [...frontier.values()].map(c => [c.q, c.r]);
window.__tiles = () => tiles.map(t => t.type + (t.opt || t.v) + '@' + t.q + ',' + t.r);
window.__icon = (px, kindOpt, seed, k, yaw, elev, bs, ly) => {
  const cv = pv.r.domElement,
    keepPR = pv.r.getPixelRatio(),
    ks = pv.r.getSize(new THREE.Vector2()),
    keep = pv.cam.position.clone(),
    ka = pv.cam.aspect;
  clearWorld(thumbWorld);
  const [t, o] = kindOpt.split('/');
  buildTile(thumbWorld, { type: t, opt: o || undefined, seed }, 0, 0);
  if (bs) CUR.g.children.filter(c => c.isGroup).forEach(c => c.scale.setScalar(bs));
  flush(thumbWorld);
  pv.w.root.visible = false;
  thumbWorld.root.visible = true;
  pv.r.setPixelRatio(1);
  pv.r.setSize(px, px, false);
  pv.cam.aspect = 1;
  pv.cam.updateProjectionMatrix();
  const e = elev || 0.6;
  pv.cam.position.set(Math.sin(yaw) * Math.cos(e) * 8.2 * k, Math.sin(e) * 8.2 * k + (ly || 0), Math.cos(yaw) * Math.cos(e) * 8.2 * k);
  pv.cam.lookAt(0, ly || 0.05, 0);
  if (envMain) {
    waterMat.envMap = pv.env;
    winMat.envMap = pv.env;
  }
  pv.r.render(pv.s, pv.cam);
  const url = cv.toDataURL('image/png');
  thumbWorld.root.visible = false;
  pv.w.root.visible = true;
  clearWorld(thumbWorld);
  pv.r.setPixelRatio(keepPR);
  pv.r.setSize(ks.x, ks.y, false);
  pv.cam.aspect = ka;
  pv.cam.updateProjectionMatrix();
  pv.cam.position.copy(keep);
  pv.cam.lookAt(0, 0.12, 0);
  return url;
};
window.__sea = (i, instant) => setSeason(i < 0 ? null : SEASONS[i], instant);
window.__place = (q, r) => place(q, r);
window.__info = () => {
  renderer.info.autoReset = true;
  renderer.render(scene, camera);
  return [renderer.info.render.calls, renderer.info.render.triangles, renderer.info.programs.length, renderer.info.memory.geometries];
};
window.__auto = n => {
  const val = c => c.g + (c.bonus ? window.__questW || 28 : 0); // __questW: wie stark der Test-Spieler Aufträgen nachläuft
  let k = 0;
  while (!over && k++ < n) {
    const st = stageNow();
    let cells = [...frontier.values()];
    if (!cells.length) return 'nocells';
    const av = c =>
      val(c) +
      (st && st.goal[1] && queue[0].type === st.goal[1] ? 40 * neighbours(c.q, c.r).filter(t => t && t.type === st.goal[1]).length : 0);
    if (queue.length > 1) {
      const a = Math.max(...cells.map(av));
      swap();
      const b = Math.max(...[...frontier.values()].map(av));
      if (a >= b) swap();
      cells = [...frontier.values()];
    }
    const c = cells.sort((x, y) => av(y) - av(x))[0];
    place(c.q, c.r);
  }
  return k;
};
window.__st = () => ({
  mode,
  camp,
  over,
  score,
  placed,
  campHit,
  night: +nightK.toFixed(2),
  tut,
  found: REACTIONS.filter(isFound).length,
  all: REACTIONS.length,
  missing: REACTIONS.filter(R => !isFound(R)).map(R => R.name),
  campStats: stats.camp,
  games: stats.games,
  season: (seasonAt(placed) || {}).key
});
window.__done = (t, i) => {
  stats.camp = stats.camp || {};
  stats.camp[t] = stats.camp[t] || [0, 0, 0];
  stats.camp[t][i] = 1;
  saveStats();
};
window.__stage = (t, i) => startStage(t, i);
window.__names = () => tiles.map(t => [t.type, t.q, t.r, (RBY[t.type + t.v] || {}).name || '-']);
window.__movers = () =>
  movers.map(m => [m.kind, m.ranges.map(r => r.n).join('+'), +m.ranges[0].p.im.instanceMatrix.array[m.ranges[0].s * 16 + 12].toFixed(3)]);
window.__blades = () =>
  animated.blades.map(b => [+b.rotation.z.toFixed(2), +b.matrixWorld.elements[0].toFixed(3), b.matrixAutoUpdate, T.toFixed(1)]);
window.__mode = m => endIntro(m);
window.__meet = () =>
  meetFig
    ? { type: meetFig.type, at: toScreen(meetFig.x, meetFig.y + 0.12 * MEET_SIZE, meetFig.z), gone: !!meetFig.gone }
    : { none: 1, meetAt, meetDone, placed };
window.__meetNow = () => {
  meetAt = 0;
  if (!meetFig && !meetDone) meetSpawn();
};
window.__fish = () => {
  fish.at = 1;
  return quality.level;
};
window.__meetType = t => {
  meetClear();
  const tile = tiles.find(x => x.type === t);
  if (!tile) return 0;
  const [cx, cz] = pos(tile.q, tile.r),
    [group, ring] = meetBuild(ENCOUNTERS[t], t);
  meetFig = {
    group,
    ring,
    q: tile.q,
    r: tile.r,
    type: t,
    x: cx + 0.55,
    y: t === 'wasser' || t === 'fluss' ? -0.1 : 0,
    z: cz + 0.2,
    ph: 0,
    gone: 0
  };
  group.position.set(meetFig.x, meetFig.y, meetFig.z);
  group.scale.setScalar(MEET_SIZE);
  scene.add(group);
  return 1;
};
// hält einen laufenden Fischsprung in der Mitte an, damit ein Bildschirmfoto ihn erwischt
window.__share = () => makeShareImage().toDataURL('image/jpeg', 0.9);
// neue Auftragsarten für Tests öffnen und gezielt in die Liste setzen
window.__quests = kinds => {
  questOpen = () => true;
  kinds.forEach((k, i) => {
    const X = QUEST_EXTRA.find(x => x.kind === k);
    quests[i] = { kind: X.kind, n: X.n, p: 0, text: X.text };
  });
  refreshFrontier();
  hud();
};
window.__qk = () => stats.qk || {};
window.__voyage = (t, i) => voyage(t, i);
window.__undo = () => undo();
window.__perf = () => {
  const out = {
    calls: renderer.info.render.calls,
    tris: renderer.info.render.triangles,
    tiles: tiles.length,
    groups: MAIN.groups.length,
    pools: MAIN.pools.filter(p => p.im.count > 0).length
  };
  let groupMeshes = 0;
  for (const g of MAIN.groups)
    g.traverse(o => {
      if (o.isMesh && o.visible) groupMeshes++;
    });
  out.groupMeshes = groupMeshes;
  out.marks = marks.filter(m => m.visible).length;
  out.smoke = smoke.length;
  out.clouds = clouds.length;
  const kinds = {};
  scene.traverse(o => {
    if ((o.isMesh || o.isPoints || o.isLine) && o.visible) {
      const k = (o.parent && o.parent.name) || o.name || o.type;
      kinds[k] = (kinds[k] || 0) + 1;
    }
  });
  out.kinds = kinds;
  out.level = quality.level;
  return out;
};
// Zustand der laufenden Insel für die Prüfungen: große Gebiete, Geschenke, Reststapel, Grafikstufe, Geräuschkulisse
window.__isle = () => ({
  big: tiles.filter(t => t.big).length,
  remaining,
  gifted: Object.keys(gifted).length,
  tiles: tiles.length,
  level: quality.level,
  ambience: amb.on
});
window.__groupKinds = () => {
  const h = {};
  const names = new Map(Object.entries(M).map(([k, v]) => [v, k]));
  for (const g of MAIN.groups)
    g.traverse(o => {
      if (!o.isMesh) return;
      const k = o.geometry.type + ':' + (names.get(o.material) || o.material.type) + (o.castShadow ? ':s' : '');
      h[k] = (h[k] || 0) + 1;
    });
  return Object.entries(h).sort((a, b) => b[1] - a[1]);
};
// feste Insel für Vergleichsmessungen: gleicher Startwert, gleiche Züge; mit fuse=false ohne das Bündeln der Einzelteile
window.__bench = (base, moves, fuse) => {
  fuseOn = fuse !== false;
  newGame('free', base);
  for (let i = 0; i < moves && !over; i++) window.__auto(1);
  return tiles.length;
};
window.__snow = () => [isWinter(), snowmen.size, fish.g ? fish.g.visible : false];
window.__music = () => [musicOn, ac ? ac.state : '-', barNo, theme().bar, moodKey()];
window.__voySound = t => sfxVoyage(t);
window.__sky = () => [birds.filter(b => b.g.visible).length, clouds.filter(c => c.g.visible).length, +M.soil.color.r.toFixed(2)];
window.__finale = () => openFinale();
window.__wx = kind => {
  // setzt eine Wetterart sofort auf volle Stärke, damit Aufnahmen nicht auf das Einblenden warten müssen
  wx.rain = wx.snow = wx.rays = wx.bow = 0;
  wx.bowHold = kind === 'bow' ? 600 : 0;
  startWeather(kind === 'bow' ? null : kind, true);
  wx.hold = 600;
  wx[kind] = 1;
};
window.__wxCost = () => {
  const t0 = performance.now();
  for (let i = 0; i < 20000; i++) stepWeather(0);
  return +((performance.now() - t0) / 20).toFixed(4); // Mikrosekunden je Aufruf
};
window.__frames = ms =>
  new Promise(done => {
    let n = 0;
    const t0 = performance.now(),
      tick = () => {
        n++;
        performance.now() - t0 < ms ? requestAnimationFrame(tick) : done(+((performance.now() - t0) / n).toFixed(1));
      };
    requestAnimationFrame(tick);
  });
window.__peak = async ms => {
  // höchste Zahl an Zeichenaufrufen und Dreiecken über mehrere Bilder (mit Schattenlauf)
  let calls = 0,
    tris = 0;
  const t0 = performance.now();
  while (performance.now() - t0 < ms) {
    await new Promise(requestAnimationFrame);
    calls = Math.max(calls, renderer.info.render.calls);
    tris = Math.max(tris, renderer.info.render.triangles);
  }
  return [calls, tris];
};
window.__visit = (k, frac) => {
  if (visit.g) visit.g.visible = false;
  startVisitor(k);
  visit.t = visit.dur * (frac || 0);
};
window.__feast = (q, r) => feast(q || 0, r || 0, 0);
window.__lapse = () => playLapse();
window.__watch = () => enterCalm('watch');
window.__calm = () => [calm, anims.length, feasts.length, visit.kind, glitter.p.visible, glow.cap];
window.__finishNow = () => {
  while (!over) window.__auto(1);
  return tiles.length;
};
window.__visitAt = () => {
  if (!visit.g) return null;
  const p = visit.g.position.clone().project(camera);
  return [
    visit.kind,
    visit.g.visible,
    +visit.g.scale.x.toFixed(2),
    visit.g.position.toArray().map(v => +v.toFixed(1)),
    +p.x.toFixed(2),
    +p.y.toFixed(2),
    +p.z.toFixed(3),
    isle.c.toArray().map(v => +v.toFixed(1)),
    +isle.ext.toFixed(1),
    visit.g.parent === scene
  ];
};
window.__brolly = () => {
  const ms = movers.filter(m => m.rainOnly);
  return [
    ms.length,
    movers.filter(m => m.glowI !== undefined).length,
    ms.length ? +ms[0].ranges[0].p.im.instanceMatrix.array[ms[0].ranges[0].s * 16 + 13].toFixed(2) : null
  ];
};
window.__lifeCost = () => {
  const t0 = performance.now();
  for (let i = 0; i < 5000; i++) {
    stepVisitors(0);
    stepFeasts(0);
    stepGlitter();
    stepCalm(0);
    stepMovers(T);
  }
  const all = (performance.now() - t0) / 5;
  const t1 = performance.now();
  for (let i = 0; i < 5000; i++) stepMovers(T);
  return [+all.toFixed(2), +((performance.now() - t1) / 5).toFixed(2), movers.length]; // Mikrosekunden je Bild: alles, davon bewegte Figuren
};
window.__bag = () => openBag();
window.__trayH = () => {
  const keep = queue[0],
    out = {};
  for (const type of Object.keys(TYPES)) {
    queue[0] = newItem(type);
    refreshFrontier();
    hud();
    out[type] = [
      Math.round(document.querySelector('.tray').getBoundingClientRect().height),
      Math.round(document.querySelector('.now').getBoundingClientRect().height),
      $('curReact').textContent.length
    ];
  }
  queue[0] = keep;
  refreshFrontier();
  hud();
  return out;
};
window.__open = k =>
  ({
    journal: openJournal,
    miles: openMiles,
    score: openScore,
    bag: openBag,
    quests: openQuests,
    modes: openModes,
    settings: openSettings
  })[k]();
window.__screens = {
  isle: t => openIsle(t),
  share: () => openShare(),
  finds: () => showFinds(REACTIONS.filter(R => R.rare).slice(0, 2)),
  menu: () => $('menuBtn').click(),
  qinfo: () => document.querySelector('.quest').click()
};
window.__screens.about = () => $('openAbout').click();
window.__screens.bests = () => openBests();
window.__time = () => [Math.round(runTime * 10) / 10, Math.round((stats.time || 0) * 10) / 10, stats.timeSince];
window.__setTime = s => (stats.time = s);
window.__campSet = (t, i, v) => {
  stats.camp[t] = stats.camp[t] || {};
  if (v) stats.camp[t][i] = 1;
  else delete stats.camp[t][i];
};
window.__camState = () => {
  const d = camera.position.clone().sub(controls.target);
  return [Math.round(d.length() * 100) / 100, Math.round(Math.atan2(d.x, d.z) * 1000) / 1000, Math.round(isle.need * 100) / 100, autoDist];
};
/* würfelt bei gegebenem Rest viele Aufträge und meldet die, die nicht mehr zu schaffen wären */
window.__questCheck = (left, n) => {
  const keep = remaining,
    bad = [],
    kinds = {};
  remaining = left;
  for (let k = 0; k < n; k++) {
    const q = genQuest();
    kinds[q.kind] = (kinds[q.kind] || 0) + 1;
    if (!questFits(q)) bad.push(q.text);
  }
  remaining = keep;
  return { bad: [...new Set(bad)], kinds, queue: queue.map(i => i.type), bag: bag.slice() };
};
window.__play = m => {
  endIntro && 0;
  newGame(m);
};
window.__storm = () => ({
  in: stormIn(),
  at: stormAt ? [stormAt.q, stormAt.r, stormAt.type] : null,
  gale: Math.round(gale * 100) / 100,
  tiles: tiles.length,
  tear: anims.filter(a => a.tear).length
});
/* spielt die laufende Insel mit dem Test-Spieler zu Ende: Kacheln, Punkte, erfüllte Aufträge */
window.__playOut = max => {
  let n = 0;
  while (!over && n++ < max) window.__auto(1);
  return [placed, score, questsDone, over];
};
window.__rainSound = k => {
  audio();
  for (let i = 0; i < 6; i++) stepRainSound(k, i * 2);
  return [ac.state, rainSnd.on, rainSnd.g ? +rainSnd.g.gain.value.toFixed(3) : null];
};
window.__tip = text => {
  stats.tips = {};
  tipAt = -99;
  tipCount = 0;
  tipOnce('probe' + Math.random(), text);
};
