/* ---------- Ankerplatz: die einmalige Startkachel mit dem Ballon ---------- */
/* Sondervarianten (Kirche, Mühle, Boot) bleiben, wie sie sind; sonst entscheidet der Seed */
/* Der Ankerplatz: mit dem Ballon kommt man an, hier beginnt jede Insel */
M.balloon = mat('#ffffff', { vertexColors: true, flatShading: false, roughness: 0.75 });
animated.homes = [];
function buildHome(g, P, cx, cz, rand) {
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
    c3 = col('#E9C46A');
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i),
      stripe = Math.floor((Math.atan2(p.getZ(i), p.getX(i)) + Math.PI) / (TAU / 8) + 0.001) % 2,
      c = y > 0.185 ? c3 : stripe ? a : c2;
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
  W.main && animated.homes.push({ b, rope, ph: rand() * 6 });
  for (const [tx, tz] of [
    [0.52, -0.38],
    [-0.55, -0.25]
  ])
    leafTree(cx + tx, cz + tz, 0.9 + rand() * 0.4, rand);
  tufts(cx, cz, rand, 70, '#64A349', [
    [0, 0.12, 0.3],
    [-0.38, 0.2, 0.2],
    [0.06, -0.22, 0.14]
  ]);
  flowers(cx, cz, rand, 16, ['#FFFFFF', '#FFD84D', '#F59AC0']);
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
