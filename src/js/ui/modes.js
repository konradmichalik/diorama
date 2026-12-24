/* ---------- Spielart wählen: ein eigener Schirm, vom Intro und aus dem Menü ---------- */

function openModes() {
  modeButtons($('modeCards'), (m, l) => {
    if (demo) {
      $('modesBox').hidden = true;
      endIntro(m);
    } else if (startMode(m, l)) $('modesBox').hidden = true;
  });
  menu.hidden = true;
  $('settings').hidden = true;
  $('modesBox').hidden = false;
  $('mbClose').focus();
}
$('mbClose').addEventListener('click', () => {
  $('modesBox').hidden = true;
});
$('introModesBtn').addEventListener('click', () => (Object.keys(MODES).filter(modeOpen).length > 1 ? openModes() : endIntro('free')));
$('menuModes').addEventListener('click', () =>
  Object.keys(MODES).filter(modeOpen).length > 1 ? openModes() : startMode('free', $('menuModes').querySelector('span'))
);
$('menuAgain').addEventListener('click', () => startMode(mode, $('menuAgainInfo')));
/* Symbole der Spielarten: eine feine Linie in einer Farbe, die Farbe kommt aus dem Umfeld */
const MODEICON = {
  free: '<svg viewBox="0 0 32 36" aria-hidden="true"><polygon points="16,2 29.5,9.5 29.5,26.5 16,34 2.500,26.500 2.500,9.500" fill="none" stroke="currentColor" stroke-width="1.400" stroke-linejoin="round" opacity=".55"/><path d="M16 10l6 10.500H10z" fill="currentColor"/><path d="M16 20.500v5" stroke="currentColor" stroke-width="1.800" stroke-linecap="round"/></svg>',
  daily:
    '<svg viewBox="0 0 32 36" aria-hidden="true"><polygon points="16,2 29.5,9.5 29.5,26.5 16,34 2.500,26.500 2.500,9.500" fill="none" stroke="currentColor" stroke-width="1.400" stroke-linejoin="round" opacity=".55"/><circle cx="16" cy="18" r="4" fill="currentColor"/><g stroke="currentColor" stroke-width="1.600" stroke-linecap="round"><path d="M16 9.500v2M16 24.500v2M7.500 18h2M22.500 18h2M10 12l1.400 1.400M20.600 22.600L22 24M22 12l-1.400 1.400M11.400 22.600L10 24"/></g></svg>',
  seasons:
    '<svg viewBox="0 0 32 36" aria-hidden="true"><polygon points="16,2 29.5,9.5 29.5,26.5 16,34 2.500,26.500 2.500,9.500" fill="none" stroke="currentColor" stroke-width="1.400" stroke-linejoin="round" opacity=".55"/><g fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round"><path d="M16 9.500v17M8.600 13.800l14.800 8.400M23.400 13.800L8.600 22.200"/><path d="M13.500 11.500L16 13.500l2.500-2M13.500 24.500l2.500-2 2.500 2"/></g></svg>',
  short:
    '<svg viewBox="0 0 32 36" aria-hidden="true"><polygon points="16,2 29.5,9.5 29.5,26.5 16,34 2.500,26.500 2.500,9.500" fill="none" stroke="currentColor" stroke-width="1.400" stroke-linejoin="round" opacity=".55"/><path d="M18 9l-6.500 10h4.500l-1.500 8 7-10.500h-4.500z" fill="currentColor"/></svg>',
  tight:
    '<svg viewBox="0 0 32 36" aria-hidden="true"><polygon points="16,2 29.5,9.5 29.5,26.5 16,34 2.500,26.500 2.500,9.500" fill="none" stroke="currentColor" stroke-width="1.400" stroke-linejoin="round" opacity=".55"/><polygon points="16,11 22,14.500 22,21.500 16,25 10,21.500 10,14.500" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round"/><circle cx="16" cy="18" r="1.800" fill="currentColor"/></svg>',
  storm:
    '<svg viewBox="0 0 32 36" aria-hidden="true"><polygon points="16,2 29.5,9.5 29.5,26.5 16,34 2.500,26.500 2.500,9.500" fill="none" stroke="currentColor" stroke-width="1.400" stroke-linejoin="round" opacity=".55"/><g fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round"><path d="M8.5 14.5c2-1.6 4-1.600 6 0s4 1.600 6 0 3-1.300 4-.6"/><path d="M8.5 19c2-1.600 4-1.600 6 0s4 1.600 6 0"/><path d="M11 23.500c1.700-1.300 3.400-1.300 5 0s3.300 1.300 5 0"/></g></svg>',
  zen: '<svg viewBox="0 0 32 36" aria-hidden="true"><polygon points="16,2 29.5,9.5 29.5,26.5 16,34 2.500,26.500 2.500,9.500" fill="none" stroke="currentColor" stroke-width="1.400" stroke-linejoin="round" opacity=".55"/><g fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round"><path d="M11 21.500a5 5 0 0 1 10 0"/><path d="M8 21.500a8 8 0 0 1 16 0" opacity=".6"/><path d="M8 25h16"/></g><circle cx="16" cy="21.500" r="1.600" fill="currentColor"/></svg>'
};
function modeOpen(m) {
  return !MODES[m].hidden && stagesDone() >= (MODES[m].need || 0);
} // Insel des Tages und Zen kommen mit den ersten Etappen dazu
function modeButtons(box, onPick, skip) {
  box.replaceChildren(
    ...Object.keys(MODES)
      .filter(m => m !== skip && modeOpen(m))
      .map(m => {
        const b = document.createElement('button'),
          ic = document.createElement('span'),
          l = document.createElement('span'),
          i = document.createElement('small'),
          bst = stats.bestBy[m];
        b.className = 'modeBtn';
        l.textContent = MODES[m].name;
        l.className = 'mName';
        ic.className = 'mIcon';
        ic.innerHTML = MODEICON[m] || '';
        i.textContent =
          m === 'daily'
            ? `Heute: ${dailyRule(todayNumber()).label}` + (stats.dailyDate === today() ? ` · gespielt mit ${stats.dailyBest} Punkten` : '')
            : MODES[m].info + (bst ? ` · Bestwert ${bst}` : '');
        b.title = MODES[m].info;
        b.append(ic, l, i);
        b.addEventListener('click', () => onPick(m, l));
        return b;
      })
  );
}
let armed = { id: '', t: 0 };
function startMode(m, lbl) {
  if (placed > 0 && !over && !(armed.id === m && performance.now() - armed.t < 3000)) {
    armed = { id: m, t: performance.now() };
    lbl.textContent = 'Laufende Insel verwerfen?';
    setTimeout(() => {
      lbl.textContent = MODES[m].name;
    }, 3000);
    return false;
  }
  armed = { id: '', t: 0 };
  menu.hidden = true;
  newGame(m);
  startMusic();
  return true;
}
$('otherMode').addEventListener('click', openJournal);
