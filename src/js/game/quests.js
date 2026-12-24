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
    qu.kind === 'score' ? '' : thumb(qu.kind, qu.type)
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
function genQuest() {
  for (let tries = 0; tries < 12; tries++) {
    const r = next(questSt),
      pool = typesNow(),
      type = pool[Math.floor(next(questSt) * pool.length)],
      N = TYPES[type].name;
    let q;
    if (r < 0.4) {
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
function questHit(qu, type, g, nb, distinct, size) {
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
  for (const K of QUEST_KINDS) {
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
    n.textContent = done ? `${done}× erfüllt` : '';
    hd.append(t, n);
    sm.textContent = `${K.text} Zum Beispiel: „${K.eg}“.`;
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
