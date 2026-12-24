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
  MEET_SIZE = 1.3; // etwas größer als die Dorfbewohner, aber im Maß der Landschaft
let meetAt = Infinity, // ab diesem Zug darf die Figur erscheinen
  meetDone = false, // auf dieser Insel schon begegnet
  meetFig = null, // { group, ring, q, r, type, x, y, z, ph, gone }
  gameMeet = null; // für die Abschlusskarte: { name, bonus, fresh }
const meetCount = () => Object.keys(ENCOUNTERS).filter(t => stats.meet && stats.meet[t]).length;
// eine kleine Figur aus einfachen Körpern: Beine, Rock, Arme, Kopf, Hut und das, was sie bei sich trägt
function meetBuild(E, type) {
  const g = new THREE.Group(),
    part = (geo, color, x, y, z, rz, rx) => {
      const m = new THREE.Mesh(geo, mat(color));
      m.position.set(x, y, z);
      if (rz) m.rotation.z = rz;
      if (rx) m.rotation.x = rx;
      m.castShadow = true;
      g.add(m);
      return m;
    },
    cyl = (r0, r1, h, n) => new THREE.CylinderGeometry(r0, r1, h, n || 8),
    box = (w, h, d) => new THREE.BoxGeometry(w, h, d),
    WOOD = '#6B5238',
    SKIN = '#F0C9A4',
    onWater = type === 'wasser' || type === 'fluss';
  if (onWater) {
    // ein kleines Floß, sonst stünde sie im Wasser
    part(box(0.2, 0.018, 0.13), '#8B6B4A', 0, -0.004, 0);
    part(cyl(0.012, 0.012, 0.2, 6), WOOD, 0, 0.004, 0.06, Math.PI / 2);
    part(cyl(0.012, 0.012, 0.2, 6), WOOD, 0, 0.004, -0.06, Math.PI / 2);
  }
  part(cyl(0.011, 0.011, 0.055, 6), '#3B3A36', -0.014, 0.03, 0); // Beine
  part(cyl(0.011, 0.011, 0.055, 6), '#3B3A36', 0.014, 0.03, 0);
  part(cyl(0.024, 0.04, 0.085, 10), E.coat, 0, 0.098, 0); // Rock
  part(cyl(0.026, 0.026, 0.012, 10), E.belt || '#3B3A36', 0, 0.078, 0);
  part(cyl(0.007, 0.007, 0.06, 5), E.coat, -0.034, 0.108, 0, 0.35); // Arme
  part(cyl(0.007, 0.007, 0.06, 5), E.coat, 0.034, 0.108, 0, -0.35);
  part(new THREE.SphereGeometry(0.008, 6, 5), SKIN, -0.044, 0.082, 0);
  part(new THREE.SphereGeometry(0.008, 6, 5), SKIN, 0.044, 0.082, 0);
  part(new THREE.SphereGeometry(0.026, 12, 9), SKIN, 0, 0.165, 0); // Kopf
  const brim = r => part(cyl(r, r, 0.006, 12), E.hat, 0, 0.184, 0);
  if (type === 'wald') {
    // Pilzhut, Korb am Arm, ein Pilz in der Hand
    part(new THREE.SphereGeometry(0.036, 12, 6, 0, TAU, 0, Math.PI / 2), E.hat, 0, 0.178, 0);
    part(new THREE.SphereGeometry(0.006, 5, 4), '#FFFFFF', 0.014, 0.205, 0.012);
    part(new THREE.SphereGeometry(0.006, 5, 4), '#FFFFFF', -0.016, 0.198, -0.01);
    part(cyl(0.022, 0.016, 0.026, 8), '#A9803F', -0.052, 0.07, 0);
    part(cyl(0.004, 0.004, 0.018, 5), '#F3EAD6', 0.046, 0.094, 0);
    part(new THREE.SphereGeometry(0.011, 8, 5, 0, TAU, 0, Math.PI / 2), '#C8452F', 0.046, 0.102, 0);
  } else if (type === 'wiese') {
    // Schlapphut und Hirtenstab mit Krümme
    brim(0.04);
    part(cyl(0.02, 0.024, 0.02, 10), E.hat, 0, 0.196, 0);
    part(cyl(0.005, 0.005, 0.2, 5), WOOD, 0.05, 0.1, 0);
    part(new THREE.TorusGeometry(0.013, 0.004, 5, 10, Math.PI), WOOD, 0.037, 0.2, 0);
  } else if (type === 'feld') {
    // Strohhut und Heugabel
    brim(0.046);
    part(cyl(0.017, 0.022, 0.018, 10), E.hat, 0, 0.195, 0);
    part(cyl(0.005, 0.005, 0.2, 5), WOOD, 0.05, 0.1, 0);
    part(box(0.036, 0.005, 0.005), '#7C8588', 0.05, 0.2, 0);
    for (const dx of [-0.016, 0, 0.016]) part(cyl(0.003, 0.003, 0.03, 4), '#7C8588', 0.05 + dx, 0.216, 0);
  } else if (type === 'dorf') {
    // Schirmmütze, Umhängetasche und ein Brief
    part(cyl(0.026, 0.027, 0.018, 12), E.hat, 0, 0.192, 0);
    part(box(0.03, 0.004, 0.02), '#1F3560', 0, 0.185, 0.03);
    part(box(0.012, 0.045, 0.036), '#8A5A2B', -0.046, 0.08, 0);
    part(box(0.004, 0.09, 0.006), '#8A5A2B', -0.012, 0.12, 0.027, 0.75);
    part(box(0.022, 0.015, 0.002), '#FBF8EE', 0.05, 0.088, 0.004);
  } else if (type === 'berg') {
    // Wollmütze mit Bommel, Rucksack und Pickel
    part(new THREE.SphereGeometry(0.029, 10, 6, 0, TAU, 0, Math.PI / 2), E.hat, 0, 0.176, 0);
    part(new THREE.SphereGeometry(0.009, 6, 5), '#D2452F', 0, 0.208, 0);
    part(box(0.04, 0.05, 0.026), '#4F6B3A', 0, 0.112, -0.034);
    part(cyl(0.004, 0.004, 0.13, 5), WOOD, 0.05, 0.075, 0);
    part(box(0.04, 0.006, 0.006), '#7C8588', 0.05, 0.14, 0);
  } else if (type === 'wasser') {
    // Südwester, lange Angel mit Schnur und Schwimmer
    brim(0.04);
    part(new THREE.SphereGeometry(0.027, 10, 6, 0, TAU, 0, Math.PI / 2), E.hat, 0, 0.184, 0);
    part(cyl(0.003, 0.004, 0.26, 5), WOOD, 0.11, 0.16, 0, -0.95);
    part(cyl(0.0015, 0.0015, 0.2, 4), '#FBF8EE', 0.216, 0.135, 0);
    part(new THREE.SphereGeometry(0.008, 6, 5), '#D2452F', 0.216, 0.03, 0);
  } else if (type === 'wueste') {
    // Turban, Umhang und Wanderstab
    part(new THREE.SphereGeometry(0.031, 10, 7), E.hat, 0, 0.186, 0).scale.y = 0.7;
    part(box(0.05, 0.09, 0.008), '#E8D9B5', 0, 0.105, -0.03);
    part(cyl(0.005, 0.005, 0.21, 5), WOOD, 0.05, 0.105, 0);
  } else {
    // Fährmann: Schiffermütze und langes Ruder
    part(cyl(0.026, 0.028, 0.016, 12), E.hat, 0, 0.19, 0);
    part(box(0.028, 0.004, 0.018), '#16233F', 0, 0.184, 0.03);
    part(cyl(0.005, 0.005, 0.27, 5), WOOD, 0.06, 0.1, 0, -0.2);
    part(box(0.02, 0.06, 0.005), WOOD, 0.036, -0.02, 0, -0.2);
  }
  // ein flacher, pulsierender Ring am Boden zeigt: hier lässt sich jemand antippen
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.085, 0.105, 28),
    new THREE.MeshBasicMaterial({ color: '#F6CF57', transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = onWater ? 0.012 : 0.006;
  g.add(ring);
  return [g, ring];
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
    off = t.type === 'berg' ? 0.74 : 0.6, // am Fuß des Bergs, sonst zwischen Mitte und Rand
    [group, ring] = meetBuild(ENCOUNTERS[t.type], t.type);
  meetFig = {
    group,
    ring,
    q: t.q,
    r: t.r,
    type: t.type,
    x: cx + Math.cos(a) * off,
    y: t.type === 'wasser' || t.type === 'fluss' ? -0.1 : 0, // auf dem Boden der Kachel, auf Wasser auf einem Floß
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
    pts.meet += bonus;
    popup(f.x, f.y + 0.4, f.z, '+' + bonus, true, 0);
  }
  sfxUi('swap');
  celebrate(
    E.name,
    (fresh ? 'Neu in den Begegnungen' : 'Schön, dich wiederzusehen') + (bonus ? ` · +${bonus} Punkte` : ''),
    0,
    'Begegnung',
    '❖'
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
    f.group.position.y = f.y + Math.sin(k * Math.PI) * 0.12;
    f.group.scale.setScalar(MEET_SIZE * (1 - k * k));
    f.group.rotation.y += 0.35;
    return;
  }
  f.group.position.y = f.y + (f.y < 0 ? Math.sin(t * 1.6 + f.ph) * 0.006 : 0); // an Land steht sie fest, das Floß schaukelt leicht
  f.group.rotation.y = Math.sin(t * 0.7 + f.ph) * 0.5;
  const p = 0.5 + 0.5 * Math.sin(t * 3 + f.ph);
  f.ring.material.opacity = 0.3 + 0.6 * p;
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
