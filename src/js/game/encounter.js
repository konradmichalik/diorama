/* ---------- Begegnungen: einmal je Insel taucht eine kleine Figur auf einer passenden Kachel auf. Wer sie antippt, bekommt einen kleinen Bonus und einen Eintrag in der Sammlung. ---------- */
const ENCOUNTERS = {
  wald: { name: 'Pilzsammlerin', coat: '#E7D3A1', hat: '#C8452F' },
  wiese: { name: 'Schäfer', coat: '#B5532E', hat: '#EFE6CC' },
  feld: { name: 'Bäuerin', coat: '#3F6FA8', hat: '#E2B84A' },
  dorf: { name: 'Briefträger', coat: '#2F4F8F', hat: '#F2C14E' },
  berg: { name: 'Bergsteigerin', coat: '#D2452F', hat: '#F4F1E8' },
  wasser: { name: 'Angler', coat: '#D9A21B', hat: '#2E6E8E' },
  wueste: { name: 'Karawanenführerin', coat: '#3E7C8A', hat: '#B4472E' },
  fluss: { name: 'Fährmann', coat: '#D4572F', hat: '#2F4F8F' }
};
const MEET_BONUS = 20,
  MEET_SIZE = 1.7; // größer als die Dorfbewohner, damit man sie auch am Telefon findet
let meetAt = Infinity, // ab diesem Zug darf die Figur erscheinen
  meetDone = false, // auf dieser Insel schon begegnet
  meetFig = null, // { group, ring, q, r, type, x, y, z, ph, gone }
  gameMeet = null; // für die Abschlusskarte: { name, bonus, fresh }
const meetCount = () => Object.keys(ENCOUNTERS).filter(t => stats.meet && stats.meet[t]).length;
function meetBuild(E) {
  const g = new THREE.Group(),
    part = (geo, color, x, y, z) => {
      const m = new THREE.Mesh(geo, mat(color));
      m.position.set(x, y, z);
      m.castShadow = true;
      g.add(m);
      return m;
    };
  part(new THREE.CylinderGeometry(0.1, 0.12, 0.03, 10), '#8B6B4A', 0, 0.015, 0); // kleiner Steg, trägt auch auf Wasser
  part(new THREE.ConeGeometry(0.075, 0.2, 8), E.coat, 0, 0.13, 0);
  part(new THREE.SphereGeometry(0.048, 10, 8), '#F0C9A4', 0, 0.255, 0);
  part(new THREE.ConeGeometry(0.07, 0.07, 8), E.hat, 0, 0.32, 0);
  const stick = part(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 5), '#5A4632', 0.09, 0.17, 0);
  stick.rotation.z = -0.18;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.16, 0.24, 28),
    new THREE.MeshBasicMaterial({ color: '#F6CF57', transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.012;
  g.add(ring);
  // schwebendes Zeichen über dem Kopf: hier lässt sich etwas antippen
  const mark = new THREE.Mesh(new THREE.OctahedronGeometry(0.045), new THREE.MeshBasicMaterial({ color: '#F6CF57' }));
  mark.position.y = 0.5;
  g.add(mark);
  return [g, ring, mark];
}
function meetClear() {
  if (!meetFig) return;
  scene.remove(meetFig.group);
  meetFig.group.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) o.material.dispose();
  });
  meetFig = null;
}
// eine Kachel mitten auf der Insel, am liebsten mit einer Figur, die noch in der Sammlung fehlt
function meetSpawn() {
  const cands = tiles.filter(t => ENCOUNTERS[t.type] && neighbours(t.q, t.r).length >= 4);
  if (!cands.length) return;
  const fresh = cands.filter(t => !(stats.meet && stats.meet[t.type])),
    pool = fresh.length ? fresh : cands,
    t = pool[Math.floor(Math.random() * pool.length)],
    [cx, cz] = pos(t.q, t.r),
    a = Math.random() * TAU,
    off = 0.62,
    [group, ring, mark] = meetBuild(ENCOUNTERS[t.type]);
  meetFig = {
    group,
    ring,
    mark,
    q: t.q,
    r: t.r,
    type: t.type,
    x: cx + Math.cos(a) * off,
    y: t.type === 'berg' ? 0.3 : 0.05,
    z: cz + Math.sin(a) * off,
    ph: Math.random() * TAU,
    gone: 0
  };
  group.position.set(meetFig.x, meetFig.y, meetFig.z);
  group.scale.setScalar(MEET_SIZE);
  scene.add(group);
  $('say').textContent = 'Auf der Insel ist jemand aufgetaucht.';
  tipOnce('meet', 'Auf der Insel ist jemand aufgetaucht. Dreh die Insel, such die kleine Figur im goldenen Ring und tippe sie an.');
}
function meetGreet() {
  const f = meetFig;
  if (!f || f.gone) return false;
  const E = ENCOUNTERS[f.type],
    bonus = mode === 'daily' || mode === 'zen' ? 0 : MEET_BONUS, // die Insel des Tages bleibt vergleichbar
    fresh = !(stats.meet && stats.meet[f.type]);
  stats.meet = stats.meet || {};
  stats.meet[f.type] = (stats.meet[f.type] || 0) + 1;
  saveStats();
  meetDone = true;
  gameMeet = { name: E.name, bonus, fresh };
  f.gone = performance.now();
  if (bonus) {
    score += bonus;
    popup(f.x, f.y + 0.45, f.z, '+' + bonus, true, 0);
  }
  sfxUi('swap');
  celebrate(
    E.name,
    (fresh ? 'Neu in den Begegnungen' : 'Schön, dich wiederzusehen') + (bonus ? ` · +${bonus} Punkte` : ''),
    0,
    'Begegnung',
    '☺'
  );
  $('say').textContent = `Begegnung: ${E.name}.`;
  hud();
  if (!tut && /aufgetaucht/.test($('coachText').textContent)) $('coach').hidden = true; // der Tipp dazu hat sich erledigt
  if (RM) meetClear();
  return true;
}
// ein Tipp nahe der Figur gilt ihr, nicht dem Feld dahinter
function meetTap(ev) {
  if (!meetFig || meetFig.gone) return false;
  const rect = canvas.getBoundingClientRect(),
    [sx, sy, sz] = toScreen(meetFig.x, meetFig.y + 0.18 * MEET_SIZE, meetFig.z);
  if (sz >= 1 || Math.hypot(ev.clientX - rect.left - sx, ev.clientY - rect.top - sy) > 34) return false;
  return meetGreet();
}
function stepMeet(t) {
  const f = meetFig;
  if (!f) return;
  if (!map.get(key(f.q, f.r))) return meetClear(); // Kachel zurückgenommen oder vom Sturm fortgerissen: später neu
  if (f.gone) {
    const k = (performance.now() - f.gone) / 520;
    if (k >= 1) return meetClear();
    f.group.position.y = f.y + Math.sin(k * Math.PI) * 0.35;
    f.group.scale.setScalar(MEET_SIZE * (1 - k * k));
    f.group.rotation.y += 0.35;
    return;
  }
  f.group.position.y = f.y + Math.abs(Math.sin(t * 2.2 + f.ph)) * 0.02;
  f.group.rotation.y = Math.sin(t * 0.7 + f.ph) * 0.5;
  const p = 0.5 + 0.5 * Math.sin(t * 3 + f.ph);
  f.ring.material.opacity = 0.5 + 0.5 * p;
  f.mark.position.y = 0.5 + 0.04 * Math.sin(t * 2.4 + f.ph);
  f.mark.rotation.y = t * 1.6;
  f.ring.scale.setScalar(1 + 0.25 * p);
}
on('newGame', () => {
  meetClear();
  meetDone = false;
  gameMeet = null;
  const deck = cfg().deck;
  meetAt = demo || tutGame || mode === 'zen' || !isFinite(deck) ? Infinity : Math.floor(deck * (0.4 + Math.random() * 0.3));
});
on('placed', () => {
  if (over || demo || meetDone || meetFig || placed < meetAt) return;
  meetSpawn();
});
on('finished', () => {
  if (meetFig && !meetFig.gone) meetClear(); // unbemerkt geblieben: sie zieht weiter
});
