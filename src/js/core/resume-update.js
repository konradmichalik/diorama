/* ---------- Stand der Partie und Aktualisierung: die Web-App auf dem Home-Bildschirm hat kein Neuladen, also prüft das Spiel selbst ---------- */
const VERSION = /*VERSION*/ 'dev';
const snap = () => ({
  tiles: tiles.map(({ q, r, type, opt, seed, v, big }) => ({ q, r, type, opt, seed, v, big: big ? 1 : 0 })),
  gifted: { ...gifted },
  time: Math.round(runTime),
  queue,
  remaining,
  score,
  pts,
  placed,
  over,
  mode,
  quests,
  questsDone,
  questLv,
  ts: tileSt.s,
  qs: questSt.s,
  zenType,
  zenDay,
  bag,
  lastTypes,
  runBase,
  camp,
  campHit,
  meet: meetDone
});
// Service Worker nur in der veröffentlichten Fassung: er hält Spiel, Bibliothek und Schriften für den Start ohne Netz vor
if (VERSION !== 'dev' && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
let newBuild = '';
function checkUpdate(manual) {
  const note = $('versionNote');
  if (VERSION === 'dev') {
    if (manual) note.textContent = 'In dieser Ansicht gibt es keine Aktualisierungen.';
    return;
  }
  if (manual) note.textContent = 'Suche …';
  let stamp = '';
  fetch('version.json?t=' + Date.now(), { cache: 'no-store' })
    .then(r => {
      stamp = r.headers.get('last-modified') || ''; // wann die ausgelieferte Fassung zuletzt geändert wurde
      return r.ok ? r.json() : null;
    })
    .then(v => {
      if (v && v.build === VERSION && stamp) {
        // dies ist die eigene Fassung: ihr Datum merken, damit es auch ohne Netz und nach einer neueren Veröffentlichung stimmt
        try {
          localStorage.setItem('diorama-built', JSON.stringify({ build: VERSION, date: stamp }));
        } catch (e) {}
        showBuilt();
      }
      if (!v || !v.build || v.build === VERSION) {
        if (manual) note.textContent = 'Du spielst die neueste Version.';
        return;
      }
      newBuild = String(v.build).replace(/[^\w.-]/g, '');
      let tried = '';
      try {
        tried = sessionStorage.getItem('diorama-tried') || '';
      } catch (e) {}
      if (tried === newBuild) {
        if (manual) note.textContent = 'Die neue Version wird noch verteilt. Bitte in ein paar Minuten erneut versuchen.';
        return;
      }
      if (manual) note.textContent = 'Neue Version gefunden.';
      if (demo) applyUpdate();
      else $('update').hidden = false;
    })
    .catch(() => {
      if (manual) note.textContent = 'Keine Verbindung.';
    });
}
function applyUpdate() {
  try {
    sessionStorage.setItem('diorama-tried', newBuild);
    if (!demo && !over && placed > 0) localStorage.setItem('diorama-resume', JSON.stringify(snap()));
  } catch (e) {}
  location.replace(location.pathname + '?v=' + newBuild);
}
function takeResume() {
  try {
    const raw = localStorage.getItem('diorama-resume');
    if (!raw) return null;
    localStorage.removeItem('diorama-resume');
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}
$('updateBtn').addEventListener('click', applyUpdate);
$('updateLater').addEventListener('click', () => {
  $('update').hidden = true;
});
$('checkUpdate').addEventListener('click', () => checkUpdate(true));
/* Über insularium: Version und Datum der eigenen Fassung */
function showBuilt() {
  let seen = null;
  try {
    seen = JSON.parse(localStorage.getItem('diorama-built') || 'null');
  } catch (e) {}
  const d = seen && seen.build === VERSION ? new Date(seen.date) : null;
  $('aboutVersion').textContent = VERSION === 'dev' ? 'Vorschau' : VERSION;
  $('aboutDate').textContent =
    d && !isNaN(d)
      ? d.toLocaleDateString('de-DE', { day: 'numeric', month: 'short', year: 'numeric' })
      : VERSION === 'dev'
        ? '–'
        : 'noch nicht bekannt';
}
showBuilt();
$('openAbout').addEventListener('click', () => {
  menuInfo(); // füllt auch die Zeile mit gebauten Inseln und erfüllten Aufträgen
  menu.hidden = true;
  if (!$('aboutIsles').firstChild) $('aboutIsles').innerHTML = ['wald', 'feld', 'berg', 'wasser', 'wueste'].map(t => miniIsle(t)).join('');
  $('versionNote').textContent = '';
  $('aboutBox').hidden = false;
  $('aboutClose').focus();
  checkUpdate(false); // holt nebenbei das Datum, falls es noch fehlt
});
// Einladung und Einführung liegen auf dieser Seite; wer sie öffnet, verlässt sie
$('openShare').addEventListener('click', () => {
  $('aboutBox').hidden = true;
});
$('aboutClose').addEventListener('click', () => {
  $('aboutBox').hidden = true;
});
/* iOS beendet die App im Hintergrund ohne Vorwarnung: die laufende Insel wird beim Verlassen gesichert und beim nächsten Start fortgesetzt */
function keepRunning() {
  try {
    if (!demo && !over && !tut && placed > 0) localStorage.setItem('diorama-resume', JSON.stringify(snap()));
    else localStorage.removeItem('diorama-resume');
  } catch (e) {}
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) keepRunning();
  else checkUpdate(false);
});
addEventListener('pagehide', keepRunning);
setInterval(() => checkUpdate(false), 20 * 60 * 1000);
setTimeout(() => checkUpdate(false), 4000);
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => (demo ? {} : snap()));
const boot = data => start(data && Array.isArray(data.tiles) && data.tiles.length ? data : takeResume() || {});
if (hot && hot.ready) hot.ready(boot);
else boot((hot && hot.data) || {});
