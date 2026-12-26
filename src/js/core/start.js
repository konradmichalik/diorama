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
