/* ---------- Stürmische Insel: in festen Abständen reißt ein Sturm die ungeschützteste Randkachel fort ---------- */
const STORM_EVERY = 6,
  STORM_COST = 25, // Punkte, die eine fortgerissene Kachel kostet
  STORM_SAFE = 30; // Lohn, wenn der Sturm nichts zu fassen bekommt
const stormIn = () => STORM_EVERY - (placed % STORM_EVERY);
// Berge und Wälder brechen den Wind
const sheltered = t => {
  const ns = neighbours(t.q, t.r);
  return ns.some(n => n.type === 'berg') || ns.filter(n => n.type === 'wald').length >= 2;
};
// bleibt die Insel ein Stück, wenn diese Kachel fehlt?
function holdsWithout(gone) {
  const rest = tiles.filter(t => t !== gone);
  if (!rest.length) return false;
  const seen = new Set([key(rest[0].q, rest[0].r)]),
    todo = [rest[0]];
  while (todo.length) {
    const t = todo.pop();
    for (const n of neighbours(t.q, t.r)) {
      const k = key(n.q, n.r);
      if (n === gone || seen.has(k)) continue;
      seen.add(k);
      todo.push(n);
    }
  }
  return seen.size === rest.length;
}
// die Kachel mit den meisten freien Seiten; bei Gleichstand die zuletzt gelegte
function stormVictim() {
  let best = null,
    open = 2; // erst ab drei freien Seiten greift der Wind
  for (const t of tiles) {
    if (t.opt || sheltered(t)) continue;
    const free = 6 - neighbours(t.q, t.r).length;
    if ((free > open || (free === open && best)) && holdsWithout(t)) {
      best = t;
      open = free;
    }
  }
  return best;
}
function storm() {
  const t = stormVictim();
  if (settings.sound && audio()) noise(ac.currentTime + 0.05, 1.1, 0.22, sfxBus, 'bandpass', 420, 180, 0.8);
  if (!t) {
    score += STORM_SAFE;
    pts.storm += STORM_SAFE;
    hud();
    celebrate('Der Sturm zieht vorbei', `Alles liegt geschützt · +${STORM_SAFE} Punkte`, 300, 'Stürmische Insel', '≋');
    $('say').textContent = `Der Sturm zieht vorbei, nichts geht verloren. ${STORM_SAFE} Punkte dazu.`;
    return;
  }
  const [x, z] = pos(t.q, t.r),
    name = (RBY[t.type + t.v] || TYPES[t.type]).name;
  settle();
  tiles.splice(tiles.indexOf(t), 1);
  map.delete(key(t.q, t.r));
  pts.storm -= Math.min(score, STORM_COST);
  score = Math.max(0, score - STORM_COST);
  lastMove = null; // über einen Sturm hinweg lässt sich kein Zug zurücknehmen
  rebuildAll();
  refreshFrontier();
  measure();
  hud();
  popup(x, 0.9, z, `Sturm −${STORM_COST}`, true, 0);
  celebrate('Sturm', `${name} fortgerissen · −${STORM_COST} Punkte`, 300, 'Stürmische Insel', '≋');
  $('say').textContent = `Ein Sturm hat ${name} fortgerissen.`;
}
on('placed', () => {
  if (mode !== 'storm' || over || demo || placed % STORM_EVERY) return;
  storm();
});
