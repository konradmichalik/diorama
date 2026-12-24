/* ---------- Besondere Entdeckungen: sie hängen an Jahreszeit oder Nacht, also an Umständen, die nicht jede Partie bietet ---------- */
function figure(cx, cz, x, y, z, hex, rand) {
  L.blob.push({ m: m4(cx + x, y + 0.045, cz + z, 0.026, 0.045, 0.023), c: shade(hex, rand, 0.1) });
  L.blob.push({ m: m4(cx + x, y + 0.108, cz + z, 0.019, 0.02, 0.019), c: col('#F1C9A5') });
}
function lantern(cx, cz, x, y, z, hex) {
  L.blob.push({ m: m4(cx + x, y, cz + z, 0.026, 0.032, 0.026), c: col(hex) });
  W.main && addGlow(new THREE.Vector3(cx + x, y, cz + z));
}
rare('wasser', 'eis', (g, P, cx, cz, rand) => {
  // Eisfischer
  shore(cx, cz, rand, 4, 2, 0);
  const a0 = rand() * TAU;
  for (let i = 0; i < 3; i++) {
    const [x, z] = turn(0.34, 0, a0 + i * 2.1);
    add(new THREE.CylinderGeometry(0.085, 0.085, 0.004, 16), tint('#16394F'), x, -0.107, z, g, false);
    add(new THREE.TorusGeometry(0.09, 0.012, 6, 18), tint('#E8F4F8'), x, -0.104, z, g, false).rotation.x = Math.PI / 2;
    const [fx, fz] = turn(0.47, 0, a0 + i * 2.1 + 0.25);
    figure(cx, cz, fx, -0.11, fz, ['#C8402F', '#2F6B9A', '#E9C46A'][i], rand);
    part('wood', P, fx, -0.1, fz + 0.03, 0.05, 0.02, 0.04);
    const R = P.clone().multiply(m4((x + fx) / 2, -0.03, (z + fz) / 2, 1, 1, 1, -(a0 + i * 2.1 + 0.25) + Math.PI / 2, 0, 0.9));
    part('timber', R, 0, 0, 0, 0.006, 0.16, 0.006);
  }
  const [hx, hz] = turn(0.12, 0, a0 + 4.6),
    H = P.clone().multiply(m4(hx, -0.11, hz, 2.3, 2.3, 2.3, a0));
  part('wood', H, 0, 0.06, 0, 0.14, 0.12, 0.12);
  part('plain', H, 0, 0.135, 0, 0.17, 0.03, 0.15, 0, 0, 0, col('#B9503B'));
  part('timber', H, 0, 0.04, 0.062, 0.04, 0.08, 0.006);
  part('wood', H, 0.14, 0.012, 0.02, 0.1, 0.012, 0.04, 0.4);
  lantern(cx, cz, hx, 0.02, hz + 0.1, '#F2A23C');
  // Wimpelmast neben der Hütte: aus der Ferne das Erkennungszeichen
  part('timber', H, -0.1, 0.2, -0.05, 0.012, 0.4, 0.012);
  part('plain', H, -0.06, 0.37, -0.05, 0.08, 0.045, 0.006, 0, 0, 0, col('#D8362C'));
  for (let k = 0; k < 4; k++) {
    const [sx, sz] = turn(0.62 + rand() * 0.12, 0, a0 + 1 + k * 1.5),
      r = 0.07 + rand() * 0.03;
    L.blob.push({ m: m4(cx + sx, -0.1, cz + sz, r, r * 0.55, r), c: col('#F4F9FB') });
  }
});
rare('feld', 'ernte', (g, P, cx, cz, rand) => {
  // Erntefest auf dem Stoppelfeld
  const a = (Math.floor(rand() * 3) * Math.PI) / 3;
  for (let zi = -0.8; zi <= 0.81; zi += 0.13) {
    const half = (Math.abs(zi) <= 0.5 ? 0.86 : (0.86 * (1 - Math.abs(zi))) / 0.5) * 0.93;
    if (half < 0.08) continue;
    const [rx, rz] = turn(0, zi, a);
    L.ridge.push({ m: m4(cx + rx, 0.008, cz + rz, half * 2, 1, 1.1, a), c: shade('#C9A24A', rand, 0.16) });
  }
  for (let i = 0; i < 5; i++) {
    const an = a + 0.5 + i * 1.26,
      b = add(new THREE.CylinderGeometry(0.065, 0.065, 0.095, 16), M.hay, Math.cos(an) * 0.6, 0.068, Math.sin(an) * 0.6, g);
    b.rotation.set(0, an, Math.PI / 2);
  }
  const T = P.clone().multiply(m4(0, 0, 0, 1, 1, 1, a + 0.4));
  part('woodLight', T, 0, 0.07, 0, 0.42, 0.014, 0.1);
  for (const sx of [-0.18, 0.18]) part('timber', T, sx, 0.035, 0, 0.014, 0.07, 0.08);
  for (const sz of [-0.1, 0.1]) {
    part('wood', T, 0, 0.04, sz, 0.4, 0.012, 0.04);
    for (let k = 0; k < 3; k++) {
      const v = at(T, -0.13 + k * 0.13, 0, sz);
      figure(
        cx,
        cz,
        v.x - cx,
        0.045,
        v.z - cz,
        ['#C8402F', '#2F6B9A', '#4E8F45', '#E9C46A', '#8E5BA6', '#D9772E'][k + (sz > 0 ? 3 : 0)],
        rand
      );
    }
  }
  // Erntekrone: ein Mast mit goldenem Kranz und vier Wimpelschnüren, damit das Fest von weitem zu sehen ist
  {
    const [mx, mz] = turn(0.36, 0, a + 2.2);
    part('timber', P, mx, 0.3, mz, 0.022, 0.6, 0.022);
    const crown = add(new THREE.TorusGeometry(0.095, 0.03, 8, 20), tint('#E3B23C'), mx, 0.6, mz, g);
    crown.rotation.x = Math.PI / 2;
    L.blob.push({ m: m4(cx + mx, 0.66, cz + mz, 0.03, 0.03, 0.03), c: col('#D8362C') });
    const flags = ['#D8362C', '#F4F1E4', '#2F6B9A', '#E9C46A', '#4E8F45'];
    for (let line = 0; line < 4; line++) {
      const [ex, ez] = turn(0.5, 0, a + 2.2 + 0.4 + line * 1.57);
      for (let k = 1; k <= 5; k++) {
        const u = k / 6;
        part(
          'plain',
          P,
          mx + ex * u,
          0.58 - 0.5 * u * u,
          mz + ez * u,
          0.04,
          0.034,
          0.008,
          a + line * 1.57,
          0,
          0,
          col(flags[(k + line) % 5])
        );
      }
    }
  }
  for (let k = 0; k < 5; k++) {
    const v = at(T, -0.16 + k * 0.08, 0.085, 0);
    L.blob.push({ m: m4(v.x, v.y, v.z, 0.014, 0.012, 0.014), c: col(k % 2 ? '#E0802E' : '#D8362C') });
  }
  for (let k = 0; k < 9; k++) {
    const [x, z] = randHex(rand, 0.75);
    if (Math.hypot(x, z) < 0.32) continue;
    const r = 0.03 + rand() * 0.016;
    L.blob.push({ m: m4(cx + x, r * 0.7, cz + z, r, r * 0.75, r), c: shade('#E0802E', rand, 0.18) });
  }
  const p1 = at(T, -0.34, 0, -0.26),
    p2 = at(T, 0.34, 0, -0.26);
  for (const p of [p1, p2]) part('timber', P, p.x - cx, 0.15, p.z - cz, 0.012, 0.3, 0.012);
  ['#D8362C', '#F2C94C', '#3F8FC8', '#F4F1E8', '#D8362C', '#F2C94C', '#3F8FC8'].forEach((hex, k) => {
    const t = (k + 0.5) / 7,
      sag = Math.sin(t * Math.PI) * 0.04;
    part(
      'plain',
      P,
      p1.x - cx + (p2.x - p1.x) * t,
      0.275 - sag,
      p1.z - cz + (p2.z - p1.z) * t,
      0.03,
      0.035,
      0.004,
      -(a + 0.4),
      0,
      0,
      col(hex)
    );
  });
});
rare('wiese', 'bluete', (g, P, cx, cz, rand) => {
  // Kirschblüte
  tufts(cx, cz, rand, 60, '#74B352');
  const a0 = rand() * TAU;
  for (let i = 0; i < 5; i++) {
    const [x, z] = turn(i === 4 ? 0.05 : 0.5, 0, a0 + i * 1.57),
      s = 1.15 + rand() * 0.35;
    leafTree(cx + x, cz + z, s, rand);
    for (let k = 0; k < 9; k++) {
      const b = rand() * TAU,
        r = (0.05 + rand() * 0.11) * s;
      L.blob.push({
        m: m4(cx + x + Math.cos(b) * r, (0.27 + rand() * 0.2) * s, cz + z + Math.sin(b) * r, 0.05 * s, 0.045 * s, 0.05 * s, rand() * 3),
        c: shade(rand() < 0.7 ? '#F6B6CC' : '#FFF1F5', rand, 0.1)
      });
    }
    for (let k = 0; k < 14; k++) {
      const b = rand() * TAU,
        r = rand() * 0.24;
      L.flower.push({
        m: m4(cx + x + Math.cos(b) * r, 0.012, cz + z + Math.sin(b) * r, 0.7, 0.5, 0.7),
        c: col(rand() < 0.7 ? '#F6B6CC' : '#FFFFFF')
      });
    }
  }
  const [bx, bz] = turn(0.28, 0, a0 + 0.8);
  part('wood', P, bx, 0.045, bz, 0.2, 0.014, 0.06, a0);
  for (const s of [-0.07, 0.07]) {
    const [ox, oz] = turn(s, 0, -a0);
    part('timber', P, bx + ox, 0.02, bz + oz, 0.014, 0.04, 0.05, a0);
  }
  scatter(cx, cz, rand, 1, 2, 0.28);
});
rare('wasser', 'bad', (g, P, cx, cz, rand) => {
  // Badestelle
  shore(cx, cz, rand, 6, 2, 2);
  const a0 = rand() * TAU,
    [sx, sz] = turn(0.5, 0, a0);
  add(new THREE.CylinderGeometry(0.34, 0.37, 0.1, 18), M.path, sx, -0.07, sz, g);
  const [ux, uz] = turn(0.56, 0.1, a0);
  add(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 6), M.timber, ux, 0.08, uz, g);
  const um = add(new THREE.ConeGeometry(0.13, 0.06, 10), tint('#D8362C'), ux, 0.2, uz, g);
  um.rotation.y = rand();
  add(new THREE.ConeGeometry(0.07, 0.034, 10), tint('#F4F1E8'), ux, 0.216, uz, g);
  for (const [tx, tz, hex] of [
    [0.44, -0.12, '#3F8FC8'],
    [0.62, -0.1, '#F2C94C']
  ]) {
    const [x, z] = turn(tx, tz, a0);
    part('plain', P, x, -0.016, z, 0.06, 0.006, 0.12, -a0 + 0.3, 0, 0, col(hex));
  }
  const J = P.clone().multiply(m4(0, 0, 0, 1, 1, 1, -a0));
  part('wood', J, 0.12, -0.07, 0, 0.36, 0.014, 0.09);
  for (const s of [0, 0.16, -0.04]) part('timber', J, 0.12 + s, -0.12, 0.04, 0.014, 0.1, 0.014);
  const [rx, rz] = turn(-0.34, 0.1, a0);
  part('woodLight', P, rx, -0.095, rz, 0.2, 0.02, 0.2, a0);
  part('timber', P, rx, -0.02, rz, 0.008, 0.14, 0.008);
  part('plain', P, rx + 0.03, 0.03, rz, 0.06, 0.035, 0.004, 0, 0, 0, col('#D8362C'));
  for (let i = 0; i < 4; i++) {
    const [x, z] = turn(-0.05 + rand() * 0.2, -0.3 + i * 0.2, a0);
    L.blob.push({ m: m4(cx + x, -0.1, cz + z, 0.016, 0.016, 0.016), c: col('#F1C9A5') });
  }
  const [fx, fz] = turn(0.4, 0.05, a0);
  figure(cx, cz, fx, -0.02, fz, '#2F9A7A', rand);
});
rare('dorf', 'laternen', (g, P, cx, cz, rand) => {
  // Laternenfest
  VARIANTS.dorf[2][1](g, P, cx, cz, rand);
  const tones = ['#F2A23C', '#E7503C', '#F6D365'],
    a0 = rand() * TAU,
    posts = [0, 1, 2, 3].map(i => turn(0.3, 0, a0 + (i * TAU) / 4));
  for (const [x, z] of posts) part('timber', P, x, 0.13, z, 0.012, 0.26, 0.012);
  posts.forEach(([x, z], i) => {
    const [x2, z2] = posts[(i + 1) % 4];
    for (let k = 1; k <= 3; k++) {
      const t = k / 4;
      lantern(cx, cz, x + (x2 - x) * t, 0.24 - Math.sin(t * Math.PI) * 0.04, z + (z2 - z) * t, tones[(i + k) % 3]);
    }
  });
});
rare('wald', 'gluehen', (g, P, cx, cz, rand) => {
  // Glühwürmchenhain
  VARIANTS.wald[1][1](g, P, cx, cz, rand);
  for (let i = 0; i < 12; i++) {
    const [x, z] = randHex(rand, 0.8);
    W.main && addGlow(new THREE.Vector3(cx + x, 0.08 + rand() * 0.45, cz + z));
  }
  for (let i = 0; i < 9; i++) {
    const [x, z] = randHex(rand, 0.8);
    L.blob.push({ m: m4(cx + x, 0.03, cz + z, 0.018, 0.012, 0.018), c: col('#8FF0DA') });
    L.blob.push({ m: m4(cx + x, 0.014, cz + z, 0.006, 0.014, 0.006), c: col('#E8F6F2') });
  }
});
rare('berg', 'warte', (g, P, cx, cz, rand) => {
  // Sternwarte
  const a = mountain(
    g,
    cx,
    cz,
    rand,
    [
      [-0.26, -0.34, 0.46, 1.15],
      [0.38, -0.38, 0.3, 0.6],
      [-0.58, 0.16, 0.2, 0.3]
    ],
    8,
    4,
    [0.14, 0.36, 0.3]
  );
  const [lx, lz] = turn(0.14, 0.36, a);
  add(new THREE.CylinderGeometry(0.2, 0.22, 0.03, 16), M.plinth, lx, 0.015, lz, g);
  add(new THREE.CylinderGeometry(0.12, 0.13, 0.15, 16), M.wall, lx, 0.1, lz, g);
  add(new THREE.SphereGeometry(0.125, 16, 10, 0, TAU, 0, Math.PI / 2), tint('#E6ECEE'), lx, 0.175, lz, g);
  const S = P.clone().multiply(m4(lx, 0.175, lz, 1, 1, 1, rand() * TAU));
  part('timber', S, 0, 0.07, 0.06, 0.035, 0.14, 0.1, 0, -0.6, 0);
  part('wood', S, 0, 0.12, 0.12, 0.022, 0.022, 0.14, 0, -0.6, 0);
  part('win', P, lx, 0.09, lz + 0.128, 0.04, 0.05, 0.008);
  W.main && addGlow(new THREE.Vector3(cx + lx, 0.1, cz + lz + 0.14));
});
