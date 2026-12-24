/* ---------- Wüste: die siebte Landschaft, freigeschaltet über das Reisetagebuch. Sie liebt Wasser und Dörfer und lässt Feld und Wald daneben verdorren. ---------- */
M.sand = tmat('#E6C88E', rep(TX.speckle, 2, 2), 0.012);
M.redrock = tmat('#C8754E', rep(TX.speckle, 2, 2), 0.03, { flatShading: true });
addSeason(M.sand, 0);
addSeason(M.redrock, 5);
let DCX = 0,
  DCZ = 0; // Mittelpunkt der Kachel, die gerade entsteht: Dünen, Kakteen und Palmen landen als Instanzen in den gemeinsamen Listen
function dune(g, x, z, r, h, rot) {
  L.blob.push({ m: m4(DCX + x, -0.004, DCZ + z, r, h, r * 0.62, rot), c: col('#E9CD95') });
}
function cactus(g, x, z, s, rand, bloom) {
  const P = m4(DCX + x, 0, DCZ + z, 1, 1, 1, rand() * TAU),
    c = shade('#4E8C58', rand, 0.12);
  part('plain', P, 0, 0.125 * s, 0, 0.05 * s, 0.25 * s, 0.05 * s, 0, 0, 0, c);
  const n = rand() < 0.75 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const d = i ? -1 : 1,
      y = (0.1 + rand() * 0.06) * s;
    part('plain', P, d * 0.045 * s, y, 0, 0.06 * s, 0.03 * s, 0.03 * s, 0, 0, 0, c);
    part('plain', P, d * 0.07 * s, y + 0.04 * s, 0, 0.03 * s, 0.09 * s, 0.03 * s, 0, 0, 0, c);
  }
  if (bloom) L.flower.push({ m: m4(DCX + x, 0.262 * s, DCZ + z, 1.1 * s, 0.9 * s, 1.1 * s), c: col('#F06FA4') });
}
function palm(g, x, z, s, rand) {
  const lean = (rand() - 0.5) * 0.3,
    P = m4(DCX + x, 0, DCZ + z, 1, 1, 1, rand() * TAU, 0, lean),
    green = shade('#3F8A4A', rand, 0.12);
  part('wood', P, 0, 0.17 * s, 0, 0.03 * s, 0.34 * s, 0.03 * s);
  for (let i = 0; i < 7; i++) {
    const F = P.clone().multiply(m4(0, 0.335 * s, 0, 1, 1, 1, (i * TAU) / 7 + rand() * 0.3));
    part('plain', F, 0.09 * s, -0.018 * s, 0, 0.19 * s, 0.008 * s, 0.045 * s, 0, 0, -0.42, green);
  }
  part('plain', P, 0, 0.33 * s, 0, 0.034 * s, 0.03 * s, 0.034 * s, 0, 0, 0, col('#7A5638'));
}
function camel(cx, cz, x, z, rot, rand) {
  const tone = shade('#C9995A', rand, 0.1),
    at2 = (lx, ly, lz) => {
      const [ox, oz] = turn(lx, lz, rot);
      return [cx + x + ox, ly, cz + z + oz];
    };
  L.blob.push({ m: m4(...at2(0, 0.085, 0), 0.036, 0.034, 0.064, rot), c: tone });
  L.blob.push({ m: m4(...at2(0, 0.125, -0.006), 0.022, 0.024, 0.026, rot), c: tone });
  L.blob.push({ m: m4(...at2(0, 0.125, 0.06), 0.012, 0.04, 0.014, rot, 0.5), c: tone });
  L.blob.push({ m: m4(...at2(0, 0.165, 0.082), 0.014, 0.014, 0.022, rot), c: tone });
  for (const [lx, lz] of [
    [-0.02, -0.04],
    [0.02, -0.04],
    [-0.02, 0.04],
    [0.02, 0.04]
  ])
    L.blob.push({ m: m4(...at2(lx, 0.03, lz), 0.007, 0.034, 0.007), c: tone });
  L.blob.push({ m: m4(...at2(0, 0.118, -0.006), 0.03, 0.012, 0.03, rot), c: col('#B8432F') });
}
function dry(cx, cz, rand, n) {
  for (let i = 0; i < n; i++) {
    const [x, z] = randHex(rand, 0.85);
    L.tuft.push({
      m: m4(cx + x, 0.035, cz + z, 1.2, 0.7 + rand() * 0.5, 1.2, rand() * TAU, (rand() - 0.5) * 0.5, (rand() - 0.5) * 0.5),
      c: shade('#C2A862', rand, 0.2)
    });
  }
}
VARIANTS.wueste = [
  [
    1,
    (g, P, cx, cz, rand) => {
      // Dünen
      const a0 = rand() * TAU;
      for (let i = 0; i < 3; i++) {
        const [x, z] = turn(0.36, 0, a0 + i * 2.1 + rand() * 0.4);
        dune(g, x, z, 0.3 + rand() * 0.12, 0.09 + rand() * 0.06, a0 + 0.4);
      }
      const [kx, kz] = turn(0.6, 0, a0 + 1);
      cactus(g, kx, kz, 1 + rand() * 0.3, rand);
      if (rand() < 0.6) {
        const [k2x, k2z] = turn(0.5, 0, a0 + 4.1);
        cactus(g, k2x, k2z, 0.75, rand);
      }
      for (let i = 0; i < 4; i++) {
        const [x, z] = randHex(rand, 0.8);
        rockAt(cx + x, 0, cz + z, 0.4 + rand() * 0.5, rand, 0.7);
      }
      dry(cx, cz, rand, 14);
    }
  ],
  [
    0,
    (g, P, cx, cz, rand) => {
      // Oase
      const a0 = rand() * TAU;
      add(new THREE.CylinderGeometry(0.44, 0.46, 0.012, 22), tint('#8DBB62'), 0, 0.006, 0, g, false);
      add(new THREE.CylinderGeometry(0.27, 0.27, 0.014, 22), waterMat, 0, 0.012, 0, g, false).scale.z = 0.8;
      for (let i = 0; i < 5; i++) {
        const [x, z] = turn(0.36 + rand() * 0.06, 0, a0 + i * 1.26);
        palm(g, x, z, 1 + rand() * 0.45, rand);
      }
      for (let k = 0; k < 8; k++) {
        const b = rand() * TAU;
        L.reed.push({ m: m4(cx + Math.cos(b) * 0.25, 0.06, cz + Math.sin(b) * 0.2, 1, 0.7, 1), c: shade('#6C9A4A', rand, 0.3) });
      }
      const [tx, tz] = turn(0.66, 0, a0 + 0.6);
      const tent = add(new THREE.ConeGeometry(0.11, 0.13, 4), M.sail, tx, 0.065, tz, g);
      tent.rotation.y = a0;
      const [dx, dz] = turn(0.66, 0, a0 + 3.4);
      dune(g, dx, dz, 0.26, 0.08, a0);
      tufts(cx, cz, rand, 40, '#7DB957', [[0, 0, 0.26]]);
      flowers(cx, cz, rand, 14, ['#FFFFFF', '#F59AC0'], undefined, 0.45);
    }
  ],
  [
    0,
    (g, P, cx, cz, rand) => {
      // Karawanserei
      const a0 = (Math.floor(rand() * 6) * Math.PI) / 3,
        Q = P.clone().multiply(m4(0, 0, 0, 1, 1, 1, a0)),
        wall = col('#E9D3A6'),
        roof = col('#D9BE8A');
      add(new THREE.CylinderGeometry(0.62, 0.63, 0.01, 6), M.path, 0, 0.005, 0, g, false);
      for (const [x, z, w, d] of [
        [0, -0.36, 0.78, 0.05],
        [0, 0.36, 0.3, 0.05],
        [-0.31, 0.36, 0.16, 0.05],
        [0.31, 0.36, 0.16, 0.05],
        [-0.39, 0, 0.05, 0.77],
        [0.39, 0, 0.05, 0.77]
      ])
        part('plain', Q, x, 0.075, z, w, 0.15, d, 0, 0, 0, wall);
      for (const [x, z] of [
        [-0.39, -0.36],
        [0.39, -0.36],
        [-0.39, 0.36],
        [0.39, 0.36]
      ])
        part('plain', Q, x, 0.1, z, 0.1, 0.2, 0.1, 0, 0, 0, roof);
      part('plain', Q, -0.22, 0.09, -0.24, 0.26, 0.18, 0.18, 0, 0, 0, wall);
      part('plain', Q, 0.2, 0.07, -0.24, 0.28, 0.14, 0.18, 0, 0, 0, wall);
      const dome = at(Q, -0.22, 0.18, -0.24);
      add(new THREE.SphereGeometry(0.085, 12, 8, 0, TAU, 0, Math.PI / 2), tint('#F3EBD8'), dome.x - cx, dome.y, dome.z - cz, g);
      part('win', Q, -0.22, 0.09, -0.148, 0.04, 0.07, 0.006);
      part('win', Q, 0.2, 0.07, -0.148, 0.04, 0.06, 0.006);
      part('timber', Q, 0, 0.06, 0.362, 0.1, 0.12, 0.02);
      const well = at(Q, 0.12, 0, 0.08);
      add(new THREE.CylinderGeometry(0.05, 0.055, 0.05, 12), M.plinth, well.x - cx, 0.025, well.z - cz, g);
      add(new THREE.CylinderGeometry(0.038, 0.038, 0.01, 12), waterMat, well.x - cx, 0.052, well.z - cz, g, false);
      const c1 = at(Q, -0.14, 0, 0.14);
      camel(cx, cz, c1.x - cx, c1.z - cz, a0 + 1.2, rand);
      for (const [x, z] of [
        [0.6, 0.5],
        [-0.62, 0.42]
      ]) {
        const v = at(Q, x, 0, z);
        palm(g, v.x - cx, v.z - cz, 1.1 + rand() * 0.3, rand);
      }
      W.main && addGlow(at(Q, 0, 0.1, 0.4));
      W.main && CUR.emitters.push(at(Q, 0.2, 0.2, -0.24));
      dry(cx, cz, rand, 8);
    }
  ],
  [
    0,
    (g, P, cx, cz, rand) => {
      // Tafelberg
      const a0 = rand() * TAU;
      const m1 = add(new THREE.CylinderGeometry(0.4, 0.5, 0.42, 7), M.redrock, -0.06, 0.21, -0.1, g);
      m1.rotation.y = a0;
      const m1b = add(new THREE.CylinderGeometry(0.5, 0.62, 0.12, 7), M.redrock, -0.06, 0.06, -0.1, g);
      m1b.rotation.y = a0 + 0.3;
      const [x2, z2] = turn(0.52, 0.34, a0);
      const m2 = add(new THREE.CylinderGeometry(0.15, 0.2, 0.3, 6), M.redrock, x2, 0.15, z2, g);
      m2.rotation.y = a0 + 1;
      const [x3, z3] = turn(-0.5, 0.46, a0);
      add(new THREE.CylinderGeometry(0.06, 0.1, 0.4, 5), M.redrock, x3, 0.2, z3, g);
      for (let i = 0; i < 6; i++) {
        const [x, z] = randHex(rand, 0.85);
        rockAt(cx + x, 0, cz + z, 0.4 + rand() * 0.5, rand, 0.62);
      }
      const [kx, kz] = turn(0.1, 0.66, a0);
      cactus(g, kx, kz, 0.9, rand);
      dry(cx, cz, rand, 10);
    }
  ],
  [
    0,
    (g, P, cx, cz, rand) => {
      // Kakteenhain
      for (let i = 0, n = 0; i < 40 && n < 11; i++) {
        const [x, z] = randHex(rand, 0.8);
        cactus(g, x, z, 0.7 + rand() * 0.8, rand, rand() < 0.7);
        n++;
      }
      for (let i = 0; i < 3; i++) {
        const [x, z] = randHex(rand, 0.8);
        rockAt(cx + x, 0, cz + z, 0.4 + rand() * 0.4, rand, 0.7);
      }
      tufts(cx, cz, rand, 30, '#9DB25E');
      flowers(cx, cz, rand, 22, ['#F06FA4', '#FFD84D', '#FFFFFF']);
      dry(cx, cz, rand, 10);
    }
  ]
];
rare('wueste', 'duenen', (g, P, cx, cz, rand) => {
  // Dünenmeer
  const a0 = rand() * TAU;
  for (let i = 0; i < 6; i++) {
    const [x, z] = turn(i === 5 ? 0.02 : 0.48, 0, a0 + i * 1.26);
    dune(g, x, z, 0.36 + rand() * 0.14, 0.14 + rand() * 0.1, a0 + 0.3 + (rand() - 0.5) * 0.3);
  }
  for (let zi = -0.7; zi <= 0.71; zi += 0.2) {
    const half = Math.abs(zi) <= 0.5 ? 0.8 : (0.8 * (1 - Math.abs(zi))) / 0.5;
    if (half < 0.1) continue;
    const [rx, rz] = turn(0, zi, a0 + 0.3);
    L.ridge.push({ m: m4(cx + rx, 0.004, cz + rz, half * 2, 0.5, 0.5, a0 + 0.3), c: shade('#D9B878', rand, 0.08) });
  }
  const [tx, tz] = turn(0.74, 0, a0 + 0.63);
  part('timber', P, tx, 0.09, tz, 0.014, 0.18, 0.014, 0, 0, 0.2);
  part('timber', P, tx + 0.025, 0.15, tz, 0.01, 0.08, 0.01, 0, 0, -0.9);
});
rare('wueste', 'tempel', (g, P, cx, cz, rand) => {
  // Felsentempel
  const a0 = (Math.floor(rand() * 6) * Math.PI) / 3,
    Q = P.clone().multiply(m4(0, 0, 0, 1, 1, 1, a0)),
    put = (geo, mat2, x, y, z) => {
      const v = at(Q, x, y, z),
        o = add(geo, mat2, v.x - cx, v.y, v.z - cz, g);
      o.rotation.y = a0;
      return o;
    };
  put(new THREE.BoxGeometry(1.05, 0.62, 0.5), M.redrock, 0, 0.31, -0.42);
  put(new THREE.CylinderGeometry(0.3, 0.42, 0.5, 6), M.redrock, -0.5, 0.25, -0.2);
  put(new THREE.CylinderGeometry(0.24, 0.36, 0.4, 6), M.redrock, 0.52, 0.2, -0.16);
  put(new THREE.BoxGeometry(0.56, 0.4, 0.06), M.sand, 0, 0.22, -0.15);
  put(new THREE.BoxGeometry(0.62, 0.05, 0.1), M.sand, 0, 0.44, -0.13);
  put(new THREE.BoxGeometry(0.16, 0.24, 0.04), tint('#3A2A22'), 0, 0.14, -0.118);
  for (const x of [-0.22, -0.1, 0.1, 0.22]) put(new THREE.CylinderGeometry(0.022, 0.026, 0.36, 8), M.sand, x, 0.2, -0.09);
  for (let k = 0; k < 3; k++) put(new THREE.BoxGeometry(0.6 - k * 0.08, 0.025, 0.08), M.sand, 0, 0.0125 + k * 0.025, 0.04 - k * 0.05);
  const p = at(Q, 0.5, 0, 0.5);
  palm(g, p.x - cx, p.z - cz, 1.1, rand);
  const d = at(Q, -0.4, 0, 0.5);
  dune(g, d.x - cx, d.z - cz, 0.3, 0.09, a0);
  for (let i = 0; i < 4; i++) {
    const [x, z] = randHex(rand, 0.85);
    if (z < 0) continue;
    rockAt(cx + x, 0, cz + z, 0.4 + rand() * 0.4, rand, 0.62);
  }
});
rare('wueste', 'karawane', (g, P, cx, cz, rand) => {
  // Nachtkarawane
  const a0 = rand() * TAU;
  for (let i = 0; i < 3; i++) {
    const [x, z] = turn(0.5, 0, a0 + 1.6 + i * 1.5);
    dune(g, x, z, 0.3 + rand() * 0.1, 0.1 + rand() * 0.05, a0);
  }
  for (let i = 0; i < 3; i++) {
    const [x, z] = turn(-0.3 + i * 0.28, -0.12 + Math.sin(i) * 0.05, a0);
    camel(cx, cz, x, z, a0 - Math.PI / 2, rand);
    const [lx, lz] = turn(-0.3 + i * 0.28, -0.12 + Math.sin(i) * 0.05 - 0.07, a0);
    lantern(cx, cz, lx, 0.15, lz, '#F2A23C');
  }
  const [fx, fz] = turn(0.5, -0.1, a0);
  figure(cx, cz, fx, 0, fz, '#2F6B9A', rand);
  const [tx, tz] = turn(0.1, 0.42, a0);
  const tent = add(new THREE.ConeGeometry(0.13, 0.15, 4), M.sail, tx, 0.075, tz, g);
  tent.rotation.y = a0;
  const [cfx, cfz] = turn(-0.16, 0.4, a0);
  for (let k = 0; k < 6; k++) rockAt(cx + cfx + Math.cos(k * 1.05) * 0.06, 0, cz + cfz + Math.sin(k * 1.05) * 0.06, 0.24, rand, 0.6);
  lantern(cx, cz, cfx, 0.03, cfz, '#F2A23C');
  dry(cx, cz, rand, 8);
});
