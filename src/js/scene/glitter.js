/* ---------- Nachts glitzert Mondlicht auf dem Wasser: einzelne Funken, die aufblinken und vergehen ---------- */
const glitter = (() => {
  const CAP = 360,
    g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(CAP * 3), 3));
  g.setAttribute('aPh', new THREE.BufferAttribute(new Float32Array(CAP), 1));
  g.setDrawRange(0, 0);
  const p = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uK: { value: 0 }, uPx: wxU.uPx },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `uniform float uT; uniform float uPx; attribute float aPh; varying float vA;
void main() {
  vA = pow(max(0.0, sin(uT * (0.7 + aPh * 0.9) + aPh * 40.0)), 8.0);
  vec4 mv = viewMatrix * vec4(position, 1.0);
  gl_PointSize = max(2.0, 0.085 * uPx / -mv.z);
  gl_Position = projectionMatrix * mv;
}`,
      fragmentShader: `uniform float uK; varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5);
  gl_FragColor = vec4(vec3(0.9, 0.95, 1.0) * smoothstep(0.5, 0.0, d) * vA * uK * 1.3, 1.0);
}`
    })
  );
  p.frustumCulled = false;
  p.visible = false;
  scene.add(p);
  return { p, CAP, sig: '', fc: 0 };
})();
function stepGlitter() {
  const on = nightK > 0.3 && !isWinter() && !RM && quality.level >= 1 && !demo;
  glitter.p.visible = on;
  if (!on) return;
  glitter.p.material.uniforms.uT.value = T;
  glitter.p.material.uniforms.uK.value = (nightK - 0.3) / 0.7;
  if (glitter.fc++ % 30) return;
  // nur neu verteilen, wenn sich die Wasserflächen geändert haben
  const water = tiles.filter(t => t.type === 'wasser' && !(t.built && anims.includes(t.built))),
    sig = water.length + ':' + tiles.length;
  if (sig === glitter.sig) return;
  glitter.sig = sig;
  const at = glitter.p.geometry.attributes.position,
    ph = glitter.p.geometry.attributes.aPh,
    per = Math.max(2, Math.min(7, Math.floor(glitter.CAP / Math.max(1, water.length))));
  let n = 0;
  for (const t of water) {
    const rand = rng(t.seed + 77),
      [cx, cz] = pos(t.q, t.r);
    for (let i = 0; i < per && n < glitter.CAP; i++) {
      const [x, z] = randHex(rand, 0.8);
      at.setXYZ(n, cx + x, -0.095, cz + z);
      ph.setX(n++, rand());
    }
  }
  at.needsUpdate = ph.needsUpdate = true;
  glitter.p.geometry.setDrawRange(0, n);
}
