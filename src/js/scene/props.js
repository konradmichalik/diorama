/* ---------- Bausteine der Landschaft: Bäume, Büsche, Felsen, Zäune, Wege ---------- */
function pine(x, y, z, s, rand) {
  L.ao.push({ m: m4(x, y + 0.006, z, 0.2 * s, 1, 0.2 * s) });
  const hue = 0.33 + (rand() - 0.5) * 0.07,
    base = 0.1 + rand() * 0.04,
    rot = rand() * TAU,
    tx = (rand() - 0.5) * 0.08,
    tz = (rand() - 0.5) * 0.08;
  L.trunk.push({ m: m4(x, y + 0.13 * s, z, s, s * 1.3, s, rot, tx, tz), c: shade('#6B4A35', rand, 0.25) });
  let by = y + 0.15 * s;
  for (let k = 0; k < 6; k++) {
    const r = 0.235 * s * Math.pow(0.8, k),
      h = r * 1.08,
      cy = by + h / 2;
    L.cone.push({
      m: m4(x + tz * cy * 0.6, cy, z - tx * cy * 0.6, r, h, r, rot + k * 0.7, tx, tz),
      c: new THREE.Color().setHSL(hue, 0.5, base + k * 0.016)
    });
    by += h * 0.46;
  }
}
function leafTree(x, z, s, rand) {
  L.ao.push({ m: m4(x, 0.006, z, 0.17 * s, 1, 0.17 * s) });
  L.trunk.push({
    m: m4(x, 0.11 * s, z, s * 1.1, s * 1.15, s * 1.1, rand() * TAU, (rand() - 0.5) * 0.15, (rand() - 0.5) * 0.15),
    c: shade('#6F4E37', rand, 0.2)
  });
  const hue = 0.27 + rand() * 0.08,
    n = 5 + Math.floor(rand() * 3);
  for (let i = 0; i < n; i++) {
    const a = rand() * TAU,
      d = (i ? 0.07 + rand() * 0.06 : 0) * s,
      r = (0.085 + rand() * 0.05) * s;
    L.blob.push({
      m: m4(
        x + Math.cos(a) * d,
        (0.27 + rand() * 0.1 + (i ? 0 : 0.05)) * s,
        z + Math.sin(a) * d,
        r,
        r * (0.85 + rand() * 0.2),
        r,
        rand() * TAU
      ),
      c: new THREE.Color().setHSL(hue, 0.5, 0.2 + rand() * 0.1)
    });
  }
}
function bush(x, y, z, s, rand, hue) {
  for (let i = 0; i < 3; i++) {
    const r = (0.04 + rand() * 0.03) * s;
    L.blob.push({
      m: m4(x + (rand() - 0.5) * 0.07 * s, y + r * 0.7, z + (rand() - 0.5) * 0.07 * s, r, r * 0.85, r, rand() * TAU),
      c: new THREE.Color().setHSL(hue || 0.3, 0.5, 0.18 + rand() * 0.08)
    });
  }
}
function rockAt(x, y, z, s, rand, tone) {
  const g = (tone || 0.56) + (rand() - 0.5) * 0.14;
  L.rock.push({
    m: m4(
      x,
      y + 0.035 * s,
      z,
      s * (0.8 + rand() * 0.6),
      s * (0.55 + rand() * 0.5),
      s * (0.8 + rand() * 0.6),
      rand() * 3,
      rand() * 3,
      rand() * 3
    ),
    c: new THREE.Color(g, g * 1.02, g * 0.98)
  });
}
function tufts(cx, cz, rand, n, hex, clear) {
  n = Math.round(n * DENS);
  for (let i = 0; i < n; i++) {
    const [x, z] = randHex(rand, 0.93);
    if (clear && clear.some(c => Math.hypot(x - c[0], z - c[1]) < c[2])) continue;
    const s = 0.6 + rand() * 0.9;
    for (let k = 0; k < 3; k++)
      L.tuft.push({
        m: m4(
          cx + x + (rand() - 0.5) * 0.02,
          0.03 * s,
          cz + z + (rand() - 0.5) * 0.02,
          s,
          s * (0.7 + rand() * 0.6),
          s,
          rand() * TAU,
          (rand() - 0.5) * 0.5,
          (rand() - 0.5) * 0.5
        ),
        c: shade(hex, rand, 0.35)
      });
  }
}
function flowers(cx, cz, rand, n, colors, y, m) {
  for (let i = 0; i < n; i++) {
    const [x, z] = randHex(rand, m || 0.9);
    L.flower.push({ m: m4(cx + x, y === undefined ? 0.04 : y, cz + z, 1, 1, 1), c: col(colors[Math.floor(rand() * colors.length)]) });
  }
}
function fence(P, x1, z1, x2, z2) {
  const len = Math.hypot(x2 - x1, z2 - z1),
    n = Math.max(2, Math.round(len / 0.14)),
    ang = Math.atan2(x2 - x1, z2 - z1);
  for (let i = 0; i <= n; i++) part('woodLight', P, x1 + ((x2 - x1) * i) / n, 0.055, z1 + ((z2 - z1) * i) / n, 0.02, 0.11, 0.02, ang);
  for (const y of [0.04, 0.085]) part('woodLight', P, (x1 + x2) / 2, y, (z1 + z2) / 2, 0.01, 0.014, len, ang);
}
function stonesPath(P, pts, rand) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i],
      [bx, bz] = pts[i + 1],
      n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.06);
    for (let k = 0; k <= n; k++)
      for (const o of [-0.025, 0.025]) {
        const t = k / n,
          x = ax + (bx - ax) * t + o + (rand() - 0.5) * 0.02,
          z = az + (bz - az) * t + (rand() - 0.5) * 0.03,
          s = 0.6 + rand() * 0.6,
          v = new THREE.Vector3(x, 0.004, z).applyMatrix4(P);
        L.stone.push({ m: m4(v.x, v.y, v.z, s, 1, s * (0.8 + rand() * 0.4), rand() * 3), c: shade('#CDBE9F', rand, 0.25) });
      }
  }
}
