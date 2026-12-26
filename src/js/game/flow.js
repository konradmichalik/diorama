/* ---------- Spielablauf: neue Insel, legen, tauschen, zurücknehmen, Ende ---------- */
function resetWorld() {
  clearWorld(MAIN);
  for (const s of smoke) scene.remove(s.m);
  smoke.length = 0;
  flies.base.length = 0;
  flies.p.geometry.setDrawRange(0, 0);
  LIGHTS.forEach(l => {
    l.userData.free = true;
  });
  animated.blades.length = 0;
  animated.boats.length = 0;
  animated.homes.length = 0;
  movers = [];
  anims = [];
  setGlow(0);
}
function newGame(m, fixedBase) {
  emit('newGame');
  if (tut) {
    tut = 0;
    showCoach();
  }
  resetWorld();
  bag = [];
  lastTypes = [];
  gameFinds = [];
  if (m !== 'camp') camp = null;
  campHit = false;
  gifted = {};
  runTime = 0;
  desertGame = m !== 'daily' && desertOpen();
  riverGame = m !== 'daily' && riverOpen();
  tiles = [];
  map = new Map();
  queue = [];
  quests = [];
  questsDone = 0;
  questLv = {};
  for (const e of [...($('labels').getElementsByClassName('pop') || [])]) e.remove();
  mode = MODES[m] ? m : 'free';
  zenDay = 0;
  zenType = 'wald';
  const base = fixedBase !== undefined ? fixedBase : mode === 'daily' ? todayNumber() : Math.floor(Math.random() * 2 ** 31);
  runBase = base;
  tileSt.s = Math.imul(base, 2654435761) | 0;
  questSt.s = Math.imul(base ^ 0x9e3779b9, 40503) | 0;
  remaining = cfg().deck;
  score = 0;
  pts = { tile: 0, find: 0, quest: 0, gap: 0, meet: 0, storm: 0, best: 0 };
  placed = 0;
  over = false;
  hover = null;
  kb = -1;
  autoDist = true;
  uDay = 0.06;
  dayMax = 0.06;
  lastMove = null;
  dialP = 0;
  controls.autoRotate = demo ? !RM : settings.spin && !RM;
  const starters = ['feld', 'wald', 'wiese', 'wasser'],
    a = Math.floor(next(tileSt) * 4),
    b = (a + 1 + Math.floor(next(tileSt) * 3)) % 4;
  addTile(0, 0, { type: 'dorf', opt: 'home', seed: Math.floor(next(tileSt) * 2 ** 31) });
  addTile(1, -1, newItem(starters[a]));
  addTile(0, 1, newItem(starters[b]));
  if (mode === 'camp' && camp) {
    addTile(-1, 0, newItem(camp.type));
    addTile(-1, 1, newItem(camp.type));
  }
  if ((gameRule() || {}).night) dayMax = uDay = ZEN_U[3];
  for (let k = 0; k < cfg().quests; k++) quests.push(genQuest());
  fill();
  refreshFrontier();
  hud();
  showPreview(queue[0]);
  // der lange Hinweis in der Ablage erscheint je Spielart nur beim ersten Mal; Etappen erklären sich über Tipp und Zielanzeige
  if (!stats.hinted || typeof stats.hinted !== 'object') stats.hinted = {};
  $('hint').textContent = cfg().hint || HINT;
  $('hint').hidden = demo || mode === 'camp' || !!stats.hinted[mode];
  if (!demo && mode !== 'camp') stats.hinted[mode] = 1;
}
function place(q, r) {
  const before = { placed, score, questsDone };
  placeTile(q, r);
  if (placed > before.placed) emit('placed', { q, r, before });
}
/* Werkstätten schenken einmal je Insel eine Kachel */
function gift(R, x, z, delay) {
  if (!R || !R.gift || gifted[R.id] || mode === 'zen' || demo) return;
  gifted[R.id] = 1;
  if (cfg().bonus) remaining += 1;
  else {
    // wo die Insel eine feste Form hat, gibt es statt der Kachel Punkte
    score += 20;
    pts.find += 20;
  }
  popup(x, 0.45, z, cfg().bonus ? '+1 Kachel' : 'Geschenk +20', false, delay + 500, 'turn');
  tipOnce('gift', 'Manche Entdeckungen schenken einmal je Insel eine Kachel.');
}
function placeTile(q, r) {
  const cell = frontier.get(key(q, r));
  if (!cell || over) return;
  if (poolsTight()) rebuildAll(); // viele Verwandlungen lassen Lücken in den Instanzlisten: dann einmal neu packen
  const item = queue.shift(),
    T = TYPES[item.type],
    g = cell.g;
  settle();
  lastMove = {
    q,
    r,
    item,
    score,
    gifted: { ...gifted },
    pts: { ...pts },
    remaining,
    placed,
    quests: JSON.parse(JSON.stringify(quests)),
    questsDone,
    questLv: { ...questLv },
    qs: questSt.s,
    counts: MAIN.pools.map(p => p.im.count),
    groups: MAIN.groups.length,
    smoke: smoke.length,
    flies: flies.base.length,
    lights: LIGHTS.map(l => l.userData.free),
    blades: animated.blades.length,
    boats: animated.boats.length,
    glow: glow.n
  };
  const laid = addTile(q, r, item, true);
  lastMove.transforms = [];
  lastMove.grown = [];
  const [px0, pz0] = pos(q, r);
  if (laid.big) {
    // das Gebiet ist groß geworden: seine älteren Kacheln ziehen nach
    const seenBig = new Set();
    groupSize(q, r, seenBig);
    let k = 0;
    for (const id of seenBig) {
      const m = map.get(id);
      if (m === laid || m.big || m.opt) continue;
      m.big = true;
      lastMove.grown.push(m);
      transformTile(m, m.v, 0.5 + k++ * 0.06);
    }
    if (lastMove.grown.length) popup(px0, 1.6, pz0, '❖ ' + BIG_NAME[laid.type], false, 1100, 'turn');
    if (lastMove.grown.length && laid.type === 'dorf') feast(q, r, 1.3); // das Dorf ist groß geworden: Dorffest
  }
  gift(RBY[laid.type + laid.v], px0, pz0, 1300);
  if (!laid.opt && RBY[laid.type + laid.v]) {
    // die neue Kachel kommt schon verwandelt an: auch das leuchtet auf und nennt seinen Namen
    const [lx, lz] = pos(q, r),
      L = RBY[laid.type + laid.v];
    turnFx(lx, lz, 520, L.special ? 2 : L.rare ? 1 : 0);
    sfxTurn(0.5, L.special ? 2 : L.rare ? 1 : 0, 0);
    popup(lx, 1.35, lz, (isFound(L) ? '✦ ' : '✦ Neu · ') + L.name, false, 900, 'turn');
    discover(L.id, 1500);
  }
  let turned = 0;
  /* Erst die Nachbarn der neuen Kachel; verwandelt sich einer, kommen dessen Nachbarn dazu: so laufen Ketten in einem Zug durch */
  const todo = neighbours(q, r),
    seenT = new Set(todo); // die neue Kachel selbst darf nachziehen, wenn ein Nachbar durch sie etwas geworden ist
  for (let ti = 0; ti < todo.length && ti < 18; ti++) {
    const n = todo[ti];
    if (!n || n.opt || (RBY[n.type + n.v] && RBY[n.type + n.v].special)) continue; // Besonderes bleibt, was es ist, auch wenn Jahreszeit oder Nacht vorüber sind
    const nv = variantFor(n.q, n.r, n.type, n.opt, n.seed);
    if (nv === n.v) {
      // ein Fluss nebenan wächst an das neue Wasser heran, ohne sich zu verwandeln
      if (ti < 6 && n.type === 'fluss' && joinsRiver(laid)) transformTile(n, n.v, 0.3);
      continue;
    }
    lastMove.transforms.push([n, n.v]);
    transformTile(n, nv, 0.45 + turned * 0.16);
    const [nx, nz] = pos(n.q, n.r),
      R = RBY[n.type + nv];
    const bonus = R && R.special ? 25 : R && R.rare ? 15 : 5;
    if (mode !== 'zen') {
      score += bonus;
      pts.find += bonus;
    }
    turnFx(nx, nz, 450 + turned * 160, R && R.special ? 2 : R && R.rare ? 1 : 0);
    sfxTurn(0.45 + turned * 0.16, R && R.special ? 2 : R && R.rare ? 1 : 0, turned);
    gift(R, nx, nz, 1000 + turned * 160);
    if (R) {
      popup(
        nx,
        1.2 + turned * 0.4,
        nz,
        (isFound(R) ? '✦ ' : '✦ Neu · ') + (mode === 'zen' ? R.name : R.name + ' +' + bonus),
        true,
        600 + turned * 160,
        'turn'
      );
      discover(R.id, 1700 + turned * 900);
    }
    turned++;
    for (const m of neighbours(n.q, n.r))
      if (!seenT.has(m)) {
        seenT.add(m);
        todo.push(m);
      }
  }
  if (turned >= 3) popup(px0, 2.1, pz0, 'Kette ×' + turned, true, 1300, 'turn');
  const ns = neighbours(q, r),
    nb = ns.length,
    distinct = new Set(ns.map(n => n.type)).size,
    size = groupSize(q, r),
    changed = turned > 0 || (!laid.opt && !!RBY[laid.type + laid.v]);
  // wie viele getrennte Gebiete der eigenen Art die neue Kachel verbindet: Nachbarn gleicher Art, die sich ohne sie nicht erreichen
  let joined = 0;
  const seenJoin = new Set([key(q, r)]);
  for (const n of ns) {
    if (n.type !== item.type || seenJoin.has(key(n.q, n.r))) continue;
    joined++;
    const stack = [n];
    seenJoin.add(key(n.q, n.r));
    while (stack.length) {
      const c = stack.pop();
      for (const m of neighbours(c.q, c.r)) {
        const k = key(m.q, m.r);
        if (m.type === item.type && !seenJoin.has(k)) {
          seenJoin.add(k);
          stack.push(m);
        }
      }
    }
  }
  const zen = mode === 'zen',
    C = cfg();
  if (!zen) {
    score += g;
    pts.tile += g;
    remaining--;
  }
  placed++;
  const [x, z] = pos(q, r);
  let extra = '',
    py = 1.0,
    bonusHit = false;
  if (g > 0 && !zen) popup(x, 0.5, z, '+' + g, false, 420);
  if (nb === 6 && !zen) {
    bonusHit = true;
    if (C.bonus) {
      remaining += 1;
      score += 10;
      pts.gap += 10;
      popup(x, py, z, 'Lücke gefüllt · +1 Kachel', true, 700);
      extra += ' Lücke gefüllt, 1 Bonuskachel.';
    } else {
      score += 30;
      pts.gap += 30;
      popup(x, py, z, 'Lücke gefüllt · +30', true, 700);
      extra += ' Lücke gefüllt, 30 Punkte.';
    }
    py += 0.45;
  }
  quests.forEach((qu, i) => {
    const hit = questHit(qu, item.type, g, nb, distinct, size, joined, changed);
    if (qu.kind === 'area' && item.type === qu.type) qu.p = Math.max(qu.p, size);
    if (qu.kind === 'count' && item.type === qu.type) qu.p++;
    if (!hit) return;
    questsDone++;
    questDone(qu);
    if (!demo && !tutGame) {
      stats.qk = stats.qk || {};
      stats.qk[qu.kind] = (stats.qk[qu.kind] || 0) + 1; // gespeichert wird mit dem Ende der Insel
    }
    bonusHit = true;
    fresh.add(i);
    if (C.bonus) {
      remaining += 1;
      score += 30;
      pts.quest += 30;
      popup(x, py, z, '★ +1 Kachel', true, 700 + i * 250);
      celebrate(qu.text, '+1 Kachel · +30 Punkte', 500 + i * 900);
      extra += ` Auftrag erfüllt: ${qu.text}, 1 Bonuskachel.`;
    } else {
      score += 60;
      pts.quest += 60;
      popup(x, py, z, '★ +60', true, 700 + i * 250);
      celebrate(qu.text, '+60 Punkte', 500 + i * 900);
      extra += ` Auftrag erfüllt: ${qu.text}, 60 Punkte.`;
    }
    py += 0.45;
    quests[i] = null;
    quests[i] = genQuest(questKey(qu));
  });
  sfxPlace(item.type, zen ? 0 : g, bonusHit);
  fill();
  hover = null;
  kb = -1;
  $('hint').hidden = true;
  if (remaining <= 0) finish();
  refreshFrontier();
  hud();
  showPreview(over ? null : queue[0]);
  if (!over && !demo)
    $('say').textContent = zen ? `${T.name} gelegt.` : `${T.name} gelegt, ${g} Punkte.${extra} Noch ${remaining} Kacheln.`;
}
function settle() {
  for (const a of anims) {
    a.g.position.y = 0;
    a.wg.position.y = 0;
    for (const rg of a.ranges) {
      rg.p.im.instanceMatrix.array.set(rg.base, rg.s * 16);
      rg.p.touch(rg.s, rg.s + rg.base.length / 16);
    }
  }
  anims = [];
}
function undo() {
  const m = lastMove;
  if (!m) return;
  settle();
  clearFeasts();
  for (const g of m.grown || []) g.big = false;
  if (m.gifted) gifted = m.gifted;
  if ((m.transforms && m.transforms.length) || (m.grown && m.grown.length)) {
    // Nachbarn hatten sich verwandelt: zurückstellen und die Insel neu aufbauen
    for (const [n, ov] of m.transforms) n.v = ov;
    tiles.pop();
    map.delete(key(m.q, m.r));
    rebuildAll();
  } else {
    MAIN.pools.forEach((p, i) => {
      p.im.count = m.counts[i];
    });
    for (const g of MAIN.groups.splice(m.groups)) {
      MAIN.root.remove(g);
      g.traverse(o => {
        if (o.geometry) o.geometry.dispose();
      });
    }
    for (const s of smoke.splice(m.smoke)) scene.remove(s.m);
    flies.base.length = m.flies;
    flies.p.geometry.setDrawRange(0, m.flies);
    LIGHTS.forEach((l, i) => {
      l.userData.free = m.lights[i];
    });
    animated.blades.length = m.blades;
    movers = movers.filter(mv => mv.ranges.every(rg => rg.s + rg.n <= rg.p.im.count)); // was zur zurückgenommenen Kachel gehörte
    animated.boats.length = m.boats;
    setGlow(m.glow);
    tiles.pop();
    map.delete(key(m.q, m.r));
  }
  score = m.score;
  if (m.pts) pts = m.pts;
  remaining = m.remaining;
  placed = m.placed;
  over = false;
  controls.autoRotate = settings.spin && !RM;
  dialP = 0;
  quests = m.quests;
  questsDone = m.questsDone;
  questLv = m.questLv || {};
  questSt.s = m.qs;
  queue.unshift(m.item);
  if (mode === 'zen') {
    queue.length = 1;
    zenType = m.item.type;
  }
  lastMove = null;
  hover = null;
  kb = -1;
  refreshFrontier();
  hud();
  showPreview(queue[0]);
  sfxUi('undo');
  $('say').textContent = 'Letzte Kachel zurückgenommen.';
}
function swap() {
  if (over || queue.length < 2) return;
  [queue[0], queue[1]] = [queue[1], queue[0]];
  hover = null;
  kb = -1;
  refreshFrontier();
  hud();
  showPreview(queue[0]);
  sfxUi('swap');
  $('say').textContent = `${TYPES[queue[0].type].name} gewählt.`;
}
function finish() {
  over = true;
  const old = stats.bestBy[mode] || 0,
    record = score > old,
    tripFrom = stats.journey || 0;
  stats.journey = tripFrom + score;
  stats.bestBy[mode] = Math.max(old, score);
  if (mode === 'camp' && camp) {
    // Bestwert je Etappe: daran misst sich, wer das Ziel schon erreicht hat
    if (!stats.campBest) stats.campBest = {};
    const row = (stats.campBest[camp.type] = stats.campBest[camp.type] || [0, 0, 0]);
    row[camp.i] = Math.max(row[camp.i] || 0, score);
  }
  stats.best = Math.max(stats.best, score);
  stats.games++;
  stats.quests += questsDone;
  if (mode === 'daily') {
    const t = today();
    if (stats.dailyDate !== t) {
      stats.dailyDate = t;
      stats.dailyBest = 0;
    }
    stats.dailyBest = Math.max(stats.dailyBest, score);
    if (stats.lastDaily !== t) {
      stats.streak = stats.lastDaily === dayBefore(t) ? stats.streak + 1 : 1;
      stats.lastDaily = t;
    }
  }
  // laufende Einblendungen weichen, damit die Insel einen Moment für sich hat
  for (const c of document.querySelectorAll('#cheers .cheer')) {
    c.classList.add('out');
    setTimeout(() => c.remove(), 320);
  }
  emit('finished', { record });
  saveStats();
  renderEnd(record, true, tripFrom);
  $('say').textContent = `Insel vollendet mit ${score} Punkten.`;
  controls.autoRotate = !RM;
  sfxEnd(1.3, $('done').classList.contains('missed'));
}
let countTimer = 0;
