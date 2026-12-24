/* ---------- Menü und Inselcode ---------- */
const menu = $('menu');
function menuInfo() {
  $('menuAgainInfo').textContent = cfg().name;
  $('journeyLbl').textContent = journeyLabel();
  $('openPhoto').hidden = !stats.games || demo;
  $('openGallery').hidden = !(Array.isArray(stats.gallery) && stats.gallery.length);
  $('openMiles').hidden = !stats.games;
  // eine Gruppe ohne sichtbaren Eintrag verschwindet samt Überschrift
  for (const group of menu.querySelectorAll('.menuGroup')) group.hidden = ![...group.querySelectorAll('button')].some(b => !b.hidden);
  $('menuModes').querySelector('span').textContent =
    Object.keys(MODES).filter(modeOpen).length > 1 ? 'Freie Insel und mehr' : 'Freie Insel';
  $('codeNow').textContent = islandCode();
  $('codeNote').hidden = mode === 'zen' || demo;
  $('codeMsg').textContent = '';
  $('statsText').textContent =
    `${stats.games} ${stats.games === 1 ? 'Insel' : 'Inseln'} gebaut · ${stats.quests} ${stats.quests === 1 ? 'Auftrag' : 'Aufträge'} erfüllt` +
    (stats.streak ? ` · Tagesserie ${stats.streak}` : '');
}
const shareLink = () => (VERSION === 'dev' ? islandCode() : location.origin + location.pathname + '?insel=' + islandCode());
$('codeCopy').addEventListener('click', () => {
  const msg = $('codeMsg');
  try {
    navigator.clipboard.writeText(shareLink()).then(
      () => {
        msg.textContent = VERSION === 'dev' ? 'Code kopiert.' : 'Link kopiert.';
      },
      () => {
        msg.textContent = 'Kopieren nicht möglich.';
      }
    );
  } catch (e) {
    msg.textContent = 'Kopieren nicht möglich.';
  }
});
$('codeForm').addEventListener('submit', ev => {
  ev.preventDefault();
  const raw = $('codeIn').value,
    pc = parseCode(raw.includes('insel=') ? raw.split('insel=')[1].split('&')[0] : raw);
  if (!pc) {
    $('codeMsg').textContent = 'Diesen Code kenne ich nicht. Er sieht aus wie free-1a2b3c.';
    return;
  }
  menu.hidden = true;
  $('codeIn').value = '';
  if (demo) {
    demo = false;
    clearInterval(demoTimer);
    $('intro').hidden = true;
    document.body.classList.remove('intro-on');
  }
  newGame(pc.mode, pc.base);
  startMusic();
});
$('menuBtn').addEventListener('click', () => {
  menu.hidden = !menu.hidden;
  if (!menu.hidden) menuInfo();
});
canvas.addEventListener('pointerdown', () => {
  menu.hidden = true;
});
