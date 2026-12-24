/* ---------- Instanzlisten: viele Kleinteile, wenige Zeichenaufrufe ---------- */
let W = null,
  L = null,
  BOX = null,
  CUR = null;
class Pool {
  constructor(geo, material, cap, cast) {
    this.cap = cap;
    this.im = new THREE.InstancedMesh(geo, material, cap);
    this.im.setColorAt(0, WHITEC);
    this.im.count = 0;
    this.im.castShadow = cast !== false;
    this.im.receiveShadow = true;
    this.im.frustumCulled = false;
    this.lo = Infinity;
    this.hi = 0;
    this.cDirty = false;
  }
  push(it) {
    const i = this.im.count;
    if (i >= this.cap) return;
    this.im.setMatrixAt(i, it.m);
    this.im.setColorAt(i, it.c || WHITEC);
    this.im.count = i + 1;
    this.touch(i, i + 1);
    this.cDirty = true;
  }
  touch(a, b) {
    if (a < this.lo) this.lo = a;
    if (b > this.hi) this.hi = b;
  }
}
function part(key, P, x, y, z, sx, sy, sz, ry, rx, rz, color) {
  BOX[key].push({ m: P.clone().multiply(m4(x, y, z, sx, sy, sz, ry, rx, rz)), c: color || WHITEC });
}
