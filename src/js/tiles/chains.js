/* ---------- Ketten-Entdeckungen: Kacheln, die neben einer anderen Entdeckung entstehen ---------- */
rare('wald', 'lager', (g, P, cx, cz, rand) => {
  // Holzfällerlager: lichter Wald, Zelte, Stümpfe und Stämme
  for (let i = 0, n = 0; i < 40 && n < 7; i++) {
    const [x, z] = randHex(rand, 0.88);
    if (Math.hypot(x, z) < 0.42) continue;
    pine(cx + x, 0, cz + z, 0.8 + rand() * 0.6, rand);
    n++;
  }
  for (const [x, z, rot, hex] of [
    [-0.12, -0.08, 0.4, '#E9DFC8'],
    [0.16, 0.1, -0.7, '#D9B77A']
  ]) {
    const S = P.clone().multiply(m4(x, 0, z, 1, 1, 1, rot));
    part('plain', S, -0.04, 0.05, 0, 0.012, 0.13, 0.16, 0, 0, 0.62, col(hex));
    part('plain', S, 0.04, 0.05, 0, 0.012, 0.13, 0.16, 0, 0, -0.62, col(hex));
    part('wood', S, 0, 0.055, 0.082, 0.008, 0.11, 0.008);
  }
  logPile(g, 0.02, 0.32, 1.2, 5);
  logPile(g, -0.3, 0.16, 0.2, 3);
  for (let i = 0; i < 6; i++) {
    const a = 0.5 + i * 1.05,
      d = 0.3 + rand() * 0.14;
    add(new THREE.CylinderGeometry(0.034, 0.042, 0.035 + rand() * 0.02, 9), M.woodLight, Math.cos(a) * d, 0.02, Math.sin(a) * d, g);
  }
  tufts(cx, cz, rand, 40, '#4F8F40', [[0, 0, 0.3]]);
  scatter(cx, cz, rand, 2, 3, 0.3);
});
rare('feld', 'mehl', (g, P, cx, cz, rand) => {
  // Mühlenacker: ein Feld, an dessen Rand Säcke und ein Karren warten
  field(g, P, cx, cz, rand, 'wheat');
  const S = P.clone().multiply(m4(0.02, 0, 0.02, 1, 1, 1, rand() * TAU));
  for (let i = 0; i < 5; i++) {
    const v = at(S, -0.1 + i * 0.05, 0.035, (i % 2) * 0.03);
    L.blob.push({ m: m4(v.x, v.y, v.z, 0.026, 0.036, 0.022, rand() * TAU), c: shade('#E3D3A6', rand, 0.1) });
  }
  part('woodLight', S, 0.16, 0.05, 0.02, 0.16, 0.03, 0.1);
  part('wood', S, 0.16, 0.085, 0.02, 0.15, 0.04, 0.09);
  for (const lz of [-0.036, 0.076]) part('timber', S, 0.16, 0.03, lz, 0.06, 0.06, 0.012);
  part('wood', S, 0.28, 0.05, 0.02, 0.1, 0.01, 0.012);
});
rare('wiese', 'bienen', (g, P, cx, cz, rand) => {
  // Bienenwiese: Kästen im hohen Gras, viele Blüten
  beehives(P, -0.2, -0.1, 0.5);
  beehives(P, 0.18, 0.16, -0.9);
  tufts(cx, cz, rand, 120, '#7DB95A');
  flowers(cx, cz, rand, 30, ['#F6EBD2', '#F2A7B5', '#FFD15C', '#B9A6E8']);
  for (let i = 0; i < 2; i++) {
    const [x, z] = randHex(rand, 0.8);
    bush(cx + x, 0, cz + z, 1 + rand() * 0.5, rand, 0.27);
  }
  if (W.main)
    for (let i = 0; i < 4; i++) {
      const [x, z] = randHex(rand, 0.5);
      moving({ kind: 'flutter' }, () => L.flower.push({ m: m4(cx + x, 0.1, cz + z, 0.6, 0.6, 0.6), c: col('#F2C94C') }));
    }
});
rare('dorf', 'hafen', (g, P, cx, cz, rand) => {
  // Hafen: Lagerhaus, Kai aus Bohlen, Kisten und Fässer
  add(new THREE.CylinderGeometry(0.46, 0.47, 0.012, 24), M.path, 0, 0.006, 0, g, false);
  house(g, P, -0.2, -0.16, 0.3, 0.36, 0.3, 0.2, 'roofB', rand, true);
  house(g, P, 0.24, -0.22, -0.5, 0.2, 0.26, 0.16, 'roofC', rand, false);
  for (let i = 0; i < 6; i++) part('woodLight', P, -0.25 + i * 0.1, 0.02, 0.34, 0.09, 0.016, 0.2, 0.05 * (i % 2));
  crates(P, -0.16, 0.2, 0.3, rand, ['#C8402F', '#E9C46A']);
  crates(P, 0.2, 0.14, -0.4, rand, ['#5B8DD9', '#F3EEE2']);
  for (const [x, z] of [
    [0.02, 0.24],
    [0.09, 0.3],
    [0.34, 0.3]
  ]) {
    add(new THREE.CylinderGeometry(0.034, 0.03, 0.07, 10), M.wood, x, 0.035, z, g);
  }
  part('timber', P, 0.36, 0.13, 0.06, 0.012, 0.26, 0.012);
  part('timber', P, 0.3, 0.25, 0.06, 0.14, 0.012, 0.012);
  villageEnd(cx, cz, rand, [[0, 0, 0.5]], true);
});
