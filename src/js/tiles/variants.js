/* ---------- VARIANTS: die Gesichter jeder Landschaft; der Seed der Kachel wählt eines ---------- */
const VARIANTS = {
  wald: [
    [0.3, (g, P, cx, cz, rand, opt) => BASE.wald(g, P, cx, cz, rand, opt)],
    [
      0.26,
      (g, P, cx, cz, rand) => {
        // Mischwald
        W.main && addFlies(cx, cz, rand);
        for (let i = 0; i < 8; i++) {
          const [x, z] = randHex(rand, 0.86);
          pine(cx + x, 0, cz + z, 0.8 + rand() * 0.7, rand);
        }
        for (let i = 0; i < 6; i++) {
          const [x, z] = randHex(rand, 0.8);
          leafTree(cx + x, cz + z, 1.15 + rand() * 0.65, rand);
        }
        scatter(cx, cz, rand, 3, 8, 0.3);
        shrooms(cx, cz, rand, 6);
        tufts(cx, cz, rand, 65, '#4F8F40');
      }
    ],
    [
      0.22,
      (g, P, cx, cz, rand) => {
        // Lichtung mit Feuerstelle
        W.main && addFlies(cx, cz, rand);
        for (let i = 0, n = 0; i < 40 && n < 12; i++) {
          const [x, z] = randHex(rand, 0.88);
          if (Math.hypot(x, z) < 0.46) continue;
          pine(cx + x, 0, cz + z, 0.85 + rand() * 0.7, rand);
          n++;
        }
        for (let k = 0; k < 8; k++)
          rockAt(cx + Math.cos(k * 0.785) * 0.085, 0, cz + Math.sin(k * 0.785) * 0.085, 0.28 + rand() * 0.1, rand, 0.62);
        part('timber', P, 0, 0.022, 0, 0.11, 0.022, 0.024, 0.5, 0, 0.25);
        part('timber', P, 0, 0.022, 0, 0.11, 0.022, 0.024, 2.1, 0, 0.25);
        L.flower.push({ m: m4(cx, 0.03, cz, 1.6, 1.2, 1.6), c: col('#F2A23C') });
        W.main && addGlow(new THREE.Vector3(cx, 0.07, cz));
        for (const a of [0.9, 3.4]) part('wood', P, Math.sin(a) * 0.24, 0.028, Math.cos(a) * 0.24, 0.2, 0.045, 0.05, a + Math.PI / 2);
        const [sx, sz] = turn(0.3, 0, 5.2);
        add(new THREE.CylinderGeometry(0.04, 0.05, 0.05, 10), M.woodLight, sx, 0.025, sz, g);
        scatter(cx, cz, rand, 2, 4, 0.31);
        shrooms(cx, cz, rand, 10);
        tufts(cx, cz, rand, 55, '#4F8F40', [[0, 0, 0.14]]);
        flowers(cx, cz, rand, 12, ['#FFFFFF', '#B79BF0'], 0.04, 0.4);
      }
    ],
    [
      0.22,
      (g, P, cx, cz, rand) => {
        // Birkenhain
        W.main && addFlies(cx, cz, rand);
        for (let i = 0; i < 11; i++) {
          const [x, z] = randHex(rand, 0.84);
          birch(cx + x, cz + z, 1.05 + rand() * 0.55, rand);
        }
        for (let i = 0; i < 3; i++) {
          const [x, z] = randHex(rand, 0.86);
          pine(cx + x, 0, cz + z, 0.6 + rand() * 0.35, rand);
        }
        scatter(cx, cz, rand, 4, 6, 0.26);
        shrooms(cx, cz, rand, 5);
        tufts(cx, cz, rand, 75, '#63A047');
        flowers(cx, cz, rand, 18, ['#FFFFFF', '#FFD84D']);
      }
    ]
  ],
  wiese: [
    [0.28, (g, P, cx, cz, rand, opt) => BASE.wiese(g, P, cx, cz, rand, opt)],
    [
      0.26,
      (g, P, cx, cz, rand) => {
        // Blumenwiese mit Bienenstöcken
        tufts(cx, cz, rand, 85, '#5FA045');
        // Schmetterlinge: je zwei kleine Flügel
        for (let k = 0; k < 3; k++) {
          const [bx, bz] = randHex(rand, 0.45),
            tone = col(['#FFFFFF', '#FFD84D', '#F59AC0'][k]);
          moving({ kind: 'flutter' }, () => {
            for (const side of [-0.012, 0.012]) L.blob.push({ m: m4(cx + bx + side, 0.1, cz + bz, 0.011, 0.003, 0.009), c: tone });
          });
        }
        for (const tones of [
          ['#F25C5C', '#F59AC0'],
          ['#FFD84D', '#FFFFFF'],
          ['#B79BF0', '#7FA6F0'],
          ['#FFFFFF', '#F59AC0']
        ]) {
          const [px, pz] = randHex(rand, 0.6);
          for (let i = 0; i < 30; i++) {
            const d = Math.sqrt(rand()) * 0.3,
              an = rand() * TAU,
              x = px + Math.cos(an) * d,
              z = pz + Math.sin(an) * d;
            if (inHex(x, z, 0.9)) L.flower.push({ m: m4(cx + x, 0.04, cz + z, 1, 1, 1), c: col(tones[Math.floor(rand() * 2)]) });
          }
        }
        const [hx, hz] = randHex(rand, 0.5);
        beehives(P, hx, hz, rand() * TAU);
        const [tx, tz] = randHex(rand, 0.7);
        leafTree(cx + tx, cz + tz, 1.1 + rand() * 0.5, rand);
        scatter(cx, cz, rand, 2, 4, 0.28);
      }
    ],
    [
      0.26,
      (g, P, cx, cz, rand) => {
        // Obstwiese: kleine Bäume in Reih und Glied auf gemähter Wiese, damit sie nicht nach Wald aussieht
        tufts(cx, cz, rand, 45, '#7DB957');
        const a0 = rand() * TAU,
          red = rand() < 0.6,
          fruit = red ? '#D8362C' : '#F2C94C',
          spots = [];
        for (let row = -1; row <= 1; row++)
          for (let k = 0; k < (row ? 2 : 3); k++) spots.push(turn((k - (row ? 0.5 : 1)) * 0.46, row * 0.4, a0));
        const skip = Math.floor(rand() * spots.length); // eine Lücke in der Reihe: dort stehen Leiter und Kisten
        spots.forEach(([tx, tz], n) => {
          const x = cx + tx,
            z = cz + tz;
          if (n === skip) {
            crates(P, tx, tz, rand() * TAU, rand, [fruit]);
            return;
          }
          const s = 0.6 + rand() * 0.1;
          L.ao.push({ m: m4(x, 0.006, z, 0.16, 1, 0.16) });
          leafTree(x, z, s, rand);
          for (let k = 0; k < 7; k++) {
            const b = rand() * TAU,
              r = (0.09 + rand() * 0.06) * s;
            L.blob.push({
              m: m4(x + Math.cos(b) * r, (0.2 + rand() * 0.16) * s, z + Math.sin(b) * r, 0.016, 0.016, 0.016),
              c: shade(fruit, rand, 0.15)
            });
          }
          for (let k = 0; k < 2; k++) {
            const b = rand() * TAU,
              r = 0.05 + rand() * 0.07;
            L.flower.push({ m: m4(x + Math.cos(b) * r, 0.014, z + Math.sin(b) * r, 0.8, 0.8, 0.8), c: col(fruit) });
          }
        });
        const [lx, lz] = spots[(skip + 1) % spots.length],
          LP = P.clone().multiply(m4(lx + 0.1, 0, lz + 0.02, 1, 1, 1, rand() * TAU, 0, 0.32)); // Leiter am Nachbarbaum
        for (const sx of [-0.022, 0.022]) part('woodLight', LP, sx, 0.11, 0, 0.008, 0.22, 0.008);
        for (let k = 0; k < 5; k++) part('woodLight', LP, 0, 0.03 + k * 0.042, 0, 0.044, 0.006, 0.006);
        const [f1x, f1z] = turn(-0.44, 0.62, a0),
          [f2x, f2z] = turn(0.44, 0.62, a0);
        fence(P, f1x, f1z, f2x, f2z);
        flowers(cx, cz, rand, 34, ['#FFFFFF', '#FFFFFF', '#FFD84D']);
        scatter(cx, cz, rand, 1, 1, 0.28);
      }
    ],
    [
      0.2,
      (g, P, cx, cz, rand) => {
        // Steinkreis
        tufts(cx, cz, rand, 95, '#5FA045', [[0, 0, 0.1]]);
        const a0 = rand() * TAU,
          n = 7 + Math.floor(rand() * 2);
        for (let i = 0; i < n; i++) {
          const an = a0 + (i * TAU) / n,
            x = cx + Math.sin(an) * 0.42,
            z = cz + Math.cos(an) * 0.42,
            h = 1.5 + rand() * 1.0,
            tone = 0.56 + rand() * 0.1;
          L.ao.push({ m: m4(x, 0.006, z, 0.09, 1, 0.09) });
          L.rock.push({
            m: m4(x, h * 0.085, z, 0.55 + rand() * 0.15, h, 0.36 + rand() * 0.1, an, (rand() - 0.5) * 0.16, (rand() - 0.5) * 0.16),
            c: new THREE.Color(tone, tone * 1.02, tone * 0.98)
          });
        }
        L.rock.push({ m: m4(cx, 0.02, cz, 1.0, 0.4, 0.75, rand() * 3), c: new THREE.Color(0.6, 0.61, 0.59) });
        flowers(cx, cz, rand, 45, ['#FFFFFF', '#B79BF0', '#FFD84D']);
        const [tx, tz] = turn(0.72, 0, rand() * TAU);
        leafTree(cx + tx, cz + tz, 1 + rand() * 0.4, rand);
        scatter(cx, cz, rand, 4, 3, 0.28);
      }
    ]
  ],
  feld: [
    [0.26, (g, P, cx, cz, rand, opt) => BASE.feld(g, P, cx, cz, rand, opt)],
    [0.2, (g, P, cx, cz, rand) => field(g, P, cx, cz, rand, 'wheat')],
    [0.2, (g, P, cx, cz, rand) => field(g, P, cx, cz, rand, 'lavender')],
    [0.2, (g, P, cx, cz, rand) => field(g, P, cx, cz, rand, 'veg')],
    [0.14, (g, P, cx, cz, rand) => field(g, P, cx, cz, rand, 'sun')]
  ],
  dorf: [
    [0.38, (g, P, cx, cz, rand, opt) => BASE.dorf(g, P, cx, cz, rand, opt)],
    [
      0.32,
      (g, P, cx, cz, rand) => {
        // Bauernhof
        const roofs = ['roofA', 'roofB', 'roofC'],
          r0 = Math.floor(rand() * 3),
          clear = [];
        add(new THREE.CylinderGeometry(0.27, 0.28, 0.012, 24), M.path, 0.02, 0.006, 0.1, g, false);
        house(g, P, -0.36, -0.28, 0.25, 0.34, 0.42, 0.24, roofs[r0], rand, true);
        clear.push([-0.36, -0.28, 0.38]);
        house(g, P, 0.43, -0.12, -1.25, 0.3, 0.4, 0.2, roofs[(r0 + 1) % 3], rand, false);
        clear.push([0.43, -0.12, 0.36]);
        for (let i = 0; i < 3; i++) {
          const b = add(
            new THREE.CylinderGeometry(0.06, 0.06, 0.09, 16),
            M.hay,
            0.3 + i * 0.11 - (i === 2 ? 0.165 : 0),
            0.065 + (i === 2 ? 0.1 : 0),
            0.52,
            g
          );
          b.rotation.set(Math.PI / 2, 0, 0);
        }
        clear.push([0.36, 0.52, 0.2]);
        fence(P, -0.7, 0.2, -0.36, 0.6);
        fence(P, -0.36, 0.6, -0.02, 0.66);
        const GP = P.clone().multiply(m4(-0.42, 0, 0.3, 1, 1, 1, 0.85));
        for (let r = 0; r < 3; r++) {
          part('plain', GP, 0, 0.008, r * 0.05, 0.2, 0.016, 0.03, 0, 0, 0, col('#6B4A35'));
          for (let k = 0; k < 6; k++)
            part(
              'plain',
              GP,
              -0.08 + k * 0.032,
              0.026,
              r * 0.05,
              0.016,
              0.022,
              0.016,
              rand() * 2,
              0,
              0,
              col(r === 1 ? '#D9772E' : '#5FA24A')
            );
        }
        clear.push([-0.4, 0.36, 0.2]);
        lamp(P, 0.05, -0.12);
        stonesPath(
          P,
          [
            [0.02, 0.1],
            [-0.2, -0.08]
          ],
          rand
        );
        stonesPath(
          P,
          [
            [0.02, 0.1],
            [0.26, -0.02]
          ],
          rand
        );
        villageEnd(cx, cz, rand, clear, [0.02, 0.1, 0.28]);
      }
    ],
    [
      0.3,
      (g, P, cx, cz, rand) => {
        // Rundling: vier kleine Häuser um eine Linde
        const roofs = ['roofA', 'roofB', 'roofC'],
          r0 = Math.floor(rand() * 3),
          a0 = rand() * TAU,
          clear = [];
        add(new THREE.CylinderGeometry(0.25, 0.26, 0.012, 24), M.path, 0, 0.006, 0, g, false);
        for (let i = 0; i < 4; i++) {
          const an = a0 + (i * TAU) / 4 + (rand() - 0.5) * 0.25,
            x = Math.sin(an) * 0.52,
            z = Math.cos(an) * 0.52;
          house(
            g,
            P,
            x,
            z,
            Math.atan2(-x, -z),
            0.21 + rand() * 0.03,
            0.25 + rand() * 0.04,
            0.16 + rand() * 0.04,
            roofs[(r0 + i) % 3],
            rand,
            i % 2 === 0
          );
          clear.push([x, z, 0.26]);
          stonesPath(
            P,
            [
              [Math.sin(an) * 0.12, Math.cos(an) * 0.12],
              [x * 0.62, z * 0.62]
            ],
            rand
          );
        }
        leafTree(cx, cz, 1.7, rand);
        for (let k = 0; k < 6; k++)
          part('woodLight', P, Math.sin(k * 1.047) * 0.075, 0.03, Math.cos(k * 1.047) * 0.075, 0.07, 0.012, 0.026, k * 1.047);
        lamp(P, Math.sin(a0 + 0.78) * 0.2, Math.cos(a0 + 0.78) * 0.2);
        villageEnd(cx, cz, rand, clear, [0, 0, 0.26]);
      }
    ]
  ],
  berg: [
    [
      0.28,
      (g, P, cx, cz, rand) =>
        mountain(
          g,
          cx,
          cz,
          rand,
          [
            [0.02, -0.05, 0.6, 1.35],
            [-0.4, 0.3, 0.34, 0.68],
            [0.42, 0.3, 0.3, 0.56]
          ],
          16,
          4
        )
    ],
    [
      0.24,
      (g, P, cx, cz, rand) =>
        mountain(
          g,
          cx,
          cz,
          rand,
          [
            [0, 0, 0.72, 1.75],
            [0.5, 0.28, 0.2, 0.3],
            [-0.46, -0.3, 0.17, 0.24]
          ],
          12,
          8
        )
    ], // Einzelgipfel
    [
      0.26,
      (g, P, cx, cz, rand) =>
        mountain(
          g,
          cx,
          cz,
          rand,
          [
            [-0.52, 0.04, 0.3, 0.62],
            [-0.2, -0.04, 0.4, 1.05],
            [0.16, 0.05, 0.42, 1.2],
            [0.5, -0.03, 0.32, 0.72]
          ],
          14,
          5
        )
    ], // Grat
    [
      0.22,
      (g, P, cx, cz, rand) => {
        // Bergsee
        const a = mountain(
          g,
          cx,
          cz,
          rand,
          [
            [-0.26, -0.36, 0.46, 1.05],
            [0.3, -0.4, 0.36, 0.78],
            [-0.56, 0.12, 0.22, 0.36]
          ],
          8,
          4,
          [0.12, 0.3, 0.34]
        );
        const [lx, lz] = turn(0.12, 0.3, a);
        add(new THREE.CylinderGeometry(0.25, 0.25, 0.014, 22), waterMat, lx, 0.004, lz, g, false).scale.z = 0.8;
        for (let k = 0; k < 11; k++) {
          const b = k * 0.571 + rand() * 0.3;
          rockAt(cx + lx + Math.cos(b) * 0.26, 0, cz + lz + Math.sin(b) * 0.21, 0.35 + rand() * 0.45, rand, 0.6);
        }
        for (let k = 0; k < 4; k++) {
          const b = rand() * TAU;
          L.reed.push({
            m: m4(cx + lx + Math.cos(b) * 0.2, 0.06, cz + lz + Math.sin(b) * 0.16, 1, 0.7, 1),
            c: shade('#6C9A4A', rand, 0.3)
          });
        }
      }
    ]
  ],
  wasser: [
    [0.38, (g, P, cx, cz, rand, opt) => BASE.wasser(g, P, cx, cz, rand, opt)],
    [
      0.32,
      (g, P, cx, cz, rand) => {
        // Ententeich
        shore(cx, cz, rand, 20, 6, 4);
        for (let i = 0, n = 3 + Math.floor(rand() * 2); i < n; i++) {
          const [x, z] = randHex(rand, 0.6),
            rot = rand() * TAU,
            S = P.clone().multiply(m4(x, -0.1, z, 1, 1, 1, rot)),
            tone = i === 0 ? '#5B4636' : '#F5F2EB';
          moving({ kind: 'swim' }, () => {
            let v = at(S, 0, 0.014, 0);
            L.blob.push({ m: m4(v.x, v.y, v.z, 0.026, 0.02, 0.04, rot), c: col(tone) });
            v = at(S, 0, 0.042, 0.03);
            L.blob.push({ m: m4(v.x, v.y, v.z, 0.015, 0.015, 0.015), c: col(i === 0 ? '#2F6B4F' : tone) });
            v = at(S, 0, 0.022, -0.038);
            L.blob.push({ m: m4(v.x, v.y, v.z, 0.01, 0.012, 0.012), c: col(tone) });
            part('plain', S, 0, 0.04, 0.05, 0.01, 0.006, 0.016, 0, 0, 0, col('#E8832E'));
          });
        }
      }
    ],
    [
      0.3,
      (g, P, cx, cz, rand) => {
        // kleine Insel im See
        shore(cx, cz, rand, 12, 6, 3);
        const [x, z] = randHex(rand, 0.3),
          X = cx + x,
          Z = cz + z,
          rot = rand() * TAU;
        L.rock.push({ m: m4(X, -0.13, Z, 3.3, 0.9, 2.8, rot), c: new THREE.Color(0.72, 0.66, 0.5) });
        L.blob.push({ m: m4(X, -0.1, Z, 0.27, 0.085, 0.22, rot), c: col('#6BA849') });
        if (rand() < 0.5) pine(X, -0.03, Z, 1.0 + rand() * 0.4, rand);
        else {
          pine(X - 0.07, -0.035, Z + 0.02, 0.8 + rand() * 0.2, rand);
          pine(X + 0.08, -0.04, Z - 0.03, 0.6 + rand() * 0.2, rand);
        }
        for (let k = 0; k < 4; k++) {
          const b = rand() * TAU;
          rockAt(X + Math.cos(b) * 0.24, -0.11, Z + Math.sin(b) * 0.2, 0.4 + rand() * 0.5, rand, 0.6);
        }
        for (let k = 0; k < 6; k++) {
          const b = rand() * TAU,
            d = rand() * 0.16;
          L.flower.push({
            m: m4(X + Math.cos(b) * d, -0.015 - d * 0.12, Z + Math.sin(b) * d * 0.8, 1, 1, 1),
            c: col(rand() < 0.5 ? '#FFFFFF' : '#FFD84D')
          });
        }
      }
    ]
  ]
};
function mountain(g, cx, cz, rand, peaks, rocks, pines, lake) {
  const a = rand() * TAU,
    tops = peaks.map(([x, z, r, h]) => {
      const [px, pz] = turn(x, z, a),
        k = 0.9 + rand() * 0.2;
      peak(g, px, pz, r * k, h * (0.88 + rand() * 0.24), rand() * 9);
      return [px, pz, r * k];
    });
  const L0 = lake && turn(lake[0], lake[1], a);
  const free = (x, z) => !(L0 && Math.hypot(x - L0[0], z - L0[1]) < lake[2]);
  for (let i = 0; i < rocks; i++) {
    const [x, z] = randHex(rand, 0.92);
    if (free(x, z)) rockAt(cx + x, 0, cz + z, 0.4 + rand() * 1.1, rand);
  }
  for (let i = 0, n = 0; i < 40 && n < pines; i++) {
    const [x, z] = randHex(rand, 0.9);
    if (!free(x, z) || tops.some(t => Math.hypot(x - t[0], z - t[1]) < t[2] * 0.8)) continue;
    pine(cx + x, 0, cz + z, 0.6 + rand() * 0.45, rand);
    n++;
  }
  tufts(cx, cz, rand, 30, '#7A9A5E', L0 ? [[L0[0], L0[1], lake[2] - 0.06]] : undefined);
  return a;
}
function shore(cx, cz, rand, reeds, rocks, lilies) {
  for (let i = 0; i < lilies; i++) {
    const [x, z] = randHex(rand, 0.82),
      r = 0.04 + rand() * 0.035;
    L.lily.push({ m: m4(cx + x, -0.097, cz + z, r, 1, r, rand() * 6) });
  }
  for (let i = 0; i < reeds; i++) {
    const a = rand() * TAU,
      d = 0.8 + rand() * 0.12,
      x = Math.sin(a) * d * A,
      z = Math.cos(a) * d * A,
      h = 0.7 + rand() * 0.9;
    L.reed.push({
      m: m4(cx + x, -0.1 + 0.09 * h, cz + z, 1, h, 1, 0, (rand() - 0.5) * 0.2, (rand() - 0.5) * 0.2),
      c: shade('#6C9A4A', rand, 0.3)
    });
    if (rand() < 0.5) L.cat.push({ m: m4(cx + x, -0.1 + 0.18 * h, cz + z, 1, 1, 1), c: col('#5A3B28') });
  }
  for (let i = 0; i < rocks; i++) {
    const a = rand() * TAU;
    rockAt(cx + Math.sin(a) * 0.86 * A, -0.11, cz + Math.cos(a) * 0.86 * A, 0.25 + rand() * 0.4, rand, 0.62);
  }
}
