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
/* Die bedrohte Kachel trägt ein warnendes Sechseck, das umso stärker pulsiert, je näher der Sturm ist */
const stormMark = new THREE.Mesh(
    markGeo,
    new THREE.MeshBasicMaterial({ color: '#E8703A', transparent: true, opacity: 0, depthWrite: false })
  ),
  stormRim = new THREE.LineSegments(
    markEdges,
    new THREE.LineBasicMaterial({ color: '#C7441E', transparent: true, opacity: 0, depthWrite: false })
  );
stormMark.renderOrder = stormRim.renderOrder = 3;
stormMark.scale.set(1.06, 1, 1.06);
stormRim.scale.set(1.08, 1, 1.08);
stormMark.visible = stormRim.visible = false;
scene.add(stormMark, stormRim);
let stormAt = null;
function markStorm() {
  stormAt = mode === 'storm' && !over && !demo ? stormVictim() : null;
  stormMark.visible = stormRim.visible = !!stormAt;
  if (!stormAt) return;
  const [x, z] = pos(stormAt.q, stormAt.r);
  stormMark.position.set(x, 0.03, z);
  stormRim.position.set(x, 0.045, z);
}
/* gale: wie nah und wie heftig der Sturm ist, 0 bis 1; färbt Himmel und Licht und zerrt an Halmen und Wipfeln */
function stepStorm(dt) {
  const on = mode === 'storm' && !demo,
    near = on && !over ? 1 - (stormIn() - 1) / (STORM_EVERY - 1) : 0,
    to = on ? (over ? 0.3 : 0.5 + 0.5 * near * near) : 0;
  gale += (to - gale) * Math.min(1, dt * 0.8);
  if (!on && stormRain) {
    stormRain = false;
    if (wx.kind === 'rain' && wx.forced) wx.hold = 0; // der Regen gehört zur Stürmischen Insel und bleibt dort
  }
  galeFlash = Math.max(0, galeFlash - dt * 1.6);
  windAmp.value = 1 + 2.6 * gale + 1.5 * galeFlash;
  if (stormAt) {
    const pulse = 0.5 + 0.5 * Math.sin(T * (2.2 + 4 * near));
    stormMark.material.opacity = (0.26 + 0.34 * near) * (0.6 + 0.4 * pulse);
    stormRim.material.opacity = 0.7 + 0.3 * pulse;
  }
  stormMark.visible = stormRim.visible = !!stormAt && !photo && !calm;
  // kurz vor dem Sturm setzt Regen ein, wenn das Wetter nicht abgeschaltet ist
  if (on && !over && stormIn() <= 2 && settings.weather && !RM && quality.level >= 1 && wx.kind !== 'rain') {
    startWeather('rain', true);
    stormRain = true;
  }
}
/* Eine Kachel wird fortgerissen: erst rüttelt der Wind an ihr, dann hebt sie ab und fliegt davon */
let stormRain = false;
const TEAR = 1.5;
function stepTear(a, now) {
  const k = Math.max(0, Math.min(1, (now - a.t0) / TEAR)),
    shake = k < 0.4 ? Math.sin(k * 70) * 0.035 * (k / 0.4) : 0,
    e = Math.max(0, (k - 0.4) / 0.6),
    dx = shake + e * e * 9,
    dy = Math.abs(shake) * 0.6 + e * (2 - e) * 1.9,
    dz = e * e * -3.5;
  a.g.position.set(dx, dy, dz);
  a.wg.position.set(dx, dy, dz);
  for (const rg of a.ranges) {
    const arr = rg.p.im.instanceMatrix.array;
    arr.set(rg.base, rg.s * 16);
    for (let i = 0, n = rg.base.length / 16; i < n; i++) {
      const o = (rg.s + i) * 16;
      arr[o + 12] += dx;
      arr[o + 13] += dy;
      arr[o + 14] += dz;
    }
    rg.p.touch(rg.s, rg.s + rg.base.length / 16);
  }
  if (k >= 1) {
    a.done = true;
    rebuildAll();
    measure();
    markStorm();
  }
}
function storm() {
  const t = stormVictim();
  if (settings.sound && audio()) noise(ac.currentTime + 0.05, 1.6, 0.26, sfxBus, 'bandpass', 420, 180, 0.8);
  galeFlash = 1;
  wx.hold = Math.min(wx.hold, 8); // der Regen zieht mit dem Sturm ab
  if (!t) {
    score += STORM_SAFE;
    pts.storm += STORM_SAFE;
    hud();
    celebrate('Der Sturm zieht vorbei', `Alles liegt geschützt · +${STORM_SAFE} Punkte`, 300, 'Stürmische Insel', '≋');
    $('say').textContent = `Der Sturm zieht vorbei, nichts geht verloren. ${STORM_SAFE} Punkte dazu.`;
    return;
  }
  const [x, z] = pos(t.q, t.r),
    name = (RBY[t.type + t.v] || TYPES[t.type]).name,
    fly = t.built && !RM && t.built.ranges;
  settle();
  tiles.splice(tiles.indexOf(t), 1);
  map.delete(key(t.q, t.r));
  pts.storm -= Math.min(score, STORM_COST);
  score = Math.max(0, score - STORM_COST);
  lastMove = null; // über einen Sturm hinweg lässt sich kein Zug zurücknehmen
  if (fly) anims.push(Object.assign(t.built, { tear: true, done: false, t0: performance.now() / 1000 + 0.25 }));
  else rebuildAll();
  refreshFrontier();
  measure();
  hud();
  popup(x, 0.9, z, `Sturm −${STORM_COST}`, true, fly ? 900 : 0);
  celebrate('Sturm', `${name} fortgerissen · −${STORM_COST} Punkte`, fly ? 1200 : 300, 'Stürmische Insel', '≋');
  $('say').textContent = `Ein Sturm hat ${name} fortgerissen.`;
}
/* Der Sturm kommt, wenn die gelegte Kachel gelandet ist: erst der eigene Zug mit all seinen Folgen, dann der Wind */
let stormDue = 0;
on('placed', () => {
  if (mode !== 'storm' || over || demo || placed % STORM_EVERY) return;
  if (remaining <= 0 || RM) return storm(); // mit der letzten Kachel zählt er noch vor der Wertung
  clearTimeout(stormDue);
  stormDue = setTimeout(() => {
    if (mode === 'storm' && !over && !demo) storm();
  }, 700);
});
on('newGame', () => clearTimeout(stormDue));
