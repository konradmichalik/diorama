/* ---------- Miniaturen: flache Zeichnungen im Stil der Ladeanimation, für die Reiseroute und die Medaillen ---------- */
const MINI = {
  wald: ['#7DB862', '#4F8442'],
  wiese: ['#9BCB74', '#69964B'],
  feld: ['#EDCF70', '#B8963F'],
  dorf: ['#8CC069', '#5E8F45'],
  berg: ['#B9C0B8', '#868E86'],
  wasser: ['#7CC4E4', '#4E93B5'],
  wueste: ['#EBD3A0', '#BF9E63'],
  mist: ['#C9D6D8', '#9FB1B4']
};
/* was auf einer Kachel steht, um ihre Mitte (0,0) gezeichnet */
const MINI_TOP = {
  wald: '<path d="M-9 0l5-13 5 13z" fill="#2F6B45"/><path d="M1 3l6-15 6 15z" fill="#3A8051"/><path d="M-3 5l4-10 4 10z" fill="#2F6B45"/>',
  wiese:
    '<circle cx="-8" cy="-2" r="2" fill="#F6EBD2"/><circle cx="2" cy="2" r="2" fill="#F2A7B5"/><circle cx="9" cy="-4" r="2" fill="#FFD15C"/><circle cx="-1" cy="-7" r="1.6" fill="#F6EBD2"/>',
  feld: '<path d="M-13 2l10-9M-6 3.5l10-9M1 5l10-9" stroke="#C99A2E" stroke-width="2" stroke-linecap="round" fill="none"/>',
  dorf: '<path d="M-7 4v-9l7-6 7 6v9z" fill="#F6EBD2"/><path d="M-9 -5l9-8 9 8z" fill="#D9573F"/>',
  berg: '<path d="M-14 4l11-24 8 13 5-7 8 18z" fill="#E7ECE8"/>',
  wasser: '<path d="M-12 -2q4-4 8 0t8 0M-6 4q4-4 8 0t8 0" stroke="#F3EFE2" stroke-width="1.8" stroke-linecap="round" fill="none"/>',
  wueste:
    '<path d="M-14 3q8-11 15-3 5-6 12 3z" fill="#D9B77A"/><path d="M6 0v-12M6-7h-4v-4M6-5h4v-4" stroke="#5E8F45" stroke-width="2" stroke-linecap="round" fill="none"/>',
  mist: ''
};
function miniTile(type, x, y) {
  const [top, side] = MINI[type],
    p = pts => pts.map(([a, b]) => (x + a).toFixed(1) + ',' + (y + b).toFixed(1)).join(' ');
  return (
    `<polygon points="${p([
      [20.8, 0],
      [0, 6.7],
      [-20.8, 0],
      [-20.8, 11],
      [0, 17.7],
      [20.8, 11]
    ])}" fill="${side}"/>` +
    `<polygon points="${p([
      [20.8, 0],
      [0, 6.7],
      [-20.8, 0],
      [-20.8, -13.5],
      [0, -20.2],
      [20.8, -13.5]
    ])}" fill="${top}"/>` +
    `<g transform="translate(${x} ${(y - 7).toFixed(1)})">${MINI_TOP[type]}</g>`
  );
}
/* eine kleine Insel aus drei Kacheln; im Dunst ohne Zeichnung */
function miniIsle(type, mist) {
  const t = mist ? 'mist' : type;
  return (
    '<svg viewBox="-46 -40 92 76" aria-hidden="true">' +
    '<ellipse cx="0" cy="30" rx="30" ry="4" fill="rgba(20,50,59,.16)"/>' +
    miniTile(t, -20.8, -6) +
    miniTile(t, 20.8, -6) +
    miniTile(t, 0, 14.1) +
    '</svg>'
  );
}
const miniHome = () =>
  '<svg viewBox="-46 -40 92 76" aria-hidden="true"><ellipse cx="0" cy="24" rx="20" ry="3.5" fill="rgba(20,50,59,.16)"/>' +
  miniTile('wiese', 0, 6) +
  '<path d="M0 -1v-22" stroke="#14323B" stroke-width="2" stroke-linecap="round"/><path d="M1 -23l13 5-13 5z" fill="#E9C46A"/></svg>';
/* der Ballon der Ladeanimation zeigt, wo man gerade ist */
const miniBalloon = () =>
  '<svg class="rtBalloon" viewBox="100 20 40 54" aria-hidden="true"><path d="M120 22c-11 0-18 8-18 17 0 8 7 15 13 19h10c6-4 13-11 13-19 0-9-7-17-18-17z" fill="#F6EBD2"/><path d="M120 22c-5 0-8 8-8 17 0 8 3 15 5 19h6c2-4 5-11 5-19 0-9-3-17-8-17z" fill="#D9573F"/><path d="M115 58l1 6M125 58l-1 6" stroke="#14323B" stroke-width="1"/><rect x="115" y="64" width="10" height="7" rx="1.5" fill="#A98558"/></svg>';
/* das Wegstück von einer Station zur nächsten: ein Bogen von der einen Seite zur anderen */
const miniPath = (fromRight, walked) =>
  `<svg class="rtPath${walked ? ' on' : ''}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M${fromRight ? 72 : 28} 0C${fromRight ? 72 : 28} 55 ${fromRight ? 28 : 72} 45 ${fromRight ? 28 : 72} 100" fill="none" vector-effect="non-scaling-stroke"/></svg>`;

/* ---------- Medaillen: ein Sechseck je Errungenschaft und Stufe, mit eigenem Zeichen ---------- */
const MEDAL_TINT = [
  ['#3B5560', '#2A424C', '#7E9499'], // noch nicht erreicht
  ['#E3A77C', '#A9623A', '#5A2E14'], // Bronze
  ['#EEF2F3', '#9FAEB3', '#3B4A50'], // Silber
  ['#F8E08E', '#D2A035', '#5C3F06'] // Gold
];
/* Zeichen der Errungenschaften, um die Mitte (0,0); `c` ist die Zeichenfarbe */
const MEDAL_SIGN = {
  isles: c =>
    `<path d="M-11 -1l11-5 11 5-11 5z" fill="${c}"/><path d="M-11 1v5l11 5 11-5v-5l-11 5z" fill="${c}" opacity=".6"/><path d="M0 -6v-8l6 3-6 3" fill="${c}"/>`,
  tiles: c =>
    `<path d="M0 -12l9 5-9 5-9-5z" fill="${c}"/><path d="M-9 -3l9 5 9-5v3l-9 5-9-5z" fill="${c}" opacity=".75"/><path d="M-9 4l9 5 9-5v3l-9 5-9-5z" fill="${c}" opacity=".5"/>`,
  quests: c => `<path d="M0 -13l3.6 8 8.6 1-6.4 6 1.8 8.6L0 6.4l-7.6 4.2 1.8-8.6-6.4-6 8.6-1z" fill="${c}"/>`,
  finds: c => `<path d="M0 -14q2 11 12 14-10 3-12 14-2-11-12-14 10-3 12-14z" fill="${c}"/><circle cx="9" cy="-9" r="2" fill="${c}"/>`,
  stages: c =>
    `<path d="M-11 11q2-10 11-11t11-11" stroke="${c}" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="1 5" fill="none"/><circle cx="-11" cy="11" r="3.2" fill="${c}"/><path d="M11 -11v-4l-7 2z" fill="${c}"/><circle cx="11" cy="-11" r="3.2" fill="${c}"/>`,
  best: c =>
    `<path d="M-12 8l-2-16 8 7 6-12 6 12 8-7-2 16z" fill="${c}"/><rect x="-12" y="10" width="24" height="3" rx="1.5" fill="${c}"/>`,
  move: c => `<path d="M3 -14l-12 16h8l-3 12 13-17h-8z" fill="${c}"/>`,
  area: c =>
    `<path d="M-7 -11l6 3.5v7l-6 3.5-6-3.5v-7z" fill="${c}"/><path d="M7 -11l6 3.5v7l-6 3.5-6-3.5v-7z" fill="${c}" opacity=".8"/><path d="M0 1l6 3.5v7l-6 3.5-6-3.5v-7z" fill="${c}" opacity=".6"/>`,
  daily: c =>
    `<circle r="6" fill="${c}"/><path d="M0 -13v-2M0 13v2M-13 0h-2M13 0h2M-9.2 -9.2l-1.4-1.4M9.2 9.2l1.4 1.4M9.2 -9.2l1.4-1.4M-9.2 9.2l-1.4 1.4" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/>`,
  streak: c => `<path d="M0 -15q9 8 9 17a9 9 0 0 1-18 0q0-4 3-7 1 4 3 4 0-8 3-14z" fill="${c}"/>`,
  meets: c => `<circle cy="-8" r="5" fill="${c}"/><path d="M-10 13q0-13 10-13t10 13z" fill="${c}"/>`
};
function medalSvg(id, tier) {
  const [a, b, ink] = MEDAL_TINT[tier],
    g = 'md' + id + tier;
  return (
    `<svg class="mdl${tier ? '' : ' off'}" viewBox="-30 -34 60 68" aria-hidden="true">` +
    `<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>` +
    `<path d="M0 -32L27.7 -16V16L0 32-27.7 16V-16z" fill="url(#${g})"/>` +
    `<path d="M0 -25L21.7 -12.5V12.5L0 25-21.7 12.5V-12.5z" fill="none" stroke="${ink}" stroke-opacity=".35" stroke-width="1.5"${tier ? '' : ' stroke-dasharray="2 3"'}/>` +
    `<g transform="translate(0 -2)">${MEDAL_SIGN[id](ink)}</g>` +
    [0, 1, 2]
      .slice(0, tier)
      .map((k, i, all) => `<circle cx="${(i - (all.length - 1) / 2) * 6}" cy="19.5" r="1.7" fill="${ink}"/>`)
      .join('') +
    '</svg>'
  );
}
