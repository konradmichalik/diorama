/* ---------- Wasser ---------- */
function waterNormals() {
  const n = 256,
    cv = document.createElement('canvas');
  cv.width = cv.height = n;
  const c = cv.getContext('2d'),
    img = c.createImageData(n, n),
    T = TAU / n;
  const H = (x, y) =>
    Math.sin(x * T * 3 + y * T * 2) * 0.5 +
    Math.sin(x * T * 5 - y * T * 4 + 1.3) * 0.3 +
    Math.sin(x * T * 9 + y * T * 7 + 2.1) * 0.15 +
    Math.sin(-x * T * 13 + y * T * 11) * 0.08;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * 1.6,
        dy = (H(x, y + 1) - H(x, y - 1)) * 1.6,
        l = Math.hypot(dx, dy, 1),
        i = (y * n + x) * 4;
      img.data[i] = ((-dx / l) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((-dy / l) * 0.5 + 0.5) * 255;
      img.data[i + 2] = ((1 / l) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  c.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1.6, 1.6);
  t.anisotropy = maxAniso;
  return t;
}
const waterTex = waterNormals();
const waterMat = new THREE.MeshStandardMaterial({
  color: '#3FA0CE',
  roughness: 0.08,
  metalness: 0.05,
  normalMap: waterTex,
  normalScale: new THREE.Vector2(0.5, 0.5)
});
