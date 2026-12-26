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
    [
      pts.best ? `Bester Zug: +${pts.best}` : '',
      best ? `Bestwert hier: ${best}` : '',
      runTime >= 60 ? `Spielzeit: ${fmtTime(runTime)}` : '',
      st ? `Ziel der Etappe: ${goalText(st.goal)}` : ''
    ]
      .filter(Boolean)
      .join(' · ') || 'Lege die erste Kachel.';
  menu.hidden = true;
  $('scoreBox').hidden = false;
  $('scoreClose').focus({ preventScroll: true });
  sfxUi('tick');
}
/* Der Tageslauf als kleines Himmelsbild: Himmel in der Farbe der Stunde, die Sonne auf ihrem Bogen über der Insel, zur Nacht hin Mond und Sterne */
const SKY_AT = [
  [0, '#F3B58A', '#F9DDB8'], // Morgenrot
  [0.1, '#C9DCE4', '#F8E6CC'], // früher Morgen: das Rot verblasst, ohne grau zu werden
  [0.24, '#7FBEDF', '#CFE8F1'], // Vormittag
  [0.55, '#5FA9D6', '#BFE0EE'], // Mittag
  [0.78, '#E9925A', '#F6CF9A'], // Abendrot
  [1, '#152447', '#3A527F'] // Nacht
];
function skyBand(p, nightIsle) {
  const k = nightIsle ? 1 : Math.max(0, Math.min(1, p)),
    hi = SKY_AT.findIndex(s => s[0] >= k) || 1,
    A = SKY_AT[hi - 1],
    B = SKY_AT[hi],
    f = (k - A[0]) / (B[0] - A[0] || 1),
    blend = (a, b) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), f).getHexString(),
    top = blend(A[1], B[1]),
    low = blend(A[2], B[2]),
    night = Math.max(0, (k - 0.72) / 0.28), // ab dem Abend kommen Sterne und Mond hervor
    X = t => 30 + 260 * t,
    Y = t => 86 - 62 * Math.sin(Math.PI * t),
    sx = X(k).toFixed(1),
    sy = Y(k).toFixed(1),
    marks = [
      [0.02, 'Morgen'],
      [0.5, 'Mittag'],
      [0.72, 'Abend'],
      [0.98, 'Nacht']
    ],
    uk = nightIsle || k >= 1 ? 1 : dayOf(k),
    now = uk < 0.2 ? 0 : uk < 0.6 ? 1 : uk < 0.9 ? 2 : 3, // dieselben Grenzen wie der Text darunter
    // die Insel selbst als Miniatur: auf der Reise die Insel der Etappe, sonst die Landschaft, die am häufigsten liegt
    count = {},
    isleType =
      mode === 'camp' && camp
        ? camp.type
        : (tiles.forEach(t => MINI[t.type] && (count[t.type] = (count[t.type] || 0) + 1)),
          Object.keys(count).sort((x, y) => count[y] - count[x])[0] || 'wiese'),
    isleMini = miniIsle(isleType);
  let dots = '';
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    dots += `<circle cx="${X(t).toFixed(1)}" cy="${Y(t).toFixed(1)}" r="${t <= k ? 1.7 : 1.2}" fill="#fff" opacity="${t <= k ? 0.85 : 0.35}"/>`;
  }
  const stars = [
    [38, 16],
    [71, 30],
    [104, 12],
    [139, 26],
    [176, 10],
    [205, 30],
    [236, 15],
    [271, 28],
    [296, 12],
    [58, 44],
    [250, 44],
    [154, 44]
  ]
    .map(
      ([x, y], i) =>
        `<circle cx="${x}" cy="${y}" r="${i % 3 ? 0.9 : 1.4}" fill="#fff" opacity="${(night * (0.5 + (i % 4) * 0.15)).toFixed(2)}"/>`
    )
    .join('');
  return (
    `<svg viewBox="0 0 320 118" preserveAspectRatio="xMidYMid slice" aria-hidden="true">` +
    `<defs><linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${low}"/></linearGradient>` +
    `<radialGradient id="sunG"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".9"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient></defs>` +
    `<rect width="320" height="118" fill="url(#skyG)"/>` +
    stars +
    // zwei Wolken, die zur Nacht hin verblassen
    `<g fill="#fff" opacity="${(0.75 * (1 - night)).toFixed(2)}"><ellipse cx="78" cy="34" rx="20" ry="6"/><ellipse cx="92" cy="30" rx="12" ry="6"/><ellipse cx="238" cy="50" rx="24" ry="6"/><ellipse cx="224" cy="46" rx="12" ry="5"/></g>` +
    dots +
    // Mond am Ende des Bogens
    `<g transform="translate(${X(1)} ${Y(1) - 8})" opacity="${(0.45 + 0.55 * night).toFixed(2)}"><circle r="8" fill="#E9EDFA"/><circle cx="4" cy="-3" r="7" fill="${top}"/></g>` +
    // Sonne mit Schein; in der Nacht ist sie untergegangen
    (k < 0.97
      ? `<circle cx="${sx}" cy="${sy}" r="24" fill="url(#sunG)"/><circle cx="${sx}" cy="${sy}" r="8.5" fill="${k > 0.7 ? '#FFB45C' : '#FFD766'}"/>`
      : '') +
    // die Insel am Horizont, davor das Wolkenmeer
    isleMini.replace('<svg ', `<svg x="124" y="47" width="72" height="59.5" style="filter:brightness(${(1 - 0.45 * night).toFixed(2)})" `) +
    `<path d="M0 100q40-9 80 0t80 0 80 0 80 0v18H0z" fill="#fff" opacity="${(0.55 - 0.3 * night).toFixed(2)}"/>` +
    `<path d="M0 107q40-8 80 0t80 0 80 0 80 0v11H0z" fill="#fff" opacity="${(0.7 - 0.35 * night).toFixed(2)}"/>` +
    marks
      .map(
        ([t, name], i) =>
          `<text x="${X(t).toFixed(1)}" y="113" text-anchor="${i === 0 ? 'start' : i === 3 ? 'end' : 'middle'}" font-size="8.5" font-weight="${i === now ? 800 : 600}" fill="${night > 0.5 ? '#F3EFE2' : '#14323B'}" opacity="${i === now ? 1 : 0.55}" letter-spacing=".8">${name.toUpperCase()}</text>`
      )
      .join('') +
    '</svg>'
  );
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
    u = over ? 1 : dayOf(dialP),
    phase = u < 0.2 ? 'Morgen' : u < 0.45 ? 'Mittag' : u < 0.6 ? 'Nachmittag' : u < 0.74 ? 'Abend' : u < 0.9 ? 'Dämmerung' : 'Nacht';
  $('bagKicker').textContent = `Insel ${islandName()} · ${C.name}`;
  $('bagTitle').textContent = zen ? 'Kacheln ohne Ende' : `${remaining} ${remaining === 1 ? 'Kachel' : 'Kacheln'} übrig`;
  $('bagNote').textContent = zen
    ? 'Du wählst selbst, was du legst.'
    : `${placed} gelegt · ${phase}` + (rule && rule.night ? ' · diese Insel liegt in der Nacht' : '');
  $('bagSky').innerHTML = skyBand(dialP, !!(rule && rule.night));
  $('bagSky').setAttribute('aria-label', `Tageslauf: ${phase}`);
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
