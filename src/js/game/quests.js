/* ---------- Aufträge: mehrere laufen gleichzeitig, jeder erfüllte bringt Punkte und eine Kachel Nachschub ---------- */
const QMIN = { wald: 3, feld: 3, wasser: 3, wiese: 3, dorf: 2, berg: 2, wueste: 2, fluss: 2 };
function largest(type) {
  let m = 0;
  const seen = new Set();
  for (const t of tiles) if (t.type === type && !seen.has(key(t.q, t.r))) m = Math.max(m, groupSize(t.q, t.r, seen));
  return m;
}
/* Erklärung zu einem Auftrag: was zählt, wie weit man ist, was es bringt */
function showQuest(qu) {
  const N = qu.type ? TYPES[qu.type].name : '',
    C = cfg();
  let text,
    prog = '';
  if (qu.kind === 'area') {
    const cur = largest(qu.type);
    text = `Lege ${N}-Kacheln so, dass ${qu.n} davon ein zusammenhängendes Gebiet bilden. Zusammenhängend heißt: Die Kacheln berühren sich an einer Kante. Erfüllt ist der Auftrag mit der Kachel, die das Gebiet auf ${qu.n} bringt.`;
    prog = `Dein größtes ${N}-Gebiet hat gerade ${cur} ${cur === 1 ? 'Kachel' : 'Kacheln'}.`;
  } else if (qu.kind === 'count') {
    text = `Lege ${qu.n} ${N}-Kacheln. Wohin, ist egal, sie müssen sich nicht berühren. Gezählt wird ab dem Moment, in dem der Auftrag erschienen ist.`;
    prog = `Bisher ${Math.min(qu.p, qu.n)} von ${qu.n}.`;
  } else if (qu.kind === 'score')
    text = `Lege eine Kachel, die mit einem einzigen Zug mindestens ${qu.n} Punkte bringt. Die Zahl auf jedem freien Feld zeigt, wie viele Punkte die aktuelle Kachel dort gibt. Viele gleiche Nachbarn bringen am meisten.`;
  else if (qu.kind === 'turn')
    text =
      'Lege eine Kachel so, dass sich etwas verwandelt: sie selbst oder eine Nachbarin. Welche Nachbarschaften das auslösen, steht in der Ablage unter der Kachel. Hier zeigt kein Stern das passende Feld, das findest du selbst.';
  else if (qu.kind === 'join')
    text =
      'Lege eine Kachel zwischen zwei getrennte Gebiete derselben Landschaft, sodass sie zu einem zusammenwachsen. Zum Beispiel einen Wald in die Lücke zwischen zwei Wäldern.';
  else if (qu.kind === 'four')
    text =
      'Lege eine Kachel auf ein Feld, das an mindestens 4 verschiedene Landschaften grenzt. Solche Felder entstehen, wenn du die Insel bunt mischst statt große Gebiete zu bauen.';
  else if (qu.kind === 'fill')
    text =
      'Lege eine Kachel auf ein freies Feld, das schon an mindestens 4 Kacheln grenzt. Solche Felder entstehen in Buchten und Lücken der Insel.';
  else
    text =
      'Lege ein Dorf auf ein Feld, das an mindestens 3 verschiedene Landschaften grenzt, zum Beispiel an Wald, Feld und Wasser. Andere Dörfer zählen als eigene Landschaft mit.';
  showInfo(
    '★ ' + qu.text,
    text,
    prog,
    'Belohnung: ' +
      (C.bonus ? '1 zusätzliche Kachel und 30 Punkte.' : '60 Punkte.') +
      ' Felder mit ★ erfüllen mit der aktuellen Kachel einen Auftrag. Danach kommt sofort ein neuer.',
    qu.kind === 'score' || questBadge(qu) ? '' : thumb(qu.kind, qu.type)
  );
}
function showInfo(title, text, prog, foot, img) {
  $('qiTitle').textContent = title;
  $('qiText').textContent = text;
  $('qiProg').textContent = prog || '';
  $('qiProg').hidden = !prog;
  $('qiReward').textContent = foot || '';
  $('qiReward').hidden = !foot;
  $('qiImg').hidden = !img;
  if (img) $('qiImg').src = img;
  menu.hidden = true;
  $('settings').hidden = true;
  $('questInfo').hidden = false;
  $('qiClose').focus();
  sfxUi('tick');
}
/* Weitere Auftragsarten kommen mit der Reise dazu: je eine, sobald eine Insel vollendet ist.
   Auf der Insel des Tages bleiben sie aus, damit alle dieselben Aufträge bekommen. */
const QUEST_EXTRA = [
  { kind: 'turn', isle: 'wald', n: 1, text: 'Eine Verwandlung auslösen', badge: '✦', short: 'Verwandlung', name: 'Verwandlung' },
  { kind: 'join', isle: 'feld', n: 2, text: 'Zwei Gebiete verbinden', badge: '2', short: '2 Gebiete', name: 'Gebiete verbinden' },
  { kind: 'four', isle: 'berg', n: 4, text: 'Kachel neben 4 Landschaftsarten', badge: '4', short: '4 Arten', name: 'Bunte Ecke' }
];
function questOpen(X) {
  return campDone(X.isle, 2);
}
const questBadge = qu => (QUEST_EXTRA.find(X => X.kind === qu.kind) || {}).badge || '';
function genQuest() {
  for (let tries = 0; tries < 12; tries++) {
    const extra = mode === 'daily' ? [] : QUEST_EXTRA.filter(questOpen),
      share = 0.08 * extra.length,
      r0 = next(questSt),
      r = r0 < share ? -1 : (r0 - share) / (1 - share), // der Rest verteilt sich wie bisher
      pool = typesNow(),
      type = pool[Math.floor(next(questSt) * pool.length)],
      N = TYPES[type].name;
    let q;
    if (r < 0) {
      const X = extra[Math.min(extra.length - 1, Math.floor(r0 / 0.08))];
      q = { kind: X.kind, n: X.n, p: 0, text: X.text };
    } else if (r < 0.4) {
      const cur = largest(type),
        n = Math.max(QMIN[type], cur + 1 + Math.floor(next(questSt) * 2));
      q = { kind: 'area', type, n, p: cur, text: `${N}-Gebiet mit ${n}` };
    } else if (r < 0.68) {
      const n = type === 'dorf' || type === 'berg' || type === 'wueste' || type === 'fluss' ? 2 : 3;
      q = { kind: 'count', type, n, p: 0, text: `${n}× ${N} legen` };
    } else if (r < 0.86) {
      const n = [20, 30, 40][Math.floor(next(questSt) * 3)];
      q = { kind: 'score', n, p: 0, text: `Ein Zug mit ${n} Punkten` };
    } else if (r < 0.94) q = { kind: 'fill', n: 4, p: 0, text: 'Kachel mit 4 Nachbarn legen' };
    else q = { kind: 'mix', n: 3, p: 0, text: 'Dorf neben 3 Landschaftsarten' };
    if (!quests.some(o => o && o.kind === q.kind && o.type === q.type)) return q;
  }
  return { kind: 'fill', n: 4, p: 0, text: 'Kachel mit 4 Nachbarn legen' };
}
// groups: wie viele getrennte Gebiete der eigenen Art die Kachel berührt; changed: ob der Zug eine Verwandlung ausgelöst hat (vorab nicht bekannt)
function questHit(qu, type, g, nb, distinct, size, groups, changed) {
  if (qu.kind === 'turn') return !!changed;
  if (qu.kind === 'join') return groups >= qu.n;
  if (qu.kind === 'four') return distinct >= qu.n;
  if (qu.kind === 'area') return type === qu.type && size >= qu.n;
  if (qu.kind === 'count') return type === qu.type && qu.p + 1 >= qu.n;
  if (qu.kind === 'score') return g >= qu.n;
  if (qu.kind === 'fill') return nb >= qu.n;
  return type === 'dorf' && distinct >= qu.n;
}
/* Übersicht im Menü: oben, was auf dieser Insel gerade läuft, darunter alle Auftragsarten mit dem, was sie verlangen */
const QUEST_KINDS = [
  {
    kind: 'area',
    name: 'Gebiet',
    eg: 'Wald-Gebiet mit 5',
    text: 'Gleiche Kacheln so legen, dass sie sich berühren und zusammen die geforderte Größe erreichen.'
  },
  {
    kind: 'count',
    name: 'Anzahl',
    eg: '3× Feld legen',
    text: 'Eine Landschaft mehrmals legen, egal wohin. Gezählt wird ab dem Erscheinen des Auftrags.'
  },
  { kind: 'score', name: 'Großer Zug', eg: 'Ein Zug mit 30 Punkten', text: 'Mit einer einzigen Kachel die geforderte Punktzahl holen.' },
  {
    kind: 'fill',
    name: 'Lücke füllen',
    eg: 'Kachel mit 4 Nachbarn legen',
    text: 'Eine Kachel in eine Bucht legen, die schon an vier Kacheln grenzt.'
  },
  {
    kind: 'mix',
    name: 'Dorf mit Aussicht',
    eg: 'Dorf neben 3 Landschaftsarten',
    text: 'Ein Dorf dorthin legen, wo drei verschiedene Landschaften angrenzen.'
  }
];
function openQuests() {
  menu.hidden = true;
  const C = cfg(),
    live = !demo && !over && C.quests ? quests.filter(Boolean) : [],
    total = stats.quests || 0,
    rows = [],
    head = text => {
      const h = document.createElement('p');
      h.className = 'questHead';
      h.textContent = text;
      return h;
    };
  $('questsLead').textContent =
    `Ein erfüllter Auftrag bringt ${C.bonus ? 'eine zusätzliche Kachel und 30 Punkte' : '60 Punkte'}, danach kommt sofort ein neuer. ` +
    `Bisher ${total} ${total === 1 ? 'Auftrag' : 'Aufträge'} erfüllt.`;
  if (live.length) {
    rows.push(head('Auf dieser Insel'));
    for (const qu of live) {
      const b = document.createElement('button'),
        t = document.createElement('b'),
        sm = document.createElement('small'),
        cur = qu.kind === 'area' ? largest(qu.type) : qu.kind === 'count' ? Math.min(qu.p, qu.n) : null;
      b.type = 'button';
      b.className = 'mile questRow';
      t.textContent = qu.text;
      sm.textContent = cur === null ? 'Antippen für die Erklärung' : `Stand: ${cur} von ${qu.n} · antippen für die Erklärung`;
      b.append(t, sm);
      b.addEventListener('click', () => {
        $('questsBox').hidden = true;
        showQuest(qu);
      });
      rows.push(b);
    }
  }
  rows.push(head('Alle Arten'));
  const kinds = QUEST_KINDS.concat(
    QUEST_EXTRA.map(X => ({
      kind: X.kind,
      name: X.name,
      eg: X.text,
      locked: !questOpen(X),
      isle: destOf(X.isle).name,
      text:
        X.kind === 'turn'
          ? 'Eine Kachel so legen, dass sie selbst oder eine Nachbarin sich verwandelt.'
          : X.kind === 'join'
            ? 'Eine Kachel zwischen zwei getrennte Gebiete derselben Landschaft legen.'
            : 'Eine Kachel dorthin legen, wo vier verschiedene Landschaften angrenzen.'
    }))
  );
  for (const K of kinds) {
    const row = document.createElement('div'),
      hd = document.createElement('div'),
      t = document.createElement('b'),
      n = document.createElement('span'),
      sm = document.createElement('small'),
      done = (stats.qk && stats.qk[K.kind]) || 0;
    row.className = 'mile';
    hd.className = 'mileHead';
    t.textContent = K.name;
    n.className = 'questCount';
    n.textContent = K.locked ? 'noch verschlossen' : done ? `${done}× erfüllt` : '';
    hd.append(t, n);
    sm.textContent = K.locked ? `Kommt dazu, sobald die ${K.isle} vollendet ist.` : K.isle ? K.text : `${K.text} Zum Beispiel: „${K.eg}“.`;
    if (K.locked) t.textContent = 'Neue Auftragsart';
    row.append(hd, sm);
    rows.push(row);
  }
  $('questsList').replaceChildren(...rows);
  $('questsBox').hidden = false;
  $('questsClose').focus({ preventScroll: true });
  $('questsBox').scrollTop = 0;
}
$('openQuests').addEventListener('click', openQuests);
$('questsClose').addEventListener('click', () => {
  $('questsBox').hidden = true;
});
