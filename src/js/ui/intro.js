/* ---------- Intro: eine Insel baut sich von selbst auf, bis man startet ---------- */
let introDark = false;
function startIntro() {
  $('introJournal').textContent = 'Reisekarte';
  $('introNext').textContent = nextText();
  $('introFree').textContent = arrived() ? 'Weiterreisen' : 'Reise beginnen';
  buildWelcome();
  // Grund zum Wiederkommen: die Insel des Tages mit ihrer Regel, ob sie heute schon gespielt ist und die Serie
  $('introDaily').hidden = !modeOpen('daily');
  $('introDaily').textContent =
    `Insel des Tages · ${dailyRule(todayNumber()).short} · ` +
    (stats.dailyDate === today() ? `heute ${stats.dailyBest} Punkte` : 'heute noch offen') +
    (stats.streak > 1 && (stats.lastDaily === today() || stats.lastDaily === dayBefore(today())) ? ` · Serie ${stats.streak} Tage` : '');
  $('introModesBtn').textContent = Object.keys(MODES).filter(modeOpen).length > 1 ? 'Freie Insel und mehr' : 'Freie Insel';
  demo = true;
  document.body.classList.add('intro-on');
  $('intro').hidden = false;
  newGame('free');
  if (!RM) demoTimer = setInterval(demoStep, 1150);
}
/* Willkommen: wer zum ersten Mal ankommt, wischt durch drei Blätter, die zeigen, was dieses Spiel ausmacht */
const WELCOME = [
  [
    'Kacheln, die sich mögen',
    'Jede Kachel bringt Punkte für passende Nachbarn. Manche verwandeln sich dabei.',
    () =>
      '<svg viewBox="-46 -36 92 66" aria-hidden="true"><ellipse cx="0" cy="26" rx="40" ry="4" fill="rgba(20,50,59,.16)"/>' +
      miniTile('wald', -21.5, 4) +
      miniTile('dorf', 21.5, 4) +
      '<g class="wcSpark"><circle cx="0" cy="-22" r="10" fill="#E9C46A"/><path d="M0 -27v10M-5 -22h10" stroke="#14323B" stroke-width="2.2" stroke-linecap="round"/></g></svg>'
  ],
  [
    'Eine Reise über sieben Inseln',
    'Jede hat ihr eigenes Licht, ihre Musik und drei Etappen.',
    () => '<span class="wcIsles">' + miniIsle('wald') + miniIsle('feld') + miniIsle('berg') + '<i>' + miniBalloon() + '</i></span>'
  ],
  [
    'In deinem Tempo',
    'Kein Zeitdruck. Leg an, schau der Insel zu und komm wieder, wann du magst.',
    () =>
      '<svg viewBox="-46 -36 92 66" aria-hidden="true"><circle class="wcSun" cx="30" cy="-20" r="11" fill="#E9C46A"/><ellipse cx="0" cy="26" rx="22" ry="3.5" fill="rgba(20,50,59,.16)"/>' +
      miniTile('wiese', 0, 8) +
      '<path d="M0 1v-22" stroke="#14323B" stroke-width="2" stroke-linecap="round"/><path d="M1 -21l13 5-13 5z" fill="#D9573F"/></svg>'
  ]
];
let wcAt = 0;
function buildWelcome() {
  const first = !arrived(),
    track = $('wcTrack');
  $('welcome').hidden = !first;
  $('intro').classList.toggle('first', first);
  if (!first) return;
  track.innerHTML = WELCOME.map(
    ([title, text, art], k) =>
      `<section class="wcSlide" aria-label="${k + 1} von ${WELCOME.length}"><span class="wcArt">${art()}</span><b>${title}</b><small>${text}</small></section>`
  ).join('');
  $('wcDots').innerHTML = WELCOME.map(() => '<i></i>').join('');
  track.scrollLeft = 0;
  wcShow(0);
}
function wcShow(k) {
  wcAt = k;
  [...$('wcDots').children].forEach((d, i) => d.classList.toggle('on', i === k));
  [...$('wcTrack').children].forEach((sl, i) => sl.classList.toggle('on', i === k));
  $('introFree').textContent = k < WELCOME.length - 1 ? 'Weiter' : 'Reise beginnen';
}
$('wcTrack').addEventListener(
  'scroll',
  () => {
    const t = $('wcTrack'),
      k = Math.max(0, Math.min(WELCOME.length - 1, Math.round(t.scrollLeft / (t.clientWidth || 1))));
    if (k !== wcAt) wcShow(k);
  },
  { passive: true }
);
$('wcTrack').addEventListener('keydown', ev => {
  const d = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
  if (d) wcGo(wcAt + d);
});
function wcGo(k) {
  const t = $('wcTrack');
  k = Math.max(0, Math.min(WELCOME.length - 1, k));
  if (t.scrollTo) t.scrollTo({ left: k * t.clientWidth, behavior: RM ? 'auto' : 'smooth' });
  wcShow(k);
}
/* der Hauptknopf blättert weiter, bis das letzte Blatt erreicht ist; gibt true zurück, solange er nur blättert */
function welcomeStep() {
  if ($('welcome').hidden || wcAt >= WELCOME.length - 1) return false;
  wcGo(wcAt + 1);
  return true;
}
function demoStep() {
  if (!demo) return;
  if (tiles.length > 22 || remaining <= 2) {
    newGame('free');
    return;
  }
  const cells = [...frontier.values()].sort((a, b) => b.g - a.g),
    c = cells[Math.floor(Math.random() * Math.min(3, cells.length))];
  if (c) place(c.q, c.r);
}
function endIntro(m) {
  demo = false;
  clearInterval(demoTimer);
  $('intro').hidden = true;
  $('settings').hidden = true;
  document.body.classList.remove('intro-on');
  newGame(m);
  startMusic();
}
$('introDaily').addEventListener('click', () => endIntro('daily'));
