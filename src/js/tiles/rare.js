/* ---------- Seltene Entdeckungen: sie brauchen eine Konstellation statt eines einzelnen Nachbarn ---------- */
const RV = {},
  matOnce = {},
  tint = hex => matOnce[hex] || (matOnce[hex] = mat(hex, { side: THREE.DoubleSide, flatShading: false }));
const rare = (type, key, build) => {
  RV[key] = VARIANTS[type].length;
  VARIANTS[type].push([0, build]);
};
function logPile(g, x, z, rot, n) {
  for (let i = 0; i < n; i++) {
    const row = i < 3 ? 0 : 1,
      k = row ? i - 3 : i,
      l = add(new THREE.CylinderGeometry(0.028, 0.028, 0.24, 8), M.wood, 0, 0, 0, g);
    l.rotation.set(Math.PI / 2, 0, 0);
    const [ox, oz] = turn((k - (row ? 0.5 : 1)) * 0.058, 0, rot);
    l.position.set(x + ox, 0.03 + row * 0.05, z + oz);
    l.rotation.z = rot;
  }
}
function sheep(cx, cz, x, z, rot, rand, dark) {
  const [hx, hz] = turn(0, 0.062, rot),
    wool = dark ? '#5A5148' : '#F4F1E8';
  L.blob.push({ m: m4(cx + x, 0.06, cz + z, 0.05, 0.042, 0.066, rot), c: shade(wool, rand, 0.08) });
  L.blob.push({ m: m4(cx + x + hx, 0.07, cz + z + hz, 0.022, 0.024, 0.026, rot), c: col('#3A332E') });
  for (const [lx, lz] of [
    [-0.022, -0.03],
    [0.022, -0.03],
    [-0.022, 0.03],
    [0.022, 0.03]
  ]) {
    const [ox, oz] = turn(lx, lz, rot);
    L.blob.push({ m: m4(cx + x + ox, 0.02, cz + z + oz, 0.007, 0.022, 0.007), c: col('#3A332E') });
  }
}
function sailboat(g, x, z, rot, hex, rand) {
  const b = new THREE.Group();
  b.position.set(x, -0.1, z);
  b.rotation.y = rot;
  b.scale.setScalar(1.45);
  g.add(b);
  const box = new THREE.BoxGeometry(1, 1, 1);
  add(box, M.woodLight, 0, 0.03, 0, b).scale.set(0.19, 0.03, 0.064);
  add(box, M.wood, 0.1, 0.034, 0, b).scale.set(0.04, 0.022, 0.04);
  add(new THREE.CylinderGeometry(0.005, 0.007, 0.28, 6), M.timber, 0.02, 0.18, 0, b);
  const sl = new THREE.Shape();
  sl.moveTo(0, 0);
  sl.quadraticCurveTo(-0.03, 0.13, 0, 0.24);
  sl.lineTo(-0.15, 0);
  sl.closePath();
  add(new THREE.ShapeGeometry(sl, 8), tint(hex), 0.014, 0.07, 0, b);
  (W.main ? animated.boats : W.live ? tripLive.boats : []).push({ b, ph: rand() * 6 });
}
rare('wald', 'urwald', (g, P, cx, cz, rand) => {
  // Urwald: Baumriesen, dichtes Unterholz
  W.main && addFlies(cx, cz, rand);
  for (let i = 0; i < 6; i++) {
    const [x, z] = randHex(rand, 0.7);
    pine(cx + x, 0, cz + z, 1.55 + rand() * 0.6, rand);
  }
  for (let i = 0; i < 5; i++) {
    const [x, z] = randHex(rand, 0.72);
    leafTree(cx + x, cz + z, 1.9 + rand() * 0.7, rand);
  }
  for (let i = 0; i < 5; i++) {
    const [x, z] = randHex(rand, 0.85);
    pine(cx + x, 0, cz + z, 0.6 + rand() * 0.3, rand);
  }
  part('wood', P, 0.1, 0.04, 0.5, 0.42, 0.07, 0.07, rand() * 3, 0, 0.06);
  scatter(cx, cz, rand, 5, 12, 0.31);
  shrooms(cx, cz, rand, 14);
  tufts(cx, cz, rand, 90, '#3F7F38');
});
rare('wald', 'saege', (g, P, cx, cz, rand) => {
  // Sägewerk: Hütte, Stämme, Stümpfe
  for (let i = 0, n = 0; i < 40 && n < 9; i++) {
    const [x, z] = randHex(rand, 0.88);
    if (Math.hypot(x, z) < 0.5) continue;
    pine(cx + x, 0, cz + z, 0.85 + rand() * 0.6, rand);
    n++;
  }
  add(new THREE.CylinderGeometry(0.4, 0.41, 0.012, 24), M.path, 0, 0.006, 0, g, false);
  house(g, P, -0.16, -0.14, 0.5, 0.26, 0.3, 0.16, 'roofC', rand, true);
  logPile(g, 0.24, -0.02, 0.5, 5);
  logPile(g, 0.1, 0.3, -0.7, 5);
  for (let i = 0; i < 5; i++) {
    const a = 2 + i * 0.9,
      d = 0.32 + rand() * 0.08;
    add(new THREE.CylinderGeometry(0.035, 0.042, 0.04 + rand() * 0.02, 9), M.woodLight, Math.cos(a) * d, 0.022, Math.sin(a) * d, g);
  }
  part('timber', P, -0.02, 0.05, 0.22, 0.16, 0.012, 0.03, 0.4);
  for (const s of [-0.06, 0.06]) {
    const [ox, oz] = turn(s, 0, -0.4);
    part('timber', P, -0.02 + ox, 0.025, 0.22 + oz, 0.012, 0.05, 0.05, 0.4);
  }
  part('wood', P, -0.02, 0.07, 0.22, 0.2, 0.03, 0.03, 0.4);
  tufts(cx, cz, rand, 45, '#4F8F40', [[0, 0, 0.42]]);
  scatter(cx, cz, rand, 2, 3, 0.3);
});
rare('wiese', 'schafe', (g, P, cx, cz, rand) => {
  // Schafweide
  tufts(cx, cz, rand, 55, '#74B352');
  const a0 = rand() * TAU,
    c = [
      [-0.6, -0.36],
      [0.6, -0.36],
      [0.66, 0.3],
      [0, 0.66],
      [-0.66, 0.3]
    ].map(([x, z]) => turn(x, z, a0));
  for (let i = 0; i < 4; i++) fence(P, c[i][0], c[i][1], c[i + 1][0], c[i + 1][1]);
  for (let i = 0; i < 7; i++) {
    const [x, z] = randHex(rand, 0.42);
    const rot = rand() * TAU;
    moving({ kind: 'graze' }, () => sheep(cx, cz, x, z, rot, rand, i === 3));
  }
  const [tx, tz] = turn(-0.3, 0.1, a0);
  part('wood', P, tx, 0.025, tz, 0.16, 0.035, 0.05, a0 + 0.4);
  part('plain', P, tx, 0.045, tz, 0.14, 0.008, 0.034, a0 + 0.4, 0, 0, col('#6FB7D8'));
  const [lx, lz] = turn(0.34, -0.14, a0);
  leafTree(cx + lx, cz + lz, 1.2 + rand() * 0.3, rand);
  flowers(cx, cz, rand, 26, ['#FFFFFF', '#FFD84D']);
  scatter(cx, cz, rand, 2, 1, 0.28);
});
rare('wiese', 'maibaum', (g, P, cx, cz, rand) => {
  // Festwiese mit Maibaum
  tufts(cx, cz, rand, 50, '#74B352', [[0, 0, 0.3]]);
  add(new THREE.CylinderGeometry(0.3, 0.31, 0.012, 24), M.path, 0, 0.006, 0, g, false);
  add(new THREE.CylinderGeometry(0.012, 0.016, 0.86, 8), M.woodLight, 0, 0.43, 0, g);
  const wreath = add(new THREE.TorusGeometry(0.1, 0.016, 6, 18), tint('#4E8F45'), 0, 0.7, 0, g);
  wreath.rotation.x = Math.PI / 2;
  const tones = ['#D8362C', '#F2C94C', '#3F8FC8', '#F4F1E8', '#D8362C', '#F2C94C', '#3F8FC8', '#F4F1E8'];
  tones.forEach((hex, i) => {
    const an = (i * TAU) / 8,
      x = Math.cos(an) * 0.1,
      z = Math.sin(an) * 0.1;
    part('plain', P, x * 1.25, 0.58, z * 1.25, 0.012, 0.22, 0.004, -an, 0, 0, col(hex));
  });
  add(new THREE.ConeGeometry(0.03, 0.07, 6), tint('#4E8F45'), 0, 0.89, 0, g);
  for (const an of [0.6, 2.7, 4.6]) {
    const [x, z] = turn(0.42, 0, an);
    part('wood', P, x, 0.045, z, 0.2, 0.014, 0.06, an + Math.PI / 2);
    for (const s of [-0.07, 0.07]) {
      const [ox, oz] = turn(0, s, an);
      part('timber', P, x + ox, 0.02, z + oz, 0.014, 0.04, 0.05, an + Math.PI / 2);
    }
  }
  for (let i = 0; i < 2; i++) {
    const [x, z] = turn(0.7, 0, 1.6 + i * 3.1);
    leafTree(cx + x, cz + z, 1.05 + rand() * 0.3, rand);
  }
  flowers(cx, cz, rand, 60, ['#F25C5C', '#FFD84D', '#FFFFFF', '#B79BF0']);
  scatter(cx, cz, rand, 1, 2, 0.28);
});
rare('feld', 'wein', (g, P, cx, cz, rand) => {
  // Weinberg: Rebzeilen an Pfählen
  const a = (Math.floor(rand() * 3) * Math.PI) / 3;
  for (let zi = -0.7, row = 0; zi <= 0.71; zi += 0.2, row++) {
    const half = (Math.abs(zi) <= 0.5 ? 0.86 : (0.86 * (1 - Math.abs(zi))) / 0.5) * 0.9;
    if (half < 0.12) continue;
    const [rx, rz] = turn(0, zi, a);
    L.ridge.push({ m: m4(cx + rx, 0.008, cz + rz, half * 2, 1, 1.6, a), c: shade('#7B6A45', rand, 0.14) });
    for (let x = -half + 0.05; x < half - 0.03; x += 0.085) {
      const [px, pz] = turn(x, zi, a),
        X = cx + px,
        Z = cz + pz,
        h = 0.9 + rand() * 0.3;
      L.blob.push({
        m: m4(X, 0.075 * h, Z, 0.034, 0.05 * h, 0.03, a),
        c: new THREE.Color().setHSL(0.26 + rand() * 0.06, 0.5, 0.32 + rand() * 0.08)
      });
      if (rand() < 0.6)
        L.blob.push({ m: m4(X + (rand() - 0.5) * 0.03, 0.045, Z + 0.024, 0.012, 0.016, 0.012), c: shade('#6B3FA0', rand, 0.2) });
    }
    for (const s of [-half, half]) {
      const [px, pz] = turn(s, zi, a);
      part('timber', P, px, 0.07, pz, 0.012, 0.14, 0.012);
    }
  }
  for (const [bx, bz] of [
    [0.02, 0.86],
    [0.11, 0.82]
  ]) {
    const [x, z] = turn(bx, bz, a);
    add(new THREE.CylinderGeometry(0.036, 0.032, 0.075, 12), M.wood, x, 0.04, z, g);
  }
});
rare('feld', 'speicher', (g, P, cx, cz, rand) => {
  // Kornspeicher im Weizen
  field(g, P, cx, cz, rand, 'wheat');
  add(new THREE.CylinderGeometry(0.2, 0.21, 0.02, 20), M.path, 0, 0.01, 0, g, false);
  add(new THREE.CylinderGeometry(0.13, 0.14, 0.36, 18), M.wall, 0, 0.19, 0, g);
  add(new THREE.CylinderGeometry(0.142, 0.142, 0.02, 18), M.timber, 0, 0.26, 0, g);
  add(new THREE.ConeGeometry(0.17, 0.16, 18), M.roofA, 0, 0.45, 0, g);
  part('timber', P, 0, 0.09, 0.135, 0.06, 0.14, 0.012);
  part('wood', P, 0, 0.085, 0.14, 0.044, 0.12, 0.012);
  for (let i = 0; i < 4; i++) {
    const an = 0.8 + i * 1.5,
      b = add(new THREE.CylinderGeometry(0.06, 0.06, 0.09, 16), M.hay, Math.cos(an) * 0.3, 0.065, Math.sin(an) * 0.3, g);
    b.rotation.set(0, an, Math.PI / 2);
  }
  part('wood', P, 0.24, 0.03, 0.02, 0.14, 0.03, 0.08, 0.3);
  for (const s of [-0.05, 0.05]) {
    const w = add(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 10), M.timber, 0.24 + s, 0.026, 0.07, g);
    w.rotation.x = Math.PI / 2;
  }
});
rare('dorf', 'markt', (g, P, cx, cz, rand) => {
  // Marktplatz mit Brunnen und Ständen
  const roofs = ['roofA', 'roofB', 'roofC'],
    r0 = Math.floor(rand() * 3),
    a0 = rand() * TAU,
    clear = [];
  add(new THREE.CylinderGeometry(0.42, 0.43, 0.012, 28), M.path, 0, 0.006, 0, g, false);
  for (let i = 0; i < 3; i++) {
    const an = a0 + (i * TAU) / 3,
      x = Math.sin(an) * 0.6,
      z = Math.cos(an) * 0.6;
    house(
      g,
      P,
      x,
      z,
      Math.atan2(-x, -z),
      0.25 + rand() * 0.04,
      0.3 + rand() * 0.04,
      0.19 + rand() * 0.05,
      roofs[(r0 + i) % 3],
      rand,
      i !== 1
    );
    clear.push([x, z, 0.3]);
  }
  add(new THREE.CylinderGeometry(0.1, 0.11, 0.05, 16), M.plinth, 0, 0.03, 0, g);
  add(new THREE.CylinderGeometry(0.085, 0.085, 0.012, 16), waterMat, 0, 0.056, 0, g, false);
  add(new THREE.CylinderGeometry(0.014, 0.018, 0.13, 8), M.plinth, 0, 0.1, 0, g);
  add(new THREE.SphereGeometry(0.022, 8, 6), M.plinth, 0, 0.17, 0, g);
  [
    ['#D8362C', '#F4F1E8'],
    ['#3F8FC8', '#F4F1E8'],
    ['#F2C94C', '#F4F1E8']
  ].forEach(([c1, c2], i) => {
    const an = a0 + Math.PI / 3 + (i * TAU) / 3,
      S = P.clone().multiply(m4(Math.sin(an) * 0.3, 0, Math.cos(an) * 0.3, 1, 1, 1, an));
    part('wood', S, 0, 0.045, 0, 0.15, 0.012, 0.07);
    for (const [px, pz] of [
      [-0.07, -0.03],
      [0.07, -0.03],
      [-0.07, 0.03],
      [0.07, 0.03]
    ])
      part('timber', S, px, 0.06, pz, 0.008, 0.12, 0.008);
    for (let k = 0; k < 4; k++) part('plain', S, -0.06 + k * 0.04, 0.125, 0, 0.04, 0.006, 0.11, 0, 0.22, 0, col(k % 2 ? c2 : c1));
    for (let k = 0; k < 3; k++)
      L.blob.push({
        m: m4(...at(S, -0.04 + k * 0.04, 0.06, 0).toArray(), 0.012, 0.012, 0.012),
        c: col(['#E0802E', '#D8362C', '#6FAE4E'][(i + k) % 3])
      });
  });
  lamp(P, 0.2, 0.2);
  lamp(P, -0.24, 0.06);
  villageEnd(cx, cz, rand, clear, [0, 0, 0.44]);
});
rare('dorf', 'turm', (g, P, cx, cz, rand) => {
  // Leuchtturm
  const a0 = rand() * TAU,
    [tx, tz] = turn(0.34, 0.2, a0),
    [hx, hz] = turn(-0.36, -0.22, a0),
    clear = [
      [tx, tz, 0.3],
      [hx, hz, 0.34]
    ];
  add(new THREE.CylinderGeometry(0.22, 0.24, 0.05, 14), M.plinth, tx, 0.025, tz, g);
  add(new THREE.CylinderGeometry(0.085, 0.125, 0.62, 16), M.wall, tx, 0.36, tz, g);
  for (const y of [0.22, 0.46])
    add(new THREE.CylinderGeometry(0.105 - (y - 0.22) * 0.065, 0.118 - (y - 0.22) * 0.065, 0.1, 16), M.roofA, tx, y, tz, g);
  add(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 16), M.timber, tx, 0.68, tz, g);
  add(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 10), winMat, tx, 0.73, tz, g, false);
  add(new THREE.ConeGeometry(0.085, 0.09, 12), M.roofC, tx, 0.815, tz, g);
  W.main && addGlow(new THREE.Vector3(cx + tx, 0.73, cz + tz));
  house(g, P, hx, hz, a0 + 0.6, 0.3, 0.36, 0.2, 'roofB', rand, true);
  for (let k = 0; k < 7; k++) {
    const b = k * 0.9 + rand() * 0.4;
    rockAt(cx + tx + Math.cos(b) * 0.27, 0, cz + tz + Math.sin(b) * 0.27, 0.5 + rand() * 0.5, rand, 0.6);
  }
  stonesPath(
    P,
    [
      [hx + 0.16, hz + 0.1],
      [tx - 0.2, tz - 0.08]
    ],
    rand
  );
  lamp(P, 0, -0.02);
  villageEnd(cx, cz, rand, clear, [0, 0, 0.2]);
});
rare('berg', 'huette', (g, P, cx, cz, rand) => {
  // Berghütte
  const a = mountain(
    g,
    cx,
    cz,
    rand,
    [
      [-0.24, -0.34, 0.48, 1.25],
      [0.36, -0.36, 0.34, 0.7],
      [-0.58, 0.14, 0.2, 0.32]
    ],
    8,
    4,
    [0.14, 0.36, 0.32]
  );
  const [lx, lz] = turn(0.14, 0.36, a);
  add(new THREE.CylinderGeometry(0.22, 0.24, 0.02, 16), M.path, lx, 0.01, lz, g, false);
  house(g, P, lx, lz, -a + 0.3, 0.22, 0.26, 0.14, 'roofC', rand, true);
  const [wx, wz] = turn(0.4, 0.3, a);
  logPile(g, wx, wz, 0.4 - a, 5);
  const [fx, fz] = turn(-0.12, 0.56, a);
  part('timber', P, fx, 0.16, fz, 0.01, 0.32, 0.01);
  part('plain', P, fx + 0.04, 0.28, fz, 0.08, 0.05, 0.004, 0, 0, 0, col('#D8362C'));
});
rare('berg', 'fall', (g, P, cx, cz, rand) => {
  // Wasserfall
  const pk = [-0.14, -0.3, 0.56, 1.5],
    pool = [0.2, 0.4];
  const a = mountain(g, cx, cz, rand, [pk, [0.44, -0.3, 0.3, 0.6], [-0.56, 0.2, 0.2, 0.3]], 8, 5, [pool[0], pool[1], 0.32]);
  const [px, pz] = turn(pool[0], pool[1], a),
    [kx, kz] = turn(pk[0], pk[1], a),
    dl = Math.hypot(px - kx, pz - kz),
    dx = (px - kx) / dl,
    dz = (pz - kz) / dl;
  add(new THREE.CylinderGeometry(0.23, 0.23, 0.014, 22), waterMat, px, 0.006, pz, g, false);
  const top = new THREE.Vector3(kx + dx * pk[2] * 0.42, pk[3] * 0.58, kz + dz * pk[2] * 0.42),
    mid = new THREE.Vector3(kx + dx * (pk[2] + 0.02), 0.07, kz + dz * (pk[2] + 0.02)),
    end = new THREE.Vector3(px - dx * 0.12, 0.012, pz - dz * 0.12);
  for (const [p0, p1, w] of [
    [top, mid, 0.075],
    [mid, end, 0.09]
  ]) {
    const d = p1.clone().sub(p0),
      s = add(new THREE.BoxGeometry(w, d.length(), 0.018), M.fall, 0, 0, 0, g, false);
    s.position
      .copy(p0)
      .add(p1)
      .multiplyScalar(0.5)
      .addScaledVector(new THREE.Vector3(dx, 0.4, dz), 0.03);
    s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  }
  CUR.emitters.push(new THREE.Vector3(cx + end.x, 0.03, cz + end.z)); // Gischt steigt am Fuß auf
  for (let k = 0; k < 6; k++)
    L.blob.push({ m: m4(cx + end.x + (rand() - 0.5) * 0.1, 0.02, cz + end.z + (rand() - 0.5) * 0.1, 0.03, 0.02, 0.03), c: col('#FFFFFF') });
  for (let k = 0; k < 10; k++) {
    const b = k * 0.63 + rand() * 0.3;
    rockAt(cx + px + Math.cos(b) * 0.25, 0, cz + pz + Math.sin(b) * 0.25, 0.35 + rand() * 0.45, rand, 0.6);
  }
});
rare('wasser', 'regatta', (g, P, cx, cz, rand) => {
  // Regatta: drei Segel auf offenem Wasser
  shore(cx, cz, rand, 4, 2, 2);
  const a0 = rand() * TAU;
  ['#F4F1E8', '#E9C46A', '#E76F51'].forEach((hex, i) => {
    const [x, z] = turn(0.42, 0, a0 + (i * TAU) / 3);
    sailboat(g, x, z, a0 + (i * TAU) / 3 + 1.9, hex, rand);
  });
  for (let i = 0; i < 3; i++) {
    const [x, z] = turn(0.12, 0, a0 + 1 + (i * TAU) / 3);
    L.blob.push({ m: m4(cx + x, -0.09, cz + z, 0.022, 0.03, 0.022), c: col('#D8362C') });
  }
});
rare('wasser', 'muehle', (g, P, cx, cz, rand) => {
  // Wassermühle auf steinernem Sockel
  shore(cx, cz, rand, 10, 3, 3);
  const x = -0.34,
    z = -0.3;
  add(new THREE.CylinderGeometry(0.33, 0.36, 0.16, 14), M.plinth, x, -0.06, z, g);
  house(g, P.clone().multiply(m4(0, 0.02, 0, 1, 1, 1)), x, z, 0, 0.3, 0.3, 0.2, 'roofB', rand, true);
  const wheel = new THREE.Group();
  wheel.position.set(x, 0.04, z + 0.2);
  g.add(wheel);
  add(new THREE.TorusGeometry(0.15, 0.012, 6, 20), M.timber, 0, 0, 0, wheel);
  add(new THREE.TorusGeometry(0.15, 0.012, 6, 20), M.timber, 0, 0, 0.05, wheel);
  for (let k = 0; k < 8; k++) {
    const an = (k * TAU) / 8,
      p = add(new THREE.BoxGeometry(0.012, 0.3, 0.012), M.wood, 0, 0, 0.025, wheel);
    p.rotation.z = an;
    const s = add(new THREE.BoxGeometry(0.05, 0.012, 0.06), M.woodLight, Math.cos(an) * 0.15, Math.sin(an) * 0.15, 0.025, wheel);
    s.rotation.z = an + Math.PI / 2;
  }
  const ax = add(new THREE.CylinderGeometry(0.016, 0.016, 0.12, 8), M.timber, 0, 0, 0, wheel);
  ax.rotation.x = Math.PI / 2;
  (W.main ? animated.blades : W.live ? tripLive.blades : []).push(wheel);
  part('wood', P, 0.1, -0.07, -0.2, 0.5, 0.012, 0.09, 0.2);
  for (const s of [-0.1, 0.12, 0.3]) part('timber', P, s, -0.12, -0.2 - s * 0.2, 0.014, 0.1, 0.014);
});
