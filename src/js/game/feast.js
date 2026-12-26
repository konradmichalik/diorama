/* ---------- Feste: wird ein Dorf groß oder ist das Etappenziel geschafft, hängt für eine halbe Minute eine Wimpelkette über dem Platz ---------- */
const feasts = [];
const FEAST_COL = ['#D9573F', '#EBC24F', '#4FA6D8', '#9BD25C', '#F6EBD2'];
function feast(q, r, wait) {
  if (RM || demo || feasts.length >= 2) return;
  const [cx, cz] = pos(q, r),
    g = new THREE.Group(),
    N = 6,
    R = 0.62,
    H = 0.4,
    posA = [],
    cols = [],
    pole = new THREE.CylinderGeometry(0.008, 0.01, H, 5);
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * TAU + 0.26,
      a1 = ((i + 1) / N) * TAU + 0.26,
      x0 = Math.cos(a0) * R,
      z0 = Math.sin(a0) * R,
      x1 = Math.cos(a1) * R,
      z1 = Math.sin(a1) * R,
      pm = new THREE.Mesh(pole, M.timber);
    pm.position.set(x0, H / 2, z0);
    pm.castShadow = true;
    g.add(pm);
    for (let k = 1; k <= 5; k++) {
      const f = k / 6,
        x = x0 + (x1 - x0) * f,
        z = z0 + (z1 - z0) * f,
        y = H - 0.01 - Math.sin(f * Math.PI) * 0.07, // die Leine hängt durch
        ax = ((x1 - x0) / 6) * 0.42,
        az = ((z1 - z0) / 6) * 0.42,
        c = col(FEAST_COL[(i * 5 + k) % FEAST_COL.length]);
      posA.push(x - ax, y, z - az, x + ax, y, z + az, x, y - 0.06, z);
      for (let v = 0; v < 3; v++) cols.push(c.r, c.g, c.b);
    }
  }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.Float32BufferAttribute(posA, 3));
  fg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  fg.computeVertexNormals();
  g.add(new THREE.Mesh(fg, M.pennant));
  g.position.set(cx, 0, cz);
  g.scale.set(1, 0.001, 1);
  scene.add(g);
  feasts.push({ g, t0: performance.now() / 1000 + (wait || 0), rung: false });
}
function clearFeasts() {
  for (const f of feasts.splice(0)) {
    scene.remove(f.g);
    f.g.traverse(o => o.geometry && o.geometry.dispose());
  }
}
function stepFeasts(now) {
  if (!feasts.length) return;
  for (const f of feasts) {
    const t = now - f.t0,
      k = t < 0 ? 0 : t < 0.9 ? 1 - Math.pow(1 - t / 0.9, 3) : t > 29 ? Math.max(0, 1 - (t - 29) / 0.8) : 1;
    if (k !== f.k) renderer.shadowMap.needsUpdate = true; // Schatten nur, solange die Kette wächst oder schrumpft
    f.k = k;
    f.g.scale.set(1, Math.max(0.001, k), 1);
    f.g.visible = t >= 0;
    if (t >= 0 && !f.rung) {
      f.rung = true;
      sfxFeast();
    }
    f.done = t > 29.8;
    if (f.done) {
      scene.remove(f.g);
      f.g.traverse(o => o.geometry && o.geometry.dispose());
    }
  }
  for (let i = feasts.length - 1; i >= 0; i--) if (feasts[i].done) feasts.splice(i, 1);
}
on('newGame', clearFeasts);
on('finished', () => {
  // ist das Ziel der Etappe geschafft, feiert das Lager am Ballon
  setTimeout(() => {
    if (over && mode === 'camp' && camp && campDone(camp.type, camp.i) && !$('done').classList.contains('missed')) feast(0, 0, 0);
  }, 900);
});
