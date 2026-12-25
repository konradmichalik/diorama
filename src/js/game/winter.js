/* ---------- Winter: das Wasser ist gefroren, also ruht alles, was darauf schwimmt; dafür stehen Schneemänner auf der Insel ---------- */
const isWinter = () => !!shownSeason && shownSeason.key === 'winter';
const snowmen = new Map(); // Kachelschlüssel → Figur
const SNOW = { white: null, coal: null, carrot: null, wood: null, red: null };
function snowmanBuild(seed) {
  if (!SNOW.white) {
    SNOW.white = mat('#F7FAFB');
    SNOW.coal = mat('#2B2B2E');
    SNOW.carrot = mat('#E8843A');
    SNOW.wood = mat('#6B4A33');
    SNOW.red = mat('#C8402F');
  }
  const g = new THREE.Group(),
    rand = rng((seed ^ 0x5a0f11) >>> 0),
    ball = (r, y, sy) => {
      const m = add(new THREE.SphereGeometry(r, 12, 9), SNOW.white, 0, y, 0, g);
      m.scale.y = sy;
      return m;
    };
  ball(0.075, 0.062, 0.86);
  ball(0.055, 0.155, 0.9);
  ball(0.04, 0.228, 1);
  // Kohleaugen, Knöpfe, Möhre
  for (const [x, y] of [
    [-0.014, 0.238],
    [0.014, 0.238]
  ])
    add(new THREE.SphereGeometry(0.0055, 6, 5), SNOW.coal, x, y, 0.036, g, false);
  for (const y of [0.135, 0.165]) add(new THREE.SphereGeometry(0.006, 6, 5), SNOW.coal, 0, y, 0.054, g, false);
  const nose = add(new THREE.ConeGeometry(0.008, 0.04, 6), SNOW.carrot, 0, 0.226, 0.054, g, false);
  nose.rotation.x = Math.PI / 2;
  // Arme aus Zweigen
  for (const s of [-1, 1]) {
    const arm = add(new THREE.CylinderGeometry(0.004, 0.004, 0.09, 5), SNOW.wood, s * 0.078, 0.172, 0, g);
    arm.rotation.z = s * (-1.05 - rand() * 0.3);
  }
  // Hut oder Schal, je nach Laune
  if (rand() < 0.6) {
    add(new THREE.CylinderGeometry(0.044, 0.044, 0.006, 12), SNOW.coal, 0, 0.262, 0, g);
    add(new THREE.CylinderGeometry(0.027, 0.029, 0.04, 12), SNOW.coal, 0, 0.284, 0, g);
  }
  const scarf = add(new THREE.TorusGeometry(0.035, 0.009, 6, 14), SNOW.red, 0, 0.196, 0, g);
  scarf.rotation.x = Math.PI / 2;
  g.rotation.y = rand() * TAU;
  g.userData.born = performance.now();
  g.scale.setScalar(0.001);
  return g;
}
/* Welche Kacheln einen Schneemann tragen: etwa jede vierte Wiese und jedes vierte Dorf, mindestens einer, sobald es eine solche Kachel gibt */
let winterNext = 0;
function stepWinter(now) {
  // frisch gebaute wachsen kurz aus dem Schnee
  for (const g of snowmen.values()) {
    const k = Math.min(1, (performance.now() - g.userData.born) / 600);
    if (g.scale.x < 1.35) g.scale.setScalar(Math.max(0.001, 1.35 * (1 - Math.pow(1 - k, 3))));
  }
  if (now < winterNext) return;
  winterNext = now + 0.5;
  const want = new Map();
  if (isWinter()) {
    const pool = tiles.filter(t => (t.type === 'wiese' || t.type === 'dorf') && t.opt !== 'home');
    let picked = pool.filter(t => t.seed % 4 === 0);
    if (!picked.length && pool.length) picked = [pool[0]];
    for (const t of picked) want.set(key(t.q, t.r), t);
  }
  for (const [k, g] of snowmen) {
    const t = want.get(k);
    if (t && map.get(k) === t && g.userData.seed === t.seed) continue;
    scene.remove(g);
    g.traverse(o => o.geometry && o.geometry.dispose());
    snowmen.delete(k);
  }
  for (const [k, t] of want) {
    if (snowmen.has(k) || (t.built && anims.includes(t.built))) continue; // erst wenn die Kachel gelandet ist
    const g = snowmanBuild(t.seed),
      [cx, cz] = pos(t.q, t.r),
      a = (t.seed % 360) * (Math.PI / 180),
      d = t.type === 'dorf' ? 0.68 : 0.45;
    g.userData.seed = t.seed;
    g.position.set(cx + Math.cos(a) * d, 0, cz + Math.sin(a) * d);
    scene.add(g);
    snowmen.set(k, g);
  }
  if (snowmen.size || want.size) renderer.shadowMap.needsUpdate = true;
}
