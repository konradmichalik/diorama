/* ---------- Übersichten aus der Kopfzeile: ein Tipp auf die Punkte zeigt, woher sie kommen; ein Tipp auf den Kachelbogen zeigt, was noch im Beutel liegt ---------- */
on('placed', ({ before }) => {
  pts.best = Math.max(pts.best, score - before.score);
});
const PTS_KINDS = [
  { key: 'tile', name: 'Kacheln legen', color: '#6BA849' },
  { key: 'find', name: 'Verwandlungen', color: '#E9C46A' },
  { key: 'quest', name: 'Aufträge', color: '#F28C4B' },
  { key: 'gap', name: 'Lücken gefüllt', color: '#3FA0CE' },
  { key: 'meet', name: 'Begegnung', color: '#C2513E' },
  { key: 'storm', name: 'Sturm', color: '#9AA39D' }
];
const sheetEl = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};
function openScore() {
  if (demo || mode === 'zen') return;
  const C = cfg(),
    medals = (C.medals || []).map((v, i) => [MEDAL_NAMES[i], v]).reverse(), // Bronze zuerst
    have = medals.filter(m => score >= m[1]).pop(),
    next = medals.find(m => score < m[1]),
    best = stats.bestBy[mode] || 0;
  $('scoreKicker').textContent = `Insel ${islandName()} · ${C.name}`;
  $('scoreSeal').textContent = have ? have[0][0] : '';
  $('scoreSeal').className = 'sheetSeal' + (have ? ' ' + have[0].toLowerCase() : '');
  $('scoreSeal').hidden = !have;
  $('scoreTitle').textContent = `${score} Punkte`;
  $('scoreNote').textContent = next
    ? `Noch ${next[1] - score} bis ${next[0]}` + (remaining ? ` · ${remaining} ${remaining === 1 ? 'Kachel' : 'Kacheln'} übrig` : '')
    : medals.length
      ? 'Die höchste Auszeichnung ist erreicht.'
      : '';
  // Balken und Zeilen: jede Quelle mit ihrem Anteil
  const plus = PTS_KINDS.filter(K => pts[K.key] > 0),
    sum = plus.reduce((n, K) => n + pts[K.key], 0) || 1;
  $('ptsBar').replaceChildren(
    ...plus.map(K => {
      const seg = sheetEl('i');
      seg.style.flexGrow = pts[K.key];
      seg.style.background = K.color;
      return seg;
    })
  );
  $('ptsBar').setAttribute('aria-label', plus.map(K => `${K.name} ${pts[K.key]}`).join(', ') || 'Noch keine Punkte');
  $('ptsRows').replaceChildren(
    ...PTS_KINDS.filter(K => pts[K.key] !== 0 || K.key === 'tile' || K.key === 'quest').map(K => {
      const row = sheetEl('div', 'ptsRow'),
        dot = sheetEl('i', 'hexDot');
      dot.style.background = K.color;
      row.append(
        dot,
        sheetEl('span', '', K.name),
        sheetEl('b', '', (pts[K.key] > 0 ? '+' : '') + pts[K.key]),
        sheetEl('small', '', pts[K.key] > 0 ? Math.round((pts[K.key] / sum) * 100) + ' %' : '')
      );
      return row;
    })
  );
  $('medalHead').hidden = $('medalRow').hidden = !medals.length;
  $('medalRow').replaceChildren(
    ...medals.map(m => {
      const box = sheetEl('div', 'medalBox' + (score >= m[1] ? ' on' : '')),
        seal = sheetEl('span', 'sheetSeal small ' + m[0].toLowerCase(), m[0][0]);
      box.append(seal, sheetEl('b', '', m[0]), sheetEl('small', '', 'ab ' + m[1]));
      return box;
    })
  );
  const st = mode === 'camp' && camp ? stageNow() : null;
  $('scoreFoot').textContent =
    [pts.best ? `Bester Zug: +${pts.best}` : '', best ? `Bestwert hier: ${best}` : '', st ? `Ziel der Etappe: ${goalText(st.goal)}` : '']
      .filter(Boolean)
      .join(' · ') || 'Lege die erste Kachel.';
  menu.hidden = true;
  $('scoreBox').hidden = false;
  $('scoreClose').focus({ preventScroll: true });
  sfxUi('tick');
}
function tileChip(type, count, note) {
  const box = sheetEl('div', 'bagTile'),
    src = thumb('count', type);
  if (src) box.append(Object.assign(document.createElement('img'), { src, alt: '' }));
  else {
    const dot = sheetEl('i', 'hexDot big');
    dot.style.background = TYPES[type].dot;
    box.append(dot);
  }
  box.append(sheetEl('b', '', TYPES[type].name), sheetEl('small', '', note !== undefined ? note : count + '×'));
  return box;
}
function openBag() {
  if (demo) return;
  const C = cfg(),
    zen = mode === 'zen',
    rule = gameRule(),
    S = seasonAt(placed),
    counts = {};
  for (const t of bag) counts[t] = (counts[t] || 0) + 1;
  const left = Object.keys(counts).sort((a, b) => counts[b] - counts[a] || ORDER.indexOf(a) - ORDER.indexOf(b)),
    phase = dialP < 0.3 ? 'Morgen' : dialP < 0.6 ? 'Mittag' : dialP < 0.8 ? 'Nachmittag' : dialP < 0.95 ? 'Abend' : 'Nacht';
  $('bagKicker').textContent = `Insel ${islandName()} · ${C.name}`;
  $('bagTitle').textContent = zen ? 'Kacheln ohne Ende' : `${remaining} ${remaining === 1 ? 'Kachel' : 'Kacheln'} übrig`;
  $('bagNote').textContent = zen
    ? 'Du wählst selbst, was du legst.'
    : `${placed} gelegt · ${phase}` + (rule && rule.night ? ' · diese Insel liegt in der Nacht' : '');
  $('bagSun').setAttribute('cx', (60 - 50 * Math.cos(Math.PI * dialP)).toFixed(1));
  $('bagSun').setAttribute('cy', (58 - 50 * Math.sin(Math.PI * dialP)).toFixed(1));
  $('bagNext').replaceChildren(...queue.slice(0, 2).map((it, i) => tileChip(it.type, 0, i ? 'danach' : 'jetzt')));
  $('bagHead').hidden = $('bagGrid').hidden = zen || !left.length;
  $('bagGrid').replaceChildren(...left.map(t => tileChip(t, counts[t])));
  $('bagFoot').textContent = zen
    ? ''
    : [
        left.length
          ? 'Ist der Beutel leer, wird neu gemischt: jede Landschaft kommt wieder.'
          : 'Der Beutel wird beim nächsten Zug neu gemischt.',
        rule && rule.more ? `Hier steckt ${MORE_NAMES[rule.more] || 'eine Landschaft öfter'} im Beutel.` : '',
        S ? `${S.name}: ${S.note}.` : '',
        C.bonus ? 'Aufträge und gefüllte Lücken bringen Kacheln dazu.' : ''
      ]
        .filter(Boolean)
        .join(' ');
  menu.hidden = true;
  $('bagBox').hidden = false;
  $('bagClose').focus({ preventScroll: true });
  sfxUi('tick');
}
for (const [btn, open, box, close] of [
  ['scoreBtn', openScore, 'scoreBox', 'scoreClose'],
  ['bagBtn', openBag, 'bagBox', 'bagClose']
]) {
  $(btn).addEventListener('click', open);
  $(btn).addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      open();
    }
  });
  $(close).addEventListener('click', () => {
    $(box).hidden = true;
  });
}
