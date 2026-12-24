/* ---------- Hilfen ---------- */
const R = 1,
  A = 0.866,
  TAU = Math.PI * 2;
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function m4(x, y, z, sx, sy, sz, ry, rx, rz) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ'));
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz));
}
function add(geo, material, x, y, z, parent, cast) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = cast !== false;
  m.receiveShadow = true;
  (parent || scene).add(m);
  return m;
}
function hashNoise(x, y, z, seed) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 13.1) * 43758.5453;
  return s - Math.floor(s) - 0.5;
}
function jitter(geo, amt, seed, keepAboveY) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    if (keepAboveY !== undefined && y > keepAboveY) continue;
    p.setXYZ(i, x + hashNoise(x, y, z, seed) * amt, y + hashNoise(y, z, x, seed + 1) * amt, z + hashNoise(z, x, y, seed + 2) * amt);
  }
  geo.computeVertexNormals();
  return geo;
}
const inHex = (x, z, m) => Math.abs(x) <= A * m && Math.abs(z) <= m - 0.577 * Math.abs(x);
function randHex(rand, m) {
  for (let i = 0; i < 40; i++) {
    const x = (rand() * 2 - 1) * m,
      z = (rand() * 2 - 1) * m;
    if (inHex(x, z, m)) return [x, z];
  }
  return [0, 0];
}
const col = hex => new THREE.Color(hex);
function shade(hex, rand, spread) {
  return col(hex).multiplyScalar(1 + (rand() - 0.5) * (spread || 0.25));
}
const WHITEC = col('#ffffff');
