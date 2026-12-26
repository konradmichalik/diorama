/* ---------- Licht und Tagesverlauf ---------- */
const sun = new THREE.DirectionalLight('#ffffff', 1.2);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -6.2, right: 6.2, top: 6.2, bottom: -6.2, near: 1, far: 50 });
sun.shadow.bias = -0.0003;
sun.shadow.normalBias = 0.012;
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight('#CFE6EE', '#8A7A5C', 0.6);
scene.add(hemi);
const KEYS = [
  { t: 0.0, name: 'Morgen', sun: '#FFDDB0', i: 1.05, el: 22, az: -70, sky: '#CDE4EC', hemi: 0.42, exp: 0.98 },
  { t: 0.35, name: 'Mittag', sun: '#FFFFFF', i: 1.35, el: 60, az: -15, sky: '#BCDDF1', hemi: 0.5, exp: 1.0 },
  { t: 0.68, name: 'Abend', sun: '#FFB26E', i: 1.15, el: 14, az: 62, sky: '#F1C09C', hemi: 0.34, exp: 1.0 },
  { t: 0.8, name: 'Dämmerung', sun: '#FF8456', i: 0.45, el: 4, az: 76, sky: '#7A6592', hemi: 0.26, exp: 1.02 },
  { t: 1.0, name: 'Nacht', sun: '#9FB6FF', i: 0.3, el: 48, az: 130, sky: '#141A38', hemi: 0.18, exp: 1.18 }
];
/* Tageszeit aus dem Fortschritt der Insel (0 bis 1): Morgen, zur Mitte hin Mittag, im letzten Viertel Abend, mit den letzten Kacheln Dämmerung.
   Die Nacht kommt erst mit dem Ende der Insel, so wie es die Kachelanzeige mit dem Mond zeigt. */
const dayOf = p =>
  p < 0.35 ? 0.06 + (0.29 * p) / 0.35 : p < 0.75 ? 0.35 + (0.33 * (p - 0.35)) / 0.4 : 0.68 + (0.1 * (Math.min(1, p) - 0.75)) / 0.25;
const cA = new THREE.Color(),
  cB = new THREE.Color();
const smooth = (a, b, v) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
function applyDay(u) {
  let a, b, k;
  if (u >= 1) {
    a = KEYS[4];
    b = KEYS[0];
    k = Math.min(1, (u - 1) / 0.12);
  } else {
    let i = 0;
    while (i < KEYS.length - 2 && u > KEYS[i + 1].t) i++;
    a = KEYS[i];
    b = KEYS[i + 1];
    k = (u - a.t) / (b.t - a.t);
  }
  const mix = (x, y) => x + (y - x) * k;
  sun.color.copy(cA.set(a.sun)).lerp(cB.set(b.sun), k);
  // auf Schnee wirkt das Orange des Abends schnell sandig: im Winter bleibt das Licht heller und nur zart gefärbt
  if (lookNow.snow > 0.01) sun.color.lerp(cB.setRGB(1, 0.95, 0.93), 0.6 * lookNow.snow);
  sun.color.r *= moodNow.sun[0];
  sun.color.g *= moodNow.sun[1];
  sun.color.b *= moodNow.sun[2];
  sun.intensity = mix(a.i, b.i) * wxSun * (1 - 0.3 * gale);
  const el = (mix(a.el, b.el) * Math.PI) / 180,
    az = (mix(a.az, b.az) * Math.PI) / 180;
  sun.position.set(Math.cos(el) * Math.sin(az) * 24, Math.sin(el) * 24, Math.cos(el) * Math.cos(az) * 24);
  scene.background.copy(cA.set(a.sky)).lerp(cB.set(b.sky), k);
  scene.background.r *= moodNow.sky[0];
  scene.background.g *= moodNow.sky[1];
  scene.background.b *= moodNow.sky[2];
  if (gale > 0.01) {
    // Sturm: der Himmel verliert sein Blau und wird bleigrau
    const bg = scene.background,
      grey = bg.r * 0.3 + bg.g * 0.45 + bg.b * 0.25,
      gk = 0.75 * gale;
    bg.r += (grey - bg.r) * gk;
    bg.g += (grey - bg.g) * gk;
    bg.b += (grey * 1.06 - bg.b) * gk;
    bg.multiplyScalar(1 - 0.34 * gale);
  }
  scene.background.r *= wxSky[0];
  scene.background.g *= wxSky[1];
  scene.background.b *= wxSky[2];
  scene.fog.color.copy(scene.background);
  hemi.color.copy(scene.background);
  hemi.intensity = mix(a.hemi, b.hemi) * moodNow.hemi;
  renderer.toneMappingExposure = mix(a.exp, b.exp) * (1 - 0.14 * wx.rain) * (1 - 0.1 * gale);
  const n = u >= 1 ? 1 - smooth(0.3, 1, k) : smooth(0.7, 0.9, u);
  nightK = n;
  winMat.emissiveIntensity = n * 2.4;
  for (const l of LIGHTS) l.intensity = l.userData.free ? 0 : n * 1.5;
  stars.material.opacity = n * 0.9;
  flies.p.material.opacity = n;
  M.cloud.color.setScalar((1 - n * 0.55) * (1 - 0.2 * wx.rain) * (1 - 0.5 * gale));
}
