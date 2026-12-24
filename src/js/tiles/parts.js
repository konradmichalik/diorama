/* ---------- Kachel-Varianten: jede Landschaft hat mehrere Gesichter, der Seed der Kachel wählt eines ---------- */
const BASE = Object.assign({}, BUILD);
const turn = (x, z, a) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
const at = (S, x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(S);
function scatter(cx, cz, rand, rocks, bushes, hue) {
  for (let i = 0; i < rocks; i++) {
    const [x, z] = randHex(rand, 0.86);
    rockAt(cx + x, 0, cz + z, 0.45 + rand() * 0.7, rand);
  }
  for (let i = 0; i < bushes; i++) {
    const [x, z] = randHex(rand, 0.88);
    bush(cx + x, 0, cz + z, 0.7 + rand() * 0.6, rand, hue);
  }
}
function shrooms(cx, cz, rand, n) {
  for (let i = 0; i < n; i++) {
    const [x, z] = randHex(rand, 0.88),
      s = 0.7 + rand() * 0.7;
    L.mstem.push({ m: m4(cx + x, 0.012 * s, cz + z, s, s, s) });
    L.mcap.push({ m: m4(cx + x, 0.024 * s, cz + z, s, s, s), c: col(rand() < 0.6 ? '#C8402F' : '#D9A25A') });
  }
}
function birch(x, z, s, rand) {
  L.ao.push({ m: m4(x, 0.006, z, 0.14 * s, 1, 0.14 * s) });
  L.trunk.push({
    m: m4(x, 0.2 * s, z, s * 0.7, s * 2, s * 0.7, rand() * TAU, (rand() - 0.5) * 0.1, (rand() - 0.5) * 0.1),
    c: shade('#ECE7DB', rand, 0.08)
  });
  const hue = 0.2 + rand() * 0.05,
    n = 5 + Math.floor(rand() * 3);
  for (let i = 0; i < n; i++) {
    const a = rand() * TAU,
      d = (i ? 0.04 + rand() * 0.05 : 0) * s,
      r = (0.055 + rand() * 0.035) * s;
    L.blob.push({
      m: m4(x + Math.cos(a) * d, (0.36 + rand() * 0.16) * s, z + Math.sin(a) * d, r, r * (0.95 + rand() * 0.3), r, rand() * TAU),
      c: new THREE.Color().setHSL(hue, 0.55, 0.3 + rand() * 0.1)
    });
  }
}
function beehives(P, x, z, rot) {
  const H = P.clone().multiply(m4(x, 0, z, 1, 1, 1, rot)),
    tones = ['#E9C46A', '#8FB8D8', '#F3EEE2'];
  for (let i = 0; i < 3; i++) {
    const bx = -0.085 + i * 0.085;
    for (const lx of [-0.02, 0.02]) part('wood', H, bx + lx, 0.012, 0, 0.01, 0.024, 0.05);
    part('plain', H, bx, 0.058, 0, 0.06, 0.07, 0.06, 0, 0, 0, col(tones[i]));
    part('plain', H, bx, 0.036, 0.031, 0.026, 0.008, 0.004, 0, 0, 0, col('#3A2E24'));
    part('wood', H, bx, 0.099, 0, 0.074, 0.012, 0.074);
  }
}
function crates(P, x, z, rot, rand, tones) {
  const S = P.clone().multiply(m4(x, 0, z, 1, 1, 1, rot));
  for (let i = 0; i < 2; i++) {
    const bx = i * 0.1;
    part('woodLight', S, bx, 0.025, 0, 0.085, 0.05, 0.065, i * 0.3);
    for (let k = 0; k < 4; k++) {
      const v = at(S, bx + ((k % 2) - 0.5) * 0.034, 0.056, (k < 2 ? -1 : 1) * 0.014);
      L.blob.push({ m: m4(v.x, v.y, v.z, 0.016, 0.014, 0.016), c: shade(tones[i % tones.length], rand, 0.15) });
    }
  }
}
function hayBales(g, rand, n) {
  for (let i = 0; i < n; i++) {
    const [x, z] = randHex(rand, 0.6),
      b = add(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 18), M.hay, x, 0.075, z, g);
    b.rotation.set(0, rand() * 3, Math.PI / 2);
  }
}
/* Felder: Reihen in einer von drei Richtungen, vier Feldfrüchte */
function field(g, P, cx, cz, rand, crop) {
  const a = (Math.floor(rand() * 3) * Math.PI) / 3,
    gap = { wheat: 0.105, lavender: 0.14, veg: 0.15, sun: 0.15 }[crop];
  const soil = { wheat: '#9C7836', lavender: '#6F8F52', veg: '#7A5A36', sun: '#8A6A3A' }[crop];
  let row = 0;
  for (let zi = -0.84; zi <= 0.85; zi += gap, row++) {
    const half = (Math.abs(zi) <= 0.5 ? A : (A * (1 - Math.abs(zi))) / 0.5) * 0.93;
    if (half < 0.08) continue;
    const [rx, rz] = turn(0, zi, a);
    L.ridge.push({ m: m4(cx + rx, 0.008, cz + rz, half * 2, 1, crop === 'wheat' ? 1 : 1.5, a), c: shade(soil, rand, 0.14) });
    const step = crop === 'wheat' ? WSTEP : crop === 'lavender' ? WSTEP * 0.85 : 0.09;
    let k = 0;
    for (let x = -half + 0.04; x < half - 0.03; x += step, k++) {
      const [px, pz] = turn(x + (rand() - 0.5) * 0.02, zi + (rand() - 0.5) * 0.03, a),
        X = cx + px,
        Z = cz + pz;
      if (crop === 'wheat') {
        const h = 0.8 + rand() * 0.5;
        L.wheat.push({
          m: m4(X, 0.075 * h, Z, 1, h, 1, rand() * 3, (rand() - 0.5) * 0.3, (rand() - 0.5) * 0.3),
          c: shade('#E3BE55', rand, 0.3)
        });
      } else if (crop === 'lavender') {
        const h = 0.5 + rand() * 0.25;
        L.wheat.push({
          m: m4(X, 0.016 + 0.075 * h, Z, 1.6, h, 1.6, rand() * 3, (rand() - 0.5) * 0.5, (rand() - 0.5) * 0.5),
          c: shade('#7E9A5A', rand, 0.25)
        });
        if (k % 2 === 0)
          L.flower.push({ m: m4(X, 0.02 + 0.15 * h, Z, 1.1, 1.5, 1.1), c: shade(rand() < 0.75 ? '#9A78D8' : '#B79BF0', rand, 0.2) });
      } else if (crop === 'veg') {
        const kind = row % 3;
        if (kind === 0) {
          const r = 0.024 + rand() * 0.01;
          L.blob.push({
            m: m4(X, 0.016 + r * 0.7, Z, r, r * 0.8, r, rand() * TAU),
            c: new THREE.Color().setHSL(0.27 + rand() * 0.08, 0.5, 0.33 + rand() * 0.1)
          });
        } else if (kind === 1) {
          if (k % 2 === 0) {
            const r = 0.026 + rand() * 0.012;
            L.blob.push({ m: m4(X, 0.016 + r * 0.6, Z, r, r * 0.72, r, rand() * TAU), c: shade('#E0802E', rand, 0.2) });
          } else
            for (let t = 0; t < 2; t++)
              L.tuft.push({
                m: m4(
                  X + (rand() - 0.5) * 0.03,
                  0.04,
                  Z + (rand() - 0.5) * 0.03,
                  1.5,
                  0.7,
                  1.5,
                  rand() * TAU,
                  (rand() - 0.5) * 0.9,
                  (rand() - 0.5) * 0.9
                ),
                c: shade('#4F8F40', rand, 0.3)
              });
        } else
          for (let t = 0; t < 3; t++)
            L.tuft.push({
              m: m4(
                X + (rand() - 0.5) * 0.02,
                0.05,
                Z + (rand() - 0.5) * 0.02,
                1.1,
                1.1 + rand() * 0.5,
                1.1,
                rand() * TAU,
                (rand() - 0.5) * 0.4,
                (rand() - 0.5) * 0.4
              ),
              c: shade('#6FAE4E', rand, 0.3)
            });
      } else {
        const h = 0.95 + rand() * 0.4;
        L.reed.push({
          m: m4(X, 0.016 + 0.09 * h, Z, 1.1, h, 1.1, 0, (rand() - 0.5) * 0.12, (rand() - 0.5) * 0.12),
          c: shade('#5E9A44', rand, 0.2)
        });
        L.tuft.push({ m: m4(X, 0.016 + 0.08 * h, Z, 2.2, 0.5, 2.2, rand() * TAU, 1.2, 0), c: shade('#5E9A44', rand, 0.2) });
        L.flower.push({ m: m4(X, 0.02 + 0.18 * h, Z, 2.4, 1.1, 2.4), c: shade('#F4C430', rand, 0.12) });
        L.flower.push({ m: m4(X, 0.03 + 0.18 * h, Z, 1.15, 0.9, 1.15), c: col('#5A3B1E') });
      }
    }
  }
  const [f1x, f1z] = turn(-A * 0.9, -0.42, a),
    [f2x, f2z] = turn(-A * 0.9, 0.42, a);
  fence(P, f1x, f1z, f2x, f2z);
  if (crop === 'wheat') {
    hayBales(g, rand, 2 + Math.floor(rand() * 3));
    flowers(cx, cz, rand, 9, ['#D8362C', '#5B7FD6'], 0.135, 0.8);
  } else if (crop === 'lavender') {
    const [x, z] = turn(A * 0.62, 0, a + Math.PI / 2);
    beehives(P, x, z, rand() * TAU);
  } else if (crop === 'veg') {
    const [x, z] = turn(A * 0.66, 0.1, a);
    crates(P, x, z, rand() * TAU, rand, ['#E0802E', '#C8402F', '#7FB24A']);
  }
}
function villageEnd(cx, cz, rand, clear, plaza) {
  for (let i = 0; i < 7; i++) {
    const [x, z] = randHex(rand, 0.84);
    if (clear.some(c => Math.hypot(x - c[0], z - c[1]) < c[2] + 0.1) || Math.hypot(x - plaza[0], z - plaza[1]) < plaza[2] + 0.04) continue;
    leafTree(cx + x, cz + z, 0.8 + rand() * 0.5, rand);
  }
  clear.push(plaza);
  tufts(cx, cz, rand, 70, '#64A349', clear);
  flowers(cx, cz, rand, 14, ['#FFFFFF', '#FFD84D']);
  W.main && claimLight(cx, cz);
}
