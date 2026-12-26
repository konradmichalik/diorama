/* ---------- Ruhe: die fertige Insel ohne Bedienelemente. „Zuschauen“ lässt Tageslauf, Wetter und Musik laufen, der „Zeitraffer“ baut die Insel noch einmal Kachel für Kachel auf. ---------- */
let calm = null, // 'watch' | 'lapse'
  calmT0 = 0;
const lapse = { t0: 0, dur: 0, n: 0 };
function enterCalm(kind) {
  calm = kind;
  calmT0 = T;
  menu.hidden = true;
  document.body.classList.add('calm');
  document.body.classList.toggle('lapsing', kind === 'lapse');
  for (const m of marks) m.visible = false;
  outlines.visible = false;
  controls.autoRotate = !RM;
  $('calmExit').hidden = false;
  $('calmExit').textContent = kind === 'lapse' ? 'Überspringen' : 'Zurück';
  layoutView();
  if (kind === 'watch') wx.wait = Math.min(wx.wait, 25); // das Wetter soll sich bald zeigen
}
function exitCalm() {
  if (!calm) return;
  if (calm === 'lapse' && (anims.length || tiles.some(t => !t.built || !t.built.shown))) {
    rebuildAll(); // mittendrin abgebrochen: alles steht sofort wieder an seinem Platz. Lief der Zeitraffer durch, ist nichts zu tun
  }
  for (const g of snowmen.values()) g.visible = true;
  glow.cap = Infinity;
  calm = null;
  document.body.classList.remove('calm', 'lapsing');
  $('calmExit').hidden = true;
  layoutView(); // die Abschlusskarte ist wieder da: die Insel rückt zurück nach oben
  controls.autoRotate = over ? !RM : settings.spin && !RM;
  refreshFrontier();
}
/* Tageslicht in der Ruhe: beim Zuschauen ein langsamer Tageslauf hin und zurück, im Zeitraffer vom Morgen in den Abend */
function calmDay() {
  if (calm === 'lapse') return 0.08 + 0.62 * Math.min(1, (performance.now() / 1000 - lapse.t0) / lapse.dur);
  return 0.08 + 0.92 * (0.5 - 0.5 * Math.cos(((T - calmT0) / 300) * TAU));
}
function playLapse() {
  if (RM || calm || !over || !tiles.length) return;
  enterCalm('lapse');
  clearFeasts();
  const n = tiles.length,
    step = Math.min(0.34, 9 / n),
    now = performance.now() / 1000;
  resetWorld();
  holes = 0;
  tiles.forEach((t, i) => {
    construct(t, true, 1.7, 1 + i * step);
    t.built.lapse = i;
    for (const s of t.built.smoke) s.m.visible = false;
  });
  glow.cap = 0;
  Object.assign(lapse, { t0: now, dur: 1 + n * step + 1.8, n });
}
/* eine Kachel ist an der Reihe: ihr Rauch und ihre Lichter gehören ab jetzt dazu */
function lapseShow(a) {
  a.shown = true;
  for (const s of a.smoke || []) s.m.visible = true;
  glow.cap = a.g1;
  sfxLapse(a.lapse, lapse.n);
}
function stepCalm(now) {
  if (calm !== 'lapse') return;
  for (const [k, g] of snowmen) {
    const t = map.get(k);
    g.visible = !(t && t.built && t.built.lapse !== undefined && !t.built.shown);
  }
  if (now - lapse.t0 > lapse.dur) exitCalm();
}
$('lapse').addEventListener('click', playLapse);
$('watch').addEventListener('click', () => !calm && over && enterCalm('watch'));
$('calmExit').addEventListener('click', exitCalm);
on('newGame', () => calm && exitCalm());
