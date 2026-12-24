/* ---------- Gebäude ---------- */
const SHUTTER = ['#3F7A5A', '#3C6C92', '#9A4A3C', '#C89A3A'];
function gableGeo(w, h, d) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(0, h);
  s.lineTo(w / 2, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d / 2);
  return g;
}
function windowAt(P, x, y, z, ry, shutter, rand, wide) {
  const W = P.clone().multiply(m4(x, y, z, 1, 1, 1, ry)),
    w = wide || 0.05;
  part('plain', W, 0, 0, 0.002, w + 0.02, 0.078, 0.008, 0, 0, 0, col('#F7F2E8'));
  part('win', W, 0, 0, 0.005, w, 0.058, 0.008);
  part('plain', W, 0, 0, 0.0095, 0.005, 0.058, 0.003, 0, 0, 0, col('#F7F2E8'));
  part('plain', W, 0, 0.004, 0.0095, w, 0.005, 0.003, 0, 0, 0, col('#F7F2E8'));
  for (const s of [-1, 1]) part('plain', W, s * (w / 2 + 0.022), 0, 0.004, 0.02, 0.074, 0.006, 0, 0, 0, shutter);
  part('wood', W, 0, -0.043, 0.012, w + 0.03, 0.008, 0.024);
  part('wood', W, 0, -0.058, 0.02, w + 0.01, 0.02, 0.022);
  part('plain', W, 0, -0.044, 0.02, w, 0.014, 0.018, 0, 0, 0, col('#4E9A4E'));
  const fc = ['#F25C7A', '#FFD84D', '#FFFFFF', '#F59AC0'];
  for (let i = 0; i < 3; i++)
    part('plain', W, (i - 1) * w * 0.32, -0.034, 0.022, 0.011, 0.011, 0.011, rand() * 2, 0, 0, col(fc[Math.floor(rand() * 4)]));
}
function roofSlabs(P, w, d, top, rh, key) {
  const len = Math.hypot(w / 2, rh) + 0.06,
    ang = Math.atan2(rh, w / 2);
  for (const s of [-1, 1]) {
    const dx = (s * (w / 2)) / (len - 0.06),
      dy = -rh / (len - 0.06);
    part(
      key,
      P,
      (s * w) / 4 + dx * 0.03 + s * Math.sin(ang) * 0.009,
      top + rh / 2 + dy * 0.03 + Math.cos(ang) * 0.009,
      0,
      len,
      0.018,
      d + 0.08,
      0,
      0,
      -s * ang
    );
  }
  part('timber', P, 0, top + rh + 0.012, 0, 0.026, 0.02, d + 0.09);
}
function house(g, P0, x, z, rot, w, d, h, roofKey, rand, chimney) {
  const P = P0.clone().multiply(m4(x, 0, z, 1, 1, 1, rot)),
    y0 = 0.03,
    top = y0 + h,
    rh = w * 0.62,
    wallKey = rand() < 0.5 ? 'wall' : 'wall2',
    sh = col(SHUTTER[Math.floor(rand() * 4)]);
  part('plinth', P, 0, 0.015, 0, w + 0.03, 0.03, d + 0.03);
  L.ao.push({ m: P.clone().multiply(m4(0, 0.006, 0, w * 1.05, 1, d * 1.05)) });
  part(wallKey, P, 0, y0 + h / 2, 0, w, h, d);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) part('timber', P, (sx * w) / 2, y0 + h / 2, (sz * d) / 2, 0.02, h, 0.02);
  for (const sz of [-1, 1]) {
    part('timber', P, 0, top - 0.009, sz * (d / 2 + 0.002), w, 0.018, 0.014);
    part('timber', P, 0, y0 + h * 0.36, sz * (d / 2 + 0.002), w, 0.012, 0.01);
  }
  for (const sx of [-1, 1]) {
    part('timber', P, sx * (w / 2 + 0.002), top - 0.009, 0, 0.014, 0.018, d);
    part('timber', P, sx * (w / 2 + 0.002), y0 + h * 0.36, 0, 0.01, 0.012, d);
  }
  for (const s of [-1, 1]) {
    part('timber', P, s * w * 0.4, y0 + h * 0.18, d / 2 + 0.003, 0.01, h * 0.42, 0.008, 0, 0, s * 0.42);
    part('timber', P, s * w * 0.4, y0 + h * 0.18, -d / 2 - 0.003, 0.01, h * 0.42, 0.008, 0, 0, s * 0.42);
  }
  const gm = add(gableGeo(w, rh, d), M[wallKey], 0, 0, 0, CUR.wg);
  gm.matrixAutoUpdate = false;
  gm.matrix.copy(P.clone().multiply(m4(0, top, 0, 1, 1, 1)));
  roofSlabs(P, w, d, top, rh, roofKey);
  for (const sz of [-1, 1]) {
    part('timber', P, 0, top + rh * 0.5, sz * (d / 2 + 0.003), 0.012, rh * 0.95, 0.008);
    part('plain', P, 0, top + rh * 0.3, sz * (d / 2 + 0.004), 0.05, 0.05, 0.008, 0, 0, 0, col('#F7F2E8'));
    part('win', P, 0, top + rh * 0.3, sz * (d / 2 + 0.007), 0.034, 0.034, 0.008);
  }
  const wy = y0 + h * 0.66;
  windowAt(P, -w * 0.24, wy, d / 2, 0, sh, rand);
  windowAt(P, 0, wy, -d / 2, Math.PI, sh, rand, 0.07);
  windowAt(P, w / 2, wy, d * 0.12, Math.PI / 2, sh, rand);
  windowAt(P, -w / 2, wy, -d * 0.12, -Math.PI / 2, sh, rand);
  const dx = w * 0.22;
  part('timber', P, dx, y0 + 0.062, d / 2 + 0.003, 0.068, 0.13, 0.01);
  part('wood', P, dx, y0 + 0.057, d / 2 + 0.006, 0.05, 0.114, 0.01);
  part('plain', P, dx + 0.016, y0 + 0.055, d / 2 + 0.012, 0.006, 0.006, 0.006, 0, 0, 0, col('#D9B24A'));
  part('plinth', P, dx, 0.012, d / 2 + 0.03, 0.09, 0.024, 0.05);
  part('timber', P, dx, y0 + 0.14, d / 2 + 0.022, 0.1, 0.008, 0.05, 0, 0.35);
  if (chimney) {
    const cx = -w * 0.24,
      cz = -d * 0.18,
      cy = top + rh * 0.52;
    part('brick', P, cx, cy + 0.07, cz, 0.058, 0.2, 0.058);
    part('plinth', P, cx, cy + 0.175, cz, 0.072, 0.014, 0.072);
    part('brick', P, cx, cy + 0.195, cz, 0.034, 0.03, 0.034);
    CUR.emitters.push(new THREE.Vector3(cx, cy + 0.23, cz).applyMatrix4(P));
  }
  const b = new THREE.Vector3(-w / 2 - 0.05, 0, d * 0.3).applyMatrix4(P);
  bush(b.x, 0, b.z, 1, rand, 0.3);
}
function church(g, P0, x, z, rot, rand) {
  const P = P0.clone().multiply(m4(x, 0, z, 1, 1, 1, rot)),
    w = 0.25,
    d = 0.44,
    h = 0.27,
    y0 = 0.03,
    top = y0 + h,
    rh = 0.17,
    tz = 0.29;
  part('plinth', P, 0, 0.015, 0.04, w + 0.04, 0.03, d + 0.16);
  L.ao.push({ m: P.clone().multiply(m4(0, 0.006, 0.06, w * 1.2, 1, d * 0.95)) });
  part('wall', P, 0, y0 + h / 2, 0, w, h, d);
  for (const sx of [-1, 1])
    for (const sz of [-0.34, 0, 0.34]) part('plinth', P, sx * (w / 2 + 0.012), y0 + h * 0.36, sz * d, 0.03, h * 0.72, 0.035);
  const gm = add(gableGeo(w, rh, d), M.wall, 0, 0, 0, CUR.wg);
  gm.matrixAutoUpdate = false;
  gm.matrix.copy(P.clone().multiply(m4(0, top, 0, 1, 1, 1)));
  roofSlabs(P, w, d, top, rh, 'slate');
  for (const sx of [-1, 1])
    for (const sz of [-0.3, -0.08, 0.14]) {
      const W = P.clone().multiply(m4(sx * (w / 2), y0 + h * 0.56, sz * d, 1, 1, 1, (sx * Math.PI) / 2));
      part('plinth', W, 0, 0, 0.002, 0.058, 0.15, 0.008);
      part('win', W, 0, 0, 0.005, 0.04, 0.13, 0.008);
      part('plinth', W, 0, 0.01, 0.009, 0.04, 0.005, 0.003);
      part('plinth', W, 0, 0, 0.009, 0.005, 0.13, 0.003);
    }
  const th = 0.62;
  part('wall', P, 0, y0 + th / 2, tz, 0.18, th, 0.18);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) part('plinth', P, sx * 0.09, y0 + th / 2, tz + sz * 0.09, 0.022, th, 0.022);
  part('plinth', P, 0, y0 + th + 0.008, tz, 0.21, 0.018, 0.21);
  part('plinth', P, 0, y0 + th * 0.62, tz, 0.195, 0.014, 0.195);
  for (let k = 0; k < 4; k++) {
    const W = P.clone().multiply(m4(0, y0 + th * 0.82, tz, 1, 1, 1, (k * Math.PI) / 2));
    part('plain', W, 0, 0, 0.091, 0.05, 0.09, 0.006, 0, 0, 0, col('#2B2622'));
    for (let s = 0; s < 4; s++) part('timber', W, 0, -0.03 + s * 0.02, 0.094, 0.05, 0.006, 0.01, 0, 0.5);
  }
  const face = add(new THREE.CylinderGeometry(0.04, 0.04, 0.008, 20), mat('#F7F2E8', { flatShading: false }), 0, 0, 0, CUR.wg, false);
  face.matrixAutoUpdate = false;
  face.matrix.copy(P.clone().multiply(m4(0, y0 + th * 0.5, tz + 0.094, 1, 1, 1, 0, Math.PI / 2)));
  part('plain', P, 0, y0 + th * 0.5 + 0.012, tz + 0.1, 0.005, 0.026, 0.003, 0, 0, 0, col('#2B2622'));
  part('plain', P, 0.009, y0 + th * 0.5, tz + 0.1, 0.02, 0.005, 0.003, 0, 0, 0, col('#2B2622'));
  const spire = add(new THREE.ConeGeometry(0.135, 0.34, 4), M.slate, 0, 0, 0, CUR.wg);
  spire.matrixAutoUpdate = false;
  spire.matrix.copy(P.clone().multiply(m4(0, y0 + th + 0.187, tz, 1, 1, 1, Math.PI / 4)));
  part('plain', P, 0, y0 + th + 0.41, tz, 0.008, 0.1, 0.008, 0, 0, 0, col('#D9B24A'));
  part('plain', P, 0, y0 + th + 0.425, tz, 0.04, 0.008, 0.008, 0, 0, 0, col('#D9B24A'));
  part('timber', P, 0, y0 + 0.08, tz + 0.092, 0.085, 0.16, 0.01);
  part('wood', P, 0, y0 + 0.075, tz + 0.096, 0.065, 0.145, 0.01);
  part('plinth', P, 0, 0.012, tz + 0.13, 0.12, 0.024, 0.06);
}
function lamp(P, x, z) {
  if (W.main) addGlow(new THREE.Vector3(x, 0.228, z).applyMatrix4(P));
  part('plain', P, x, 0.1, z, 0.012, 0.2, 0.012, 0, 0, 0, col('#2E3238'));
  part('plain', P, x, 0.205, z, 0.04, 0.008, 0.04, 0, 0, 0, col('#2E3238'));
  part('win', P, x, 0.228, z, 0.028, 0.036, 0.028);
  part('plain', P, x, 0.252, z, 0.042, 0.01, 0.042, 0, 0, 0, col('#2E3238'));
}
