/* ---------- Kacheln ---------- */
const animated = { blades: [], boats: [], lights: [] };
const capLow = new THREE.CylinderGeometry(R * 0.993, R * 0.993, 0.1, 6);
const capBevel = new THREE.CylinderGeometry(R * 0.95, R * 0.993, 0.04, 6);
const soilGeo = new THREE.CylinderGeometry(R * 0.99, R * 0.93, 0.5, 6, 3);
const waterTopGeo = new THREE.CylinderGeometry(R * 1.001, R * 1.001, 0.02, 6);
const waterBodyGeo = new THREE.CylinderGeometry(R * 0.993, R * 0.96, 0.2, 6);

const CAPCOL = { wald: col('#6BA849'), wiese: col('#7AB854'), dorf: col('#82B85B'), feld: col('#B9903F'), berg: col('#9AA29A') };
function baseTile(type, cx, cz, rand) {
  const g = new THREE.Group();
  g.position.set(cx, 0, cz);
  W.root.add(g);
  const wg = new THREE.Group();
  W.root.add(wg);
  W.groups.push(g, wg);
  CUR = { g, wg, emitters: [] };
  if (type === 'wasser') {
    L.waterTop.push({ m: m4(cx, -0.11, cz, 1, 1, 1) });
    L.waterBody.push({ m: m4(cx, -0.22, cz, 1, 1, 1) });
    L.soilLow.push({ m: m4(cx, -0.48, cz, 1, 1, 1) });
  } else {
    const c = CAPCOL[type];
    L.capLow.push({ m: m4(cx, -0.09, cz, 1, 1, 1), c });
    L.capBevel.push({ m: m4(cx, -0.02, cz, 1, 1, 1), c });
    L.soil.push({ m: m4(cx, -0.39, cz, 1, 1, 1) });
  }
  const depth = 0.7 + rand() * 1.2;
  L.under.push({ m: m4(cx, -0.64 - depth / 2, cz, 1, depth, 1, (Math.floor(rand() * 6) * Math.PI) / 3), c: shade('#77706B', rand, 0.18) });
  for (let i = 0; i < 3; i++) {
    const a = rand() * TAU,
      d = 0.5 + rand() * 0.35;
    rockAt(cx + Math.cos(a) * d, -0.72 - rand() * depth * 0.5, cz + Math.sin(a) * d, 1.2 + rand() * 1.6, rand, 0.42);
  }
  return g;
}
function peak(g, x, z, r, h, seed) {
  const geo = new THREE.ConeGeometry(r, h, HI ? 24 : 16, HI ? 12 : 8),
    p = geo.attributes.position,
    colors = new Float32Array(p.count * 3),
    c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i),
      py = p.getY(i),
      pz = p.getZ(i),
      t = (py + h / 2) / h,
      a = Math.atan2(pz, px),
      rad = Math.hypot(px, pz);
    const n =
      Math.sin(a * 3 + seed) * 0.5 +
      Math.sin(a * 7 + t * 9 + seed * 2) * 0.3 +
      Math.sin(a * 13 - t * 17 + seed * 3) * 0.2 +
      hashNoise(Math.round(a * 20), Math.round(t * 30), 0, seed) * 0.5;
    const k = rad > 0.001 ? 1 + n * 0.2 * (1 - t * 0.6) : 1;
    p.setXYZ(i, px * k, py + (rad > 0.001 && t > 0.02 ? n * 0.035 * h : 0), pz * k);
    const snow = t > 0.7 + n * 0.1,
      g0 = 0.34 + n * 0.1 + t * 0.1;
    if (snow) c.setRGB(0.95, 0.97, 0.98);
    else if (t < 0.14 + n * 0.05) c.setRGB(0.42, 0.52, 0.36);
    else c.setRGB(g0, g0 * 1.02, g0 * 1.0);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  add(geo, M.peak, x, h / 2 - 0.02, z, g).rotation.y = seed;
}
const BUILD = {
  wald(g, P, cx, cz, rand) {
    W.main && addFlies(cx, cz, rand);
    for (let i = 0, n = 14 + Math.floor(rand() * 5); i < n; i++) {
      const [x, z] = randHex(rand, 0.86);
      pine(cx + x, 0, cz + z, 0.85 + rand() * 0.75, rand);
    }
    for (let i = 0; i < 4; i++) {
      const [x, z] = randHex(rand, 0.85);
      rockAt(cx + x, 0, cz + z, 0.5 + rand() * 0.7, rand);
    }
    for (let i = 0; i < 6; i++) {
      const [x, z] = randHex(rand, 0.88);
      bush(cx + x, 0, cz + z, 0.7 + rand() * 0.5, rand, 0.31);
    }
    for (let i = 0; i < 9; i++) {
      const [x, z] = randHex(rand, 0.88),
        s = 0.7 + rand() * 0.7;
      L.mstem.push({ m: m4(cx + x, 0.012 * s, cz + z, s, s, s) });
      L.mcap.push({ m: m4(cx + x, 0.024 * s, cz + z, s, s, s), c: col(rand() < 0.6 ? '#C8402F' : '#D9A25A') });
    }
    const [lx, lz] = randHex(rand, 0.6),
      log = add(new THREE.CylinderGeometry(0.035, 0.04, 0.26, 10), M.wood, lx, 0.035, lz, g);
    log.rotation.set(Math.PI / 2, 0, rand() * 3);
    const [sx, sz] = randHex(rand, 0.7);
    add(new THREE.CylinderGeometry(0.04, 0.05, 0.05, 10), M.woodLight, sx, 0.025, sz, g);
    tufts(cx, cz, rand, 60, '#4F8F40');
  },
  wiese(g, P, cx, cz, rand) {
    tufts(cx, cz, rand, 95, '#5FA045');
    flowers(cx, cz, rand, 70, ['#FFFFFF', '#FFD84D', '#F59AC0', '#B79BF0', '#F25C5C']);
    for (let i = 0; i < 2; i++) {
      const [x, z] = randHex(rand, 0.72);
      leafTree(cx + x, cz + z, 1 + rand() * 0.6, rand);
    }
    for (let i = 0; i < 3; i++) {
      const [x, z] = randHex(rand, 0.85);
      bush(cx + x, 0, cz + z, 0.8 + rand() * 0.6, rand, 0.28);
    }
    for (let i = 0, n = 2 + Math.floor(rand() * 2); i < n; i++) {
      const [x, z] = randHex(rand, 0.7),
        S = P.clone().multiply(m4(x, 0, z, 1, 1, 1, rand() * TAU)),
        wc = shade('#F5F2EB', rand, 0.06);
      for (const [bx, by, bz, br] of [
        [0, 0.085, 0, 0.055],
        [-0.045, 0.09, 0, 0.048],
        [0.04, 0.088, 0, 0.046],
        [0, 0.11, 0.012, 0.04],
        [0.075, 0.115, 0, 0.026]
      ]) {
        const v = new THREE.Vector3(bx, by, bz).applyMatrix4(S);
        L.blob.push({ m: m4(v.x, v.y, v.z, br, br * 0.92, br), c: wc });
      }
      part('plain', S, 0.098, 0.1, 0, 0.04, 0.04, 0.034, 0, 0, -0.3, col('#2E2A2A'));
      for (const s of [-1, 1]) part('plain', S, 0.088, 0.118, s * 0.022, 0.012, 0.008, 0.02, 0, 0, 0, col('#2E2A2A'));
      for (const lx of [-0.045, 0.04])
        for (const lz of [-0.024, 0.024]) part('plain', S, lx, 0.025, lz, 0.012, 0.05, 0.012, 0, 0, 0, col('#2E2A2A'));
    }
    for (let i = 0; i < 3; i++) {
      const [x, z] = randHex(rand, 0.85);
      rockAt(cx + x, 0, cz + z, 0.4 + rand() * 0.6, rand);
    }
  },
  feld(g, P, cx, cz, rand, opt) {
    const mill = opt === 'mill',
      sc = mill ? null : randHex(rand, 0.45);
    for (let zi = -0.84; zi <= 0.85; zi += 0.105) {
      const half = (Math.abs(zi) <= 0.5 ? A : (A * (1 - Math.abs(zi))) / 0.5) * 0.93;
      if (half < 0.08) continue;
      L.ridge.push({ m: m4(cx, 0.008, cz + zi, half * 2, 1, 1), c: shade('#9C7836', rand, 0.14) });
      for (let x = -half + 0.03; x < half - 0.02; x += WSTEP) {
        if (mill && Math.hypot(x - 0.1, zi + 0.1) < 0.36) continue;
        if (sc && Math.hypot(x - sc[0], zi - sc[1]) < 0.07) continue;
        const h = 0.8 + rand() * 0.5;
        L.wheat.push({
          m: m4(
            cx + x + (rand() - 0.5) * 0.02,
            0.075 * h,
            cz + zi + (rand() - 0.5) * 0.035,
            1,
            h,
            1,
            rand() * 3,
            (rand() - 0.5) * 0.3,
            (rand() - 0.5) * 0.3
          ),
          c: shade('#E3BE55', rand, 0.3)
        });
      }
    }
    flowers(cx, cz, rand, 7, ['#D8362C'], 0.135, 0.8);
    if (mill) {
      const MILL = P.clone().multiply(m4(0.1, 0, -0.1, 1, 1, 1, 0.5)),
        w = new THREE.Group();
      w.matrixAutoUpdate = false;
      w.matrix.copy(m4(0.1, 0, -0.1, 1, 1, 1, 0.5));
      g.add(w);
      add(new THREE.CylinderGeometry(0.24, 0.26, 0.016, 20), M.path, 0, 0.008, 0, w, false);
      add(new THREE.CylinderGeometry(0.15, 0.16, 0.07, 18), M.plinth, 0, 0.035, 0, w);
      add(new THREE.CylinderGeometry(0.085, 0.14, 0.46, 18), M.wall, 0, 0.3, 0, w);
      add(new THREE.TorusGeometry(0.125, 0.008, 6, 24), M.timber, 0, 0.24, 0, w).rotation.x = Math.PI / 2;
      add(new THREE.CylinderGeometry(0.13, 0.13, 0.008, 18), M.woodLight, 0, 0.2, 0, w);
      for (let k = 0; k < 10; k++) part('timber', MILL, Math.cos(k * 0.628) * 0.125, 0.22, Math.sin(k * 0.628) * 0.125, 0.008, 0.04, 0.008);
      add(new THREE.ConeGeometry(0.115, 0.14, 18), M.roofC, 0, 0.6, 0, w);
      part('timber', MILL, 0, 0.1, 0.145, 0.06, 0.12, 0.012);
      part('wood', MILL, 0, 0.095, 0.149, 0.044, 0.105, 0.012);
      for (const [a, y] of [
        [0, 0.38],
        [2.1, 0.33],
        [4.2, 0.42]
      ]) {
        const X = MILL.clone().multiply(m4(0, y, 0, 1, 1, 1, a));
        part('plain', X, 0, 0, 0.108 - (y - 0.3) * 0.12, 0.05, 0.06, 0.008, 0, -0.12, 0, col('#F7F2E8'));
        part('win', X, 0, 0, 0.112 - (y - 0.3) * 0.12, 0.034, 0.044, 0.008, 0, -0.12);
      }
      const blades = new THREE.Group();
      blades.position.set(0, 0.5, 0.125);
      w.add(blades);
      add(new THREE.CylinderGeometry(0.02, 0.02, 0.08, 10), M.timber, 0, 0, -0.01, blades).rotation.x = Math.PI / 2;
      const bl = new THREE.InstancedMesh(G_.box, M.plain, 40);
      let bi = 0;
      const put = (k, x, y, z, sx, sy, sz, c) => {
        bl.setMatrixAt(bi, m4(0, 0, 0, 1, 1, 1, 0, 0, (k * Math.PI) / 2).multiply(m4(x, y, z, sx, sy, sz)));
        bl.setColorAt(bi++, c);
      };
      const cT = col('#5A4030'),
        cL = col('#A98558'),
        cS = col('#FFF8EC');
      for (let k = 0; k < 4; k++) {
        put(k, 0, 0.18, 0.02, 0.014, 0.36, 0.012, cT);
        put(k, 0.06, 0.21, 0.02, 0.008, 0.26, 0.008, cT);
        for (let s = 0; s < 7; s++) put(k, 0.033, 0.09 + s * 0.04, 0.02, 0.062, 0.006, 0.006, cL);
        put(k, 0.033, 0.21, 0.016, 0.056, 0.25, 0.002, cS);
      }
      bl.castShadow = !!W.main;
      bl.receiveShadow = true;
      bl.frustumCulled = false;
      blades.add(bl);
      (W.main ? animated.blades : W.live ? tripLive.blades : []).push(blades);
      for (let i = 0; i < 3; i++) {
        const s = add(new THREE.CylinderGeometry(0.035, 0.04, 0.06, 10), M.hay, -0.14 + i * 0.05, 0.03 + (i === 1 ? 0.05 : 0), 0.14, w);
        if (i === 1) s.position.x = -0.115;
      }
    } else {
      for (let i = 0; i < 3; i++) {
        const [x, z] = randHex(rand, 0.62),
          b = add(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 18), M.hay, x, 0.075, z, g);
        b.rotation.set(0, rand() * 3, Math.PI / 2);
      }
      const S = P.clone().multiply(m4(sc[0], 0, sc[1], 1, 1, 1, rand() * TAU));
      part('wood', S, 0, 0.13, 0, 0.014, 0.26, 0.014);
      part('wood', S, 0, 0.19, 0, 0.2, 0.012, 0.012);
      part('plain', S, 0, 0.17, 0, 0.07, 0.09, 0.03, 0, 0, 0, col('#B5523B'));
      part('plain', S, 0, 0.19, 0, 0.17, 0.03, 0.026, 0, 0, 0, col('#B5523B'));
      const v = new THREE.Vector3(0, 0.245, 0).applyMatrix4(S);
      L.blob.push({ m: m4(v.x, v.y, v.z, 0.028, 0.03, 0.028), c: col('#E6CFA0') });
      part('plain', S, 0, 0.272, 0, 0.085, 0.006, 0.085, 0, 0, 0, col('#8A6A3A'));
      part('plain', S, 0, 0.29, 0, 0.045, 0.03, 0.045, 0, 0, 0, col('#8A6A3A'));
    }
    fence(P, -A * 0.9, -0.42, -A * 0.9, 0.42);
  },
  dorf(g, P, cx, cz, rand, opt) {
    const roofs = ['roofA', 'roofB', 'roofC'],
      clear = [];
    add(new THREE.CylinderGeometry(0.3, 0.31, 0.012, 24), M.path, 0.05, 0.006, 0.2, g, false);
    if (opt === 'church') {
      church(g, P, -0.2, -0.22, 0.35, rand);
      clear.push([-0.2, -0.12, 0.42]);
      house(g, P, 0.5, 0.05, -0.5, 0.26, 0.32, 0.2, roofs[0], rand, true);
      clear.push([0.5, 0.05, 0.3]);
      house(g, P, -0.42, 0.5, 1.0, 0.24, 0.3, 0.18, roofs[1], rand, true);
      clear.push([-0.42, 0.5, 0.28]);
      const well = new THREE.Group();
      well.position.set(0.1, 0, 0.32);
      g.add(well);
      add(new THREE.CylinderGeometry(0.062, 0.068, 0.075, 16), M.plinth, 0, 0.037, 0, well);
      add(new THREE.CylinderGeometry(0.048, 0.048, 0.006, 16), waterMat, 0, 0.066, 0, well, false);
      const WP = P.clone().multiply(m4(0.1, 0, 0.32, 1, 1, 1));
      for (const sx of [-0.055, 0.055]) part('timber', WP, sx, 0.12, 0, 0.012, 0.16, 0.012);
      part('timber', WP, 0, 0.16, 0, 0.12, 0.01, 0.01);
      roofSlabs(WP, 0.15, 0.06, 0.19, 0.045, 'roofC');
      part('wood', WP, 0, 0.11, 0, 0.024, 0.028, 0.024);
      const SP = P.clone().multiply(m4(0.28, 0, 0.46, 1, 1, 1, -0.6));
      for (const sx of [-0.07, 0.07]) for (const sz of [-0.04, 0.04]) part('woodLight', SP, sx, 0.075, sz, 0.01, 0.15, 0.01);
      for (let s = 0; s < 5; s++)
        part('plain', SP, -0.064 + s * 0.032, 0.158, 0, 0.032, 0.008, 0.12, 0, 0.25, 0, col(s % 2 ? '#F7F2E8' : '#C8402F'));
      part('woodLight', SP, 0, 0.06, 0, 0.15, 0.01, 0.085);
      const pc = ['#E8832E', '#C8402F', '#7FB24A', '#F2C94C'];
      for (let i = 0; i < 9; i++)
        part(
          'plain',
          SP,
          -0.055 + (i % 5) * 0.027,
          0.073,
          -0.02 + Math.floor(i / 5) * 0.035,
          0.016,
          0.016,
          0.016,
          rand() * 2,
          0,
          0,
          col(pc[i % 4])
        );
      lamp(P, 0.22, 0.02);
      lamp(P, -0.12, 0.42);
      stonesPath(
        P,
        [
          [0.05, 0.2],
          [0.34, 0.1]
        ],
        rand
      );
      stonesPath(
        P,
        [
          [0.05, 0.2],
          [-0.25, 0.42]
        ],
        rand
      );
      stonesPath(
        P,
        [
          [0.05, 0.2],
          [-0.05, 0.05]
        ],
        rand
      );
      clear.push([0.1, 0.32, 0.14], [0.28, 0.46, 0.14]);
    } else {
      house(g, P, -0.38, -0.3, 0.3, 0.28, 0.34, 0.2, roofs[2], rand, true);
      clear.push([-0.38, -0.3, 0.32]);
      house(g, P, 0.42, -0.25, -0.9, 0.24, 0.3, 0.18, roofs[0], rand, false);
      clear.push([0.42, -0.25, 0.29]);
      house(g, P, 0.05, 0.52, 1.7, 0.25, 0.32, 0.19, roofs[1], rand, true);
      clear.push([0.05, 0.52, 0.3]);
      fence(P, 0.35, 0.34, 0.74, 0.12);
      lamp(P, 0.06, 0.02);
      stonesPath(
        P,
        [
          [0.05, 0.2],
          [-0.2, -0.1]
        ],
        rand
      );
      stonesPath(
        P,
        [
          [0.05, 0.2],
          [0.3, -0.08]
        ],
        rand
      );
      for (let i = 0; i < 2; i++) add(new THREE.CylinderGeometry(0.03, 0.026, 0.06, 12), M.wood, -0.62 + i * 0.07, 0.03, 0.12, g);
      const GP = P.clone().multiply(m4(0.55, 0, 0.3, 1, 1, 1, -0.5));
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
      clear.push([0.55, 0.33, 0.16]);
    }
    for (let i = 0; i < 7; i++) {
      const [x, z] = randHex(rand, 0.84);
      if (clear.some(c => Math.hypot(x - c[0], z - c[1]) < c[2] + 0.1) || Math.hypot(x - 0.05, z - 0.2) < 0.34) continue;
      leafTree(cx + x, cz + z, 0.8 + rand() * 0.5, rand);
    }
    clear.push([0.05, 0.2, 0.31]);
    tufts(cx, cz, rand, 70, '#64A349', clear);
    flowers(cx, cz, rand, 14, ['#FFFFFF', '#FFD84D']);
    W.main && claimLight(cx, cz);
  },
  berg(g, P, cx, cz, rand) {
    peak(g, 0.02, -0.05, 0.6, 1.35, rand() * 9);
    peak(g, -0.4, 0.3, 0.34, 0.68, rand() * 9);
    peak(g, 0.42, 0.3, 0.3, 0.56, rand() * 9);
    for (let i = 0; i < 16; i++) {
      const [x, z] = randHex(rand, 0.92);
      rockAt(cx + x, 0, cz + z, 0.4 + rand() * 1.1, rand);
    }
    for (let i = 0; i < 4; i++) {
      const [x, z] = randHex(rand, 0.9);
      if (Math.hypot(x, z) > 0.6) pine(cx + x, 0, cz + z, 0.6 + rand() * 0.45, rand);
    }
    tufts(cx, cz, rand, 30, '#7A9A5E');
  },
  wasser(g, P, cx, cz, rand, opt) {
    for (let i = 0; i < 6; i++) {
      const [x, z] = randHex(rand, 0.82),
        r = 0.04 + rand() * 0.035;
      L.lily.push({ m: m4(cx + x, -0.097, cz + z, r, 1, r, rand() * 6) });
      if (rand() < 0.5) {
        L.flower.push({ m: m4(cx + x, -0.085, cz + z, 1.4, 1, 1.4), c: col('#FFF4FA') });
        L.flower.push({ m: m4(cx + x, -0.078, cz + z, 0.6, 0.8, 0.6), c: col('#FFD84D') });
      }
    }
    for (let i = 0; i < 16; i++) {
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
    for (let i = 0; i < 8; i++) {
      const a = rand() * TAU;
      rockAt(cx + Math.sin(a) * 0.86 * A, -0.11, cz + Math.cos(a) * 0.86 * A, 0.25 + rand() * 0.4, rand, 0.62);
    }
    if (opt === 'boat') {
      const b = new THREE.Group();
      b.position.set(0.05, -0.1, 0.05);
      b.rotation.y = 0.8;
      g.add(b);
      const s = new THREE.Shape();
      s.moveTo(-0.13, -0.04);
      s.quadraticCurveTo(0.05, -0.055, 0.15, 0);
      s.quadraticCurveTo(0.05, 0.055, -0.13, 0.04);
      s.closePath();
      const hull = new THREE.ExtrudeGeometry(s, {
        depth: 0.04,
        bevelEnabled: true,
        bevelSize: 0.008,
        bevelThickness: 0.008,
        bevelSegments: 2,
        curveSegments: 10
      });
      hull.rotateX(-Math.PI / 2);
      add(hull, M.wood, 0, 0, 0, b);
      const boxG = new THREE.BoxGeometry(1, 1, 1);
      add(boxG, M.woodLight, -0.02, 0.05, 0, b, false).scale.set(0.2, 0.006, 0.07);
      add(boxG, M.woodLight, -0.05, 0.056, 0, b).scale.set(0.02, 0.012, 0.08);
      add(new THREE.CylinderGeometry(0.006, 0.008, 0.3, 8), M.timber, 0.03, 0.2, 0, b);
      add(new THREE.CylinderGeometry(0.004, 0.004, 0.17, 6), M.timber, -0.05, 0.08, 0, b).rotation.z = Math.PI / 2;
      const sl = new THREE.Shape();
      sl.moveTo(0, 0);
      sl.quadraticCurveTo(-0.03, 0.14, 0, 0.26);
      sl.lineTo(-0.16, 0);
      sl.closePath();
      add(new THREE.ShapeGeometry(sl, 8), M.sail, 0.022, 0.085, 0, b);
      const fl = new THREE.Shape();
      fl.moveTo(0, 0);
      fl.lineTo(-0.05, 0.012);
      fl.lineTo(0, 0.026);
      fl.closePath();
      add(new THREE.ShapeGeometry(fl), mat('#C8402F', { side: THREE.DoubleSide }), 0.03, 0.325, 0, b);
      (W.main ? animated.boats : W.live ? tripLive.boats : []).push({ b, ph: rand() * 6 });
      const J = P.clone().multiply(m4(0.6, 0, -0.38, 1, 1, 1, -0.55));
      for (let k = 0; k < 8; k++) part('woodLight', J, -0.13 + k * 0.038, -0.055, 0, 0.032, 0.01, 0.13);
      for (const sx of [-0.13, 0.0, 0.13]) for (const sz of [-0.06, 0.06]) part('timber', J, sx, -0.09, sz, 0.016, 0.12, 0.016);
    }
  }
};
