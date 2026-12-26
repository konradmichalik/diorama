/* ---------- Atmosphäre: Himmel mit Sonne und Mond, Spiegelungen, Wolkenmeer, Schwebeteilchen, Laternenschein ---------- */
const skyU = {
  top: { value: new THREE.Color() },
  bottom: { value: new THREE.Color() },
  sunDir: { value: new THREE.Vector3(0, 1, 0) },
  sunCol: { value: new THREE.Color() },
  cloudCol: { value: new THREE.Color('#ffffff') },
  camP: { value: camera.position },
  uT: { value: 0 },
  uClouds: { value: 1 }
};
/* Der Himmel malt Dunst am Horizont und ein weiches Wolkenmeer tief unter der Insel in einem einzigen Durchgang */
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(150, 24, 16),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: skyU,
    vertexShader:
      'varying vec3 vDir;\nvoid main() {\n  vDir = position;\n  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n}',
    fragmentShader:
      'uniform vec3 top;\nuniform vec3 bottom;\nuniform vec3 sunDir;\nuniform vec3 sunCol;\nuniform vec3 cloudCol;\nuniform vec3 camP;\nuniform float uT;\nuniform float uClouds;\nvarying vec3 vDir;\nfloat hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\nvec2 hash2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }\nfloat noise(vec2 p) {\n  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);\n  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);\n}\n// Haufenwolken aus runden Ballen: jede Zelle tr\u00e4gt einen Ballen, die Vereinigung ergibt den gebauschten Umriss\nfloat puffs(vec2 p) {\n  vec2 i = floor(p), f = fract(p); float m = 0.0;\n  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {\n    vec2 g = vec2(float(x), float(y)), o = hash2(i + g);\n    m = max(m, 1.0 - length(g + o - f) / (0.5 + 0.4 * o.x));\n  }\n  return m;\n}\nvec4 layer(vec3 d, float depth, float scale, vec2 drift, float fine) {\n  float t = (camP.y + depth) / -d.y;\n  vec2 p = (camP.xz + d.xz * t) * scale + drift;\n  float open = smoothstep(0.38, 0.66, noise(p * 0.3 + 3.1));\n  float v = puffs(p) * 0.72 - open * 0.75;\n  if (fine > 0.5) v += puffs(p * 2.3 + 7.3) * 0.34; else v += 0.12;\n  float cover = smoothstep(0.3, 0.42, v);\n  vec3 col = mix(cloudCol * vec3(0.74, 0.83, 0.96), cloudCol, smoothstep(0.36, 0.78, v));\n  return vec4(col, cover);\n}\nvoid main() {\n  vec3 d = normalize(vDir);\n  vec3 sd = normalize(sunDir);\n  float s = max(dot(d, sd), 0.0);\n  vec3 haze = mix(bottom, vec3(1.0), 0.18) + sunCol * 0.05;\n  float low = (1.0 - smoothstep(0.05, 0.5, sd.y)) * smoothstep(-0.25, 0.05, sd.y); // tiefe Sonne: Abend und Morgen\n  vec3 deep = mix(bottom * vec3(0.44, 0.67, 1.0), bottom * vec3(0.95, 0.62, 0.66), low * 0.55);\n  vec3 c = d.y >= 0.0 ? mix(haze, top, smoothstep(0.0, 0.8, d.y)) : mix(haze, deep, smoothstep(0.0, -0.3, d.y));\n  c += sunCol * (pow(s, 700.0) * 2.2 + pow(s, 14.0) * 0.2 + pow(s, 3.0) * 0.06);\n  if (uClouds > 0.5 && d.y < -0.02) {\n    float far = smoothstep(-0.02, -0.3, d.y);\n    if (uClouds > 1.5) {\n      vec4 a = layer(d, 70.0, 0.05, vec2(uT * 0.0035, uT * 0.002), 0.0);\n      c = mix(c, mix(a.rgb, deep, 0.5), a.a * far * 0.6);\n    }\n    vec4 b = layer(d, 30.0, 0.075, vec2(uT * 0.008, uT * 0.0045) + 11.0, 1.0);\n    c = mix(c, mix(b.rgb, b.rgb * vec3(1.12, 0.86, 0.74) + sunCol * 0.1, low) + sunCol * 0.06, b.a * far * 0.94);\n    c = mix(c, haze, (1.0 - far) * 0.45);\n  }\n  gl_FragColor = vec4(c, 1.0);\n  #include <tonemapping_fragment>\n  #include <encodings_fragment>\n}\n'
  })
);
sky.renderOrder = -10;
sky.frustumCulled = false;
scene.add(sky);
const fillLight = new THREE.DirectionalLight('#A9C8FF', 0.16);
scene.add(fillLight);
function makeEnv(r) {
  const pm = new THREE.PMREMGenerator(r),
    es = new THREE.Scene(),
    g = new THREE.SphereGeometry(10, 24, 16),
    p = g.attributes.position,
    colors = new Float32Array(p.count * 3),
    c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / 10;
    if (t > 0) c.setRGB(0.55 + 0.35 * (1 - t), 0.72 + 0.22 * (1 - t), 0.95);
    else c.setRGB(0.3 + 0.2 * (1 + t), 0.38 + 0.2 * (1 + t), 0.3 + 0.15 * (1 + t));
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  es.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true })));
  const tex = pm.fromScene(es, 0.04).texture;
  pm.dispose();
  g.dispose();
  return tex;
}
let envMain = null;
const sea = { visible: true };
const motes = (() => {
  const rand = rng(53),
    n = 170,
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const an = rand() * TAU,
      d = Math.sqrt(rand()) * 4.5;
    a[i * 3] = Math.cos(an) * d;
    a[i * 3 + 1] = 0.15 + rand() * 2.6;
    a[i * 3 + 2] = Math.sin(an) * d;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3));
  const p = new THREE.Points(
    g,
    new THREE.PointsMaterial({ color: '#FFF6DC', size: 0.03, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false })
  );
  p.frustumCulled = false;
  scene.add(p);
  return p;
})();
const GLOWCAP = 160;
const glow = (() => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(GLOWCAP * 3), 3));
  g.setDrawRange(0, 0);
  const p = new THREE.Points(
    g,
    new THREE.PointsMaterial({
      map: radialCanvas(64, [
        [0, 'rgba(255,255,255,1)'],
        [0.25, 'rgba(255,255,255,0.45)'],
        [1, 'rgba(255,255,255,0)']
      ]),
      color: '#FFC870',
      size: 0.7,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  p.frustumCulled = false;
  scene.add(p);
  return { p, n: 0, cap: Infinity };
})();
function addGlow(v) {
  if (glow.n >= GLOWCAP) return;
  const at = glow.p.geometry.attributes.position;
  at.setXYZ(glow.n++, v.x, v.y, v.z);
  at.needsUpdate = true;
  glow.p.geometry.setDrawRange(0, glow.n);
}
function setGlow(n) {
  glow.n = n;
  glow.p.geometry.setDrawRange(0, n);
}
const sunV = new THREE.Vector3();
function updateAtmosphere() {
  sunV.copy(sun.position).sub(sun.target.position).normalize();
  skyU.sunDir.value.copy(sunV);
  skyU.bottom.value.copy(scene.background);
  skyU.top.value.copy(scene.background).multiplyScalar(0.6);
  skyU.sunCol.value.copy(sun.color).multiplyScalar(Math.min(1.3, sun.intensity + 0.2));
  sky.position.copy(camera.position);
  fillLight.position.copy(sun.target.position).addScaledVector(sunV, -20);
  fillLight.position.y = 9;
  fillLight.target.position.copy(sun.target.position);
  fillLight.target.updateMatrixWorld();
  const day = 1 - nightK;
  waterMat.envMapIntensity = 0.2 + 0.8 * day;
  winMat.envMapIntensity = 0.5 * day;
  glow.p.material.opacity = nightK * 0.9;
  // in der Dämmerung gehen die Lichter nacheinander an; im Zeitraffer nur die der schon gebauten Kacheln
  glow.p.geometry.setDrawRange(0, Math.min(glow.cap, Math.ceil(glow.n * Math.max(0, Math.min(1, (nightK - 0.15) / 0.6)))));
  // Grundton und Dichte kommen von der Insel, Jahreszeiten legen Schnee, Laub oder Blüten darüber
  const season = Math.max(lookNow.snow, lookNow.leaves, lookNow.petals),
    [ar, ag, ab] = moodNow.air;
  motes.material.opacity = Math.max(moodNow.airOp * day, 0.95 * lookNow.snow, 0.9 * lookNow.leaves, 0.9 * lookNow.petals);
  motes.material.size = moodNow.airSize + 0.045 * lookNow.snow + 0.04 * lookNow.leaves + 0.03 * lookNow.petals;
  motes.material.color.setRGB(
    ar + (1 - 0.1 * lookNow.leaves - ar) * season,
    ag + (0.965 - 0.42 * lookNow.leaves - 0.2 * lookNow.petals - ag) * season,
    ab + (0.86 - 0.68 * lookNow.leaves - 0.06 * lookNow.petals - ab) * season
  ); // im Herbst treibt Laub, im Winter Schnee
  motes.position.set(
    isle.c.x + Math.sin(T * 0.17) * moodNow.wind * 3,
    Math.sin(T * 0.3) * 0.12,
    isle.c.z + Math.cos(T * 0.13) * moodNow.wind * 2
  ); // je windiger die Insel, desto weiter treibt es
  motes.rotation.y = T * 0.02;
  const k = isle.ext / 4;
  motes.scale.set(k, 1, k);
  // das Wolkenmeer füllt das halbe Bild: es nimmt den Ton der Insel doppelt so deutlich an wie der Himmel
  skyU.cloudCol.value.setRGB(
    (0.2 + 0.78 * day) * (moodNow.sky[0] * wxSky[0]) ** 2,
    (0.24 + 0.74 * day) * (moodNow.sky[1] * wxSky[1]) ** 2,
    (0.36 + 0.62 * day) * (moodNow.sky[2] * wxSky[2]) ** 2
  ); // auch das Wolkenmeer nimmt den Ton der Insel an
  if (gale > 0.01) skyU.cloudCol.value.multiplyScalar(1 - 0.52 * gale); // im Sturm liegt es schwer und dunkel unter der Insel
  skyU.uT.value = T;
  skyU.uClouds.value = !sea.visible ? 0 : quality.level >= 2 ? 2 : 1;
}
