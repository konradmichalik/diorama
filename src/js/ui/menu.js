/* ---------- Menü ---------- */
const menu = $('menu');
function menuInfo() {
  $('menuAgainInfo').textContent = cfg().name;
  $('journeyLbl').textContent = journeyLabel();
  $('openPhoto').hidden = !stats.games || demo;
  $('openMiles').hidden = !stats.games;
  // eine Gruppe ohne sichtbaren Eintrag verschwindet samt Überschrift
  for (const group of menu.querySelectorAll('.menuGroup')) group.hidden = ![...group.querySelectorAll('button')].some(b => !b.hidden);
  $('menuModes').querySelector('span').textContent =
    Object.keys(MODES).filter(modeOpen).length > 1 ? 'Freie Insel und mehr' : 'Freie Insel';
  $('statsText').textContent =
    `${stats.games} ${stats.games === 1 ? 'Insel' : 'Inseln'} gebaut · ${stats.quests} ${stats.quests === 1 ? 'Auftrag' : 'Aufträge'} erfüllt` +
    (stats.streak ? ` · Tagesserie ${stats.streak}` : '');
}
$('menuBtn').addEventListener('click', () => {
  menu.hidden = !menu.hidden;
  if (!menu.hidden) menuInfo();
});
canvas.addEventListener('pointerdown', () => {
  menu.hidden = true;
});
