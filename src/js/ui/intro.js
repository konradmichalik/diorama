/* ---------- Intro: eine Insel baut sich von selbst auf, bis man startet ---------- */
function startIntro() {
  $('introJournal').textContent = 'Reisekarte';
  $('introNext').textContent = nextText();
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
