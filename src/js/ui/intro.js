/* ---------- Intro: eine Insel baut sich von selbst auf, bis man startet ---------- */
let introDark = false;
function startIntro() {
  $('introJournal').textContent = 'Reisekarte';
  $('introNext').textContent = nextText();
  $('introWhy').hidden = arrived(); // wer zum ersten Mal ankommt, erfährt in drei Zeilen, was dieses Spiel ausmacht
  $('introNext').hidden = !arrived();
  $('introFree').textContent = arrived() ? 'Weiterreisen' : 'Reise beginnen';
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
