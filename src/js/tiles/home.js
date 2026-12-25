/* ---------- Ankerplatz: die einmalige Startkachel mit dem Ballon ---------- */
/* Sondervarianten (Kirche, Mühle, Boot) bleiben, wie sie sind; sonst entscheidet der Seed */
/* Der Ankerplatz: mit dem Ballon kommt man an, hier beginnt jede Insel */
M.balloon = mat('#ffffff', { vertexColors: true, flatShading: false, roughness: 0.75 });
M.pennant = mat('#ffffff', { vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 });
/* Für jede ganz bereiste Insel hängt ein Wimpel in ihrer Farbe an der Ballonleine */
const PENNANT = {
  wald: '#3F8F4A',
  wiese: '#9BD25C',
  feld: '#EBC24F',
  dorf: '#D9573F',
  berg: '#AEB6BC',
  wasser: '#4FA6D8',
  wueste: '#E8B66A'
};
const isleDone = t => [0, 1, 2].every(i => campDone(t, i));
animated.homes = [];
function buildHome(g, P, cx, cz, rand, kind) {
  const live = W.main && !demo,
    st = live && mode === 'camp' && camp ? STAGES[camp.type][camp.i] : null,
    snowy = !!st && st.season === 'winter',
    night = live && !!(gameRule() || {}).night;
  add(new THREE.CylinderGeometry(0.27, 0.28, 0.012, 24), M.path, 0, 0.006, 0.12, g, false);
  const tent = add(new THREE.ConeGeometry(0.17, 0.2, 4), M.sail, -0.38, 0.1, 0.2, g);
  tent.rotation.y = 0.6;
  part('timber', P, -0.38, 0.11, 0.2, 0.012, 0.23, 0.012);
  for (let k = 0; k < 7; k++) rockAt(cx + 0.02 + Math.cos(k * 0.9) * 0.07, 0, cz + 0.32 + Math.sin(k * 0.9) * 0.07, 0.26, rand, 0.62);
  L.flower.push({ m: m4(cx + 0.02, 0.03, cz + 0.32, 1.5, 1.2, 1.5), c: col('#F2A23C') });
  W.main && addGlow(new THREE.Vector3(cx + 0.02, 0.07, cz + 0.32));
  part('wood', P, 0.42, 0.11, 0.3, 0.016, 0.22, 0.016);
  part('woodLight', P, 0.45, 0.185, 0.3, 0.12, 0.034, 0.012, 0.3);
  part('woodLight', P, 0.39, 0.135, 0.3, 0.11, 0.03, 0.012, -0.4);
  for (const [bx, bz] of [
    [-0.12, 0.42],
    [-0.05, 0.47]
  ])
    add(new THREE.CylinderGeometry(0.03, 0.026, 0.06, 12), M.wood, bx, 0.03, bz, g);
  const b = new THREE.Group();
  b.position.set(0.06, 0, -0.22);
  g.add(b);
  const env = new THREE.SphereGeometry(0.21, 24, 14),
    p = env.attributes.position,
    cols = new Float32Array(p.count * 3),
    a = col('#D9573F'),
    c2 = col('#F6EBD2'),
    c3 = col('#E9C46A'),
    white = col('#F7FAFC');
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i),
      stripe = Math.floor((Math.atan2(p.getZ(i), p.getX(i)) + Math.PI) / (TAU / 8) + 0.001) % 2,
      c = snowy && y > 0.1 + (stripe ? 0.03 : 0) ? white : y > 0.185 ? c3 : stripe ? a : c2; // im Winter liegt Schnee auf der Hülle
    if (y < 0) p.setXYZ(i, p.getX(i) * (1 + y * 1.6), y * 1.25, p.getZ(i) * (1 + y * 1.6));
    cols[i * 3] = c.r;
    cols[i * 3 + 1] = c.g;
    cols[i * 3 + 2] = c.b;
  }
  env.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  env.computeVertexNormals();
  add(env, M.balloon, 0, 0.86, 0, b);
  add(new THREE.BoxGeometry(0.11, 0.08, 0.11), M.wood, 0, 0.42, 0, b);
  add(new THREE.BoxGeometry(0.125, 0.014, 0.125), M.woodLight, 0, 0.465, 0, b);
  for (const sx of [-0.045, 0.045])
    for (const sz of [-0.045, 0.045]) add(new THREE.CylinderGeometry(0.003, 0.003, 0.17, 4), M.timber, sx, 0.55, sz, b, false);
  const peg = new THREE.Vector3(0.24, 0.02, 0.2),
    from = new THREE.Vector3(0, 0.39, 0),
    dir = peg.clone().sub(from),
    rope = add(new THREE.CylinderGeometry(0.003, 0.003, dir.length(), 4), M.timber, 0, 0, 0, g, false);
  rope.position.copy(from).add(peg).multiplyScalar(0.5).add(b.position);
  rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  part('timber', P, 0.06 + 0.24, 0.025, -0.22 + 0.2, 0.022, 0.05, 0.022);
  if (night) {
    // Nachtetappen: eine Laterne am Korb
    add(new THREE.CylinderGeometry(0.002, 0.002, 0.03, 4), M.timber, 0.07, 0.445, 0, b, false);
    add(new THREE.BoxGeometry(0.024, 0.032, 0.024), winMat, 0.07, 0.415, 0, b, false);
    addGlow(new THREE.Vector3(cx + b.position.x + 0.07, 0.415, cz + b.position.z));
  }
  const flags = live ? DEST.filter(d => isleDone(d.type)) : [];
  if (flags.length) {
    const top = from.clone().add(b.position),
      along = dir.clone().normalize(),
      side = new THREE.Vector3(-along.z, 0, along.x).normalize(),
      pos = [],
      cols2 = [];
    flags.forEach((d, k) => {
      const p = top.clone().addScaledVector(dir, 0.13 + k * 0.115),
        c = col(PENNANT[d.type]);
      // zwei gekreuzte Dreiecke: so ist der Wimpel aus jeder Blickrichtung zu sehen
      for (const v of [along, side]) {
        pos.push(p.x - v.x * 0.024, p.y - v.y * 0.024, p.z - v.z * 0.024);
        pos.push(p.x + v.x * 0.024, p.y + v.y * 0.024, p.z + v.z * 0.024);
        pos.push(p.x, p.y - 0.066, p.z);
      }
      for (let i = 0; i < 6; i++) cols2.push(c.r, c.g, c.b);
    });
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    fg.setAttribute('color', new THREE.Float32BufferAttribute(cols2, 3));
    fg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    fg.computeVertexNormals();
    add(fg, M.pennant, 0, 0, 0, g, false);
  }
  if (W.main && fuseOn) fuse(b, new Set()); // Korb, Seile und Laterne des Ballons zu wenigen Teilen bündeln; die Gruppe selbst bleibt beweglich
  W.main && animated.homes.push({ b, rope, ph: rand() * 6 });
  /* Der Lagerplatz bleibt derselbe, seine Umgebung richtet sich nach der Insel der Reise */
  const clear = [
    [0, 0.12, 0.3],
    [-0.38, 0.2, 0.2],
    [0.06, -0.22, 0.14]
  ];
  if (kind === 'wald') {
    for (const [tx, tz] of [
      [0.52, -0.38],
      [-0.55, -0.25],
      [-0.2, -0.6]
    ])
      pine(cx + tx, 0, cz + tz, 0.8 + rand() * 0.5, rand);
    // Holzstapel und ein paar Pilze
    for (let k = 0; k < 5; k++) {
      const log = add(
        new THREE.CylinderGeometry(0.022, 0.024, 0.17, 8),
        M.wood,
        -0.6 + (k % 3) * 0.047 + (k > 2 ? 0.024 : 0),
        0.024 + (k > 2 ? 0.04 : 0),
        0.38,
        g
      );
      log.rotation.x = Math.PI / 2;
    }
    for (let i = 0; i < 6; i++) {
      const [x, z] = randHex(rand, 0.85),
        sc = 0.8 + rand() * 0.6;
      L.mstem.push({ m: m4(cx + x, 0.012 * sc, cz + z, sc, sc, sc) });
      L.mcap.push({ m: m4(cx + x, 0.024 * sc, cz + z, sc, sc, sc), c: col('#C8402F') });
    }
    tufts(cx, cz, rand, 60, '#4F8F40', clear);
  } else if (kind === 'berg') {
    for (let i = 0; i < 9; i++) {
      const a = 2.6 + i * 0.42,
        d = 0.62 + rand() * 0.2;
      rockAt(cx + Math.cos(a) * d, 0, cz + Math.sin(a) * d, 0.7 + rand() * 1.3, rand);
    }
    // Steinmännchen als Wegzeichen
    for (let k = 0; k < 4; k++) rockAt(cx + 0.5, k * 0.034, cz - 0.05, 0.62 - k * 0.13, rand, 0.7);
    pine(cx - 0.56, 0, cz - 0.28, 0.6, rand);
    pine(cx + 0.5, 0, cz - 0.42, 0.5, rand);
    tufts(cx, cz, rand, 34, '#7A9A5E', clear);
  } else if (kind === 'wasser') {
    // ein Kahn an Land gezogen, daneben Schilf
    const boat = add(new THREE.SphereGeometry(0.1, 14, 8, 0, TAU, 0, Math.PI / 2), M.wood, 0.5, 0.012, -0.34, g);
    boat.scale.set(1.5, 0.5, 0.62);
    boat.rotation.y = 0.5;
    part('woodLight', P, 0.5, 0.062, -0.34, 0.26, 0.008, 0.012, 0.5);
    for (let i = 0; i < 14; i++) {
      const a = 3.4 + rand() * 1.6,
        d = (0.72 + rand() * 0.14) * A,
        h = 0.7 + rand() * 0.8,
        x = Math.cos(a) * d,
        z = Math.sin(a) * d;
      L.reed.push({
        m: m4(cx + x, 0.09 * h, cz + z, 1, h, 1, 0, (rand() - 0.5) * 0.2, (rand() - 0.5) * 0.2),
        c: shade('#6C9A4A', rand, 0.3)
      });
      if (rand() < 0.5) L.cat.push({ m: m4(cx + x, 0.18 * h, cz + z, 1, 1, 1), c: col('#5A3B28') });
    }
    leafTree(cx - 0.55, cz - 0.25, 1 + rand() * 0.3, rand);
    tufts(cx, cz, rand, 70, '#64A349', clear);
    flowers(cx, cz, rand, 10, ['#FFFFFF', '#9CC8F0']);
  } else if (kind === 'wueste') {
    // Rast in einer kleinen Oase: Sand unter dem Lager, Palmen und ein Kaktus
    add(new THREE.CylinderGeometry(0.72, 0.74, 0.008, 28), M.sand, 0, 0.004, 0.05, g, false);
    DCX = cx;
    DCZ = cz;
    palm(g, 0.52, -0.38, 1.1, rand);
    palm(g, -0.55, -0.22, 0.9, rand);
    cactus(g, 0.6, 0.12, 0.7, rand, true);
    // ein Sonnensegel über einem Teppich
    for (const sx of [-0.1, 0.1])
      for (const sz of [-0.075, 0.075])
        part('timber', P, -0.2 + sx, 0.085 + (sx > 0 ? 0.012 : -0.012), -0.42 + sz, 0.01, 0.17 + (sx > 0 ? 0.024 : -0.024), 0.01);
    part('plain', P, -0.2, 0.172, -0.42, 0.25, 0.005, 0.19, 0, 0, 0.12, col('#F6EBD2'));
    part('plain', P, -0.2, 0.1745, -0.42, 0.05, 0.005, 0.192, 0, 0, 0.12, col('#D9573F'));
    part('plain', P, -0.2, 0.012, -0.42, 0.16, 0.004, 0.11, 0, 0, 0, col('#B5523B'));
    tufts(cx, cz, rand, 26, '#A9A25A', [[0, 0.05, 0.74]]);
  } else if (kind === 'feld') {
    for (const [hx, hz, r] of [
      [0.5, -0.36, 0.3],
      [0.62, -0.2, 1.4],
      [-0.56, -0.28, 0.8]
    ])
      add(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 16), M.hay, hx, 0.07, hz, g).rotation.set(0, r, Math.PI / 2);
    leafTree(cx - 0.3, cz - 0.6, 0.9 + rand() * 0.3, rand);
    tufts(cx, cz, rand, 60, '#8FA548', clear);
    flowers(cx, cz, rand, 12, ['#D8362C', '#FFD84D']);
  } else {
    for (const [tx, tz] of [
      [0.52, -0.38],
      [-0.55, -0.25]
    ])
      leafTree(cx + tx, cz + tz, 0.9 + rand() * 0.4, rand);
    if (kind === 'dorf') {
      fence(P, 0.3, -0.62, 0.7, -0.38);
      lamp(P, -0.16, -0.08);
    }
    tufts(cx, cz, rand, 70, '#64A349', clear);
    flowers(
      cx,
      cz,
      rand,
      kind === 'wiese' ? 46 : 16,
      ['#FFFFFF', '#FFD84D', '#F59AC0'].concat(kind === 'wiese' ? ['#B79BF0', '#F25C5C'] : [])
    );
  }
}
/* Die Landschaft reagiert auf ihre Nachbarn: liegt die richtige Landschaft daneben, verwandelt sich eine Kachel. Die erste passende Regel gilt. */
VARIANTS.dorf.push([
  0,
  (g, P, cx, cz, rand) => {
    // Fischerdorf
    const roofs = ['roofA', 'roofB', 'roofC'],
      r0 = Math.floor(rand() * 3),
      clear = [];
    add(new THREE.CylinderGeometry(0.24, 0.25, 0.012, 24), M.path, -0.1, 0.006, -0.05, g, false);
    house(g, P, -0.42, -0.3, 0.4, 0.26, 0.32, 0.2, roofs[r0], rand, true);
    clear.push([-0.42, -0.3, 0.31]);
    house(g, P, 0.3, -0.42, -0.5, 0.24, 0.28, 0.18, 'slate', rand, true);
    clear.push([0.3, -0.42, 0.29]);
    const J = P.clone().multiply(m4(0.44, 0, 0.36, 1, 1, 1, -0.75));
    for (let k = 0; k < 9; k++) part('woodLight', J, -0.17 + k * 0.042, 0.052, 0, 0.036, 0.012, 0.14);
    for (const sx of [-0.17, 0, 0.17]) for (const sz of [-0.065, 0.065]) part('timber', J, sx, 0.03, sz, 0.018, 0.07, 0.018);
    const Bt = P.clone().multiply(m4(-0.22, 0, 0.46, 1, 1, 1, 0.5));
    part('wood', Bt, 0, 0.03, 0, 0.24, 0.04, 0.09);
    part('woodLight', Bt, 0, 0.052, 0, 0.2, 0.008, 0.066);
    part('wood', Bt, 0.125, 0.032, 0, 0.06, 0.036, 0.06, 0.78);
    part('wood', Bt, -0.125, 0.032, 0, 0.06, 0.036, 0.06, 0.78);
    part('woodLight', Bt, 0.02, 0.066, 0, 0.012, 0.012, 0.1);
    const R2 = P.clone().multiply(m4(-0.02, 0, 0.2, 1, 1, 1, 0.25));
    for (const sx of [-0.1, 0.1]) part('woodLight', R2, sx, 0.08, 0, 0.012, 0.16, 0.012);
    part('woodLight', R2, 0, 0.158, 0, 0.23, 0.01, 0.01);
    for (let k = 0; k < 5; k++)
      part('plain', R2, -0.08 + k * 0.04, 0.128, 0, 0.012, 0.046, 0.022, 0, 0, 0, col(k % 2 ? '#AEBBC4' : '#C9D3D9'));
    for (let i = 0; i < 2; i++) add(new THREE.CylinderGeometry(0.03, 0.026, 0.06, 12), M.wood, 0.1 + i * 0.07, 0.03, -0.06, g);
    lamp(P, 0.2, 0.12);
    stonesPath(
      P,
      [
        [-0.1, -0.05],
        [0.3, 0.26]
      ],
      rand
    );
    stonesPath(
      P,
      [
        [-0.1, -0.05],
        [-0.3, -0.16]
      ],
      rand
    );
    clear.push([0.44, 0.36, 0.24], [-0.22, 0.46, 0.18], [-0.02, 0.2, 0.15]);
    villageEnd(cx, cz, rand, clear, [-0.1, -0.05, 0.25]);
  }
]);
