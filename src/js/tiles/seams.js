/* ---------- Übergänge und große Gebiete: was zwischen zwei Kacheln wächst und was ein Gebiet zeigt, wenn es groß geworden ist ---------- */
const SEAM_I = m4(0, 0, 0, 1, 1, 1);
const isWet = type => type === 'wasser' || type === 'fluss';
/* Jede Kante gehört der später gelegten Kachel: sie schmückt ihre Seite zum älteren Nachbarn.
   So entsteht der Übergang beim Legen und sieht nach einem Neuaufbau der Insel genauso aus. */
function seams(t, cx, cz) {
  const me = tiles.indexOf(t);
  if (me < 0 || t.opt === 'home') return;
  const rand = rng((t.seed ^ 0x51ed270b) >>> 0);
  for (const [a, b] of DIRS) {
    const n = map.get(key(t.q + a, t.r + b));
    if (!n || tiles.indexOf(n) > me) continue;
    if (n.type === t.type) {
      // von der Schafweide nebenan ist ein Schaf auf die Wiese herübergekommen
      const NR = !n.opt && RBY[n.type + n.v];
      if (t.type === 'wiese' && NR && NR.key === 'schafe' && !(RBY[t.type + t.v] || {}).key) {
        const [nx0, nz0] = pos(n.q, n.r),
          sx = cx + (nx0 - cx) * 0.3 + (rand() - 0.5) * 0.3,
          sz = cz + (nz0 - cz) * 0.3 + (rand() - 0.5) * 0.3,
          rot = rand() * TAU;
        moving({ kind: 'graze' }, () => sheep(0, 0, sx, sz, rot, rand, false));
      }
      continue;
    }
    const [nx, nz] = pos(n.q, n.r),
      len = Math.hypot(nx - cx, nz - cz),
      ux = (nx - cx) / len,
      uz = (nz - cz) / len,
      spot = (along, side) => [cx + (ux * along - uz * side) * R, cz + (uz * along + ux * side) * R],
      row = (count, along, make) => {
        for (let i = 0; i < count; i++) {
          const [x, z] = spot(along + (rand() - 0.5) * 0.08, (rand() - 0.5) * 0.8);
          make(x, z);
        }
      },
      A = t.type,
      B = n.type;
    if (isWet(B) && !isWet(A)) {
      // Ufer: Schilf und ein paar Steine am Land
      if (A !== 'wueste' && A !== 'berg')
        row(5, 0.8, (x, z) => {
          const h = 0.6 + rand() * 0.7;
          L.reed.push({ m: m4(x, 0.08 * h, z, 1, h, 1, 0, (rand() - 0.5) * 0.2, (rand() - 0.5) * 0.2), c: shade('#6C9A4A', rand, 0.3) });
        });
      row(2, 0.82, (x, z) => rockAt(x, 0, z, 0.35 + rand() * 0.4, rand));
    } else if (A === 'wasser' && !isWet(B)) {
      // im Wasser: Steine vor dem Ufer
      row(2, 0.74, (x, z) => rockAt(x, -0.11, z, 0.5 + rand() * 0.5, rand, 0.5));
    } else if (B === 'wald' && (A === 'wiese' || A === 'feld' || A === 'dorf')) {
      // Waldrand: junge Bäume und Büsche laufen in die Nachbarkachel aus
      row(1, 0.74, (x, z) => pine(x, 0, z, 0.42 + rand() * 0.14, rand));
      row(2, 0.8, (x, z) => bush(x, 0, z, 0.8 + rand() * 0.5, rand));
    } else if (A === 'wald' && (B === 'wiese' || B === 'feld' || B === 'dorf')) {
      row(3, 0.82, (x, z) => bush(x, 0, z, 0.8 + rand() * 0.5, rand));
    } else if ((A === 'feld' && (B === 'wiese' || B === 'dorf')) || (A === 'wiese' && B === 'feld')) {
      // Weidezaun zwischen Feld und Wiese, mit einer Lücke als Durchgang
      const [x1, z1] = spot(0.83, -0.42),
        [x2, z2] = spot(0.83, -0.08),
        [x3, z3] = spot(0.83, 0.12),
        [x4, z4] = spot(0.83, 0.42);
      fence(SEAM_I, x1, z1, x2, z2);
      fence(SEAM_I, x3, z3, x4, z4);
    } else if (B === 'berg' && !isWet(A)) {
      // Geröll am Fuß des Bergs
      row(3, 0.8, (x, z) => rockAt(x, 0, z, 0.5 + rand() * 0.7, rand));
    } else if (A === 'berg' && !isWet(B)) {
      row(2, 0.84, (x, z) => rockAt(x, 0, z, 0.4 + rand() * 0.5, rand));
    }
  }
}
/* Ab dieser Größe zeigt ein Gebiet, dass es groß ist */
const BIG_AT = { wald: 5, wiese: 5, feld: 5, dorf: 4 };
const BIG_NAME = { wald: 'Großer Wald', wiese: 'Weite Wiesen', feld: 'Weites Ackerland', dorf: 'Große Siedlung' };
function grand(t, cx, cz) {
  const rand = rng((t.seed ^ 0x2b1d93c7) >>> 0),
    [ox, oz] = randHex(rand, 0.35),
    x = cx + ox,
    z = cz + oz;
  if (t.type === 'wald') {
    // alte, hohe Bäume überragen den Wald
    pine(x, 0, z, 1.5 + rand() * 0.3, rand);
    if (t.seed & 4)
      for (let i = 0; i < 2; i++) {
        // Vögel kreisen über den Wipfeln
        const bx = x + (i ? 0.12 : -0.1),
          by = 0.95 + i * 0.12,
          rot = rand() * TAU;
        moving({ kind: 'circle' }, () => {
          L.blob.push({ m: m4(bx, by, z, 0.018, 0.012, 0.03, rot), c: col('#2E2A2A') });
          L.blob.push({ m: m4(bx, by + 0.006, z, 0.05, 0.004, 0.016, rot), c: col('#2E2A2A') });
        });
      }
    if (rand() < 0.6) pine(cx - ox * 1.4, 0, cz - oz * 1.4, 1.25 + rand() * 0.25, rand);
  } else if (t.type === 'wiese') {
    if (t.seed & 2) birch(x, z, 1.7 + rand() * 0.3, rand);
    flowers(cx, cz, rand, 10, ['#F6EBD2', '#F2A7B5', '#FFD15C']);
  } else if (t.type === 'feld') {
    if (t.seed & 2) {
      // Vogelscheuche
      const S = m4(x, 0, z, 1, 1, 1, rand() * TAU);
      part('wood', S, 0, 0.11, 0, 0.014, 0.22, 0.014);
      part('wood', S, 0, 0.16, 0, 0.16, 0.012, 0.012);
      part('plain', S, 0, 0.15, 0, 0.07, 0.08, 0.03, 0, 0, 0, col('#C8402F'));
      part('plain', S, 0, 0.225, 0, 0.04, 0.04, 0.04, 0, 0, 0, col('#E9C46A'));
    }
  } else if (t.type === 'dorf') {
    if (t.seed & 2) {
      // Glockenturm
      const S = m4(x, 0, z, 1, 1, 1, rand() * TAU);
      part('plain', S, 0, 0.19, 0, 0.09, 0.38, 0.09, 0, 0, 0, col('#F3EEE2'));
      part('plain', S, 0, 0.4, 0, 0.11, 0.04, 0.11, 0, 0, 0, col('#B5523B'));
      part('plain', S, 0, 0.45, 0, 0.07, 0.07, 0.07, 0, 0, 0, col('#B5523B'));
      part('plain', S, 0, 0.3, 0.047, 0.03, 0.05, 0.004, 0, 0, 0, col('#3A2E24'));
    } else {
      // Fahnenmast auf dem Platz
      const S = m4(x, 0, z, 1, 1, 1, rand() * TAU);
      part('wood', S, 0, 0.14, 0, 0.012, 0.28, 0.012);
      part('plain', S, 0.035, 0.25, 0, 0.07, 0.04, 0.006, 0, 0, 0, col('#E9C46A'));
    }
  }
}

/* Stufe Ultra: jede Kachel bekommt mehr Kleinteile, passend zu ihrer Landschaft */
function lush(t, cx, cz) {
  const rand = rng((t.seed ^ 0x7f4a7c15) >>> 0),
    spot = m => {
      const [x, z] = randHex(rand, m);
      return [cx + x, cz + z];
    };
  if (t.type === 'wiese' || t.type === 'wald' || t.type === 'dorf') {
    tufts(cx, cz, rand, t.type === 'wiese' ? 70 : 40, t.type === 'wald' ? '#4F8F45' : '#7DB95A');
    flowers(cx, cz, rand, t.type === 'wiese' ? 16 : 6, ['#F6EBD2', '#F2A7B5', '#FFD15C', '#B9A6E8']);
    for (let i = 0; i < 3; i++) {
      const [x, z] = spot(0.86);
      rockAt(x, 0, z, 0.2 + rand() * 0.25, rand);
    }
    if (t.type === 'wald') shrooms(cx, cz, rand, 5);
  } else if (t.type === 'feld') {
    flowers(cx, cz, rand, 8, ['#D9573F', '#5B8DD9', '#F6EBD2']); // Mohn und Kornblumen im Feld
  } else if (t.type === 'berg') {
    for (let i = 0; i < 7; i++) {
      const [x, z] = spot(0.9);
      rockAt(x, 0, z, 0.25 + rand() * 0.5, rand);
    }
    tufts(cx, cz, rand, 24, '#7C9A62');
  } else if (t.type === 'wasser') {
    for (let i = 0; i < 4; i++) {
      const [x, z] = spot(0.7),
        r = 0.035 + rand() * 0.03;
      L.lily.push({ m: m4(x, -0.097, z, r, 1, r, rand() * 6) });
    }
  } else if (t.type === 'wueste') {
    for (let i = 0; i < 6; i++) {
      const [x, z] = spot(0.9);
      rockAt(x, 0, z, 0.2 + rand() * 0.35, rand, 0.62);
    }
  }
}
