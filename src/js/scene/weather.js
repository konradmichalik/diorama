/* ---------- Wetter: kurze Episoden ohne Einfluss auf Regeln oder Punkte. Regen mit Regenbogen danach, Schneefall, Sonnenstrahlen. In den Einstellungen abschaltbar. ---------- */
/* Jede Art hat eine eigene Stärke von 0 bis 1, die weich ein- und ausblendet; das Licht folgt ihr (wxSky, wxSun) */
const wx = { kind: null, hold: 0, wait: 70 + Math.random() * 60, bowHold: 0, rain: 0, snow: 0, rays: 0, bow: 0, forced: false };
const wxSky = [1, 1, 1];
let wxSun = 1;
const WX_N = 1200; // Regentropfen und Schneeflocken in voller Stärke; kleinere Stufen zeichnen weniger
const wxU = {
  uT: { value: 0 },
  uC: { value: new THREE.Vector3() },
  uHalf: { value: 6 },
  uK: { value: 0 },
  uPx: { value: 600 },
  uSun: { value: new THREE.Vector3(0, 1, 0) }
};
const wxSeeds = (() => {
  const rand = rng(4711),
    a = new Float32Array(WX_N * 4);
  for (let i = 0; i < a.length; i++) a[i] = rand();
  return a;
})();
/* Regen: feine, leicht schräge Fäden. Jeder Tropfen ist eine kurze Linie, die im Shader fällt und oben wieder beginnt. */
const wxRain = (() => {
  const g = new THREE.BufferGeometry(),
    seed = new Float32Array(WX_N * 2 * 4),
    end = new Float32Array(WX_N * 2);
  for (let i = 0; i < WX_N; i++)
    for (let e = 0; e < 2; e++) {
      seed.set(wxSeeds.subarray(i * 4, i * 4 + 4), (i * 2 + e) * 4);
      end[i * 2 + e] = e;
    }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(WX_N * 2 * 3), 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  g.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
  const m = new THREE.LineSegments(
    g,
    new THREE.ShaderMaterial({
      uniforms: { uT: wxU.uT, uC: wxU.uC, uHalf: wxU.uHalf, uK: wxU.uK },
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float uT; uniform vec3 uC; uniform float uHalf;
attribute vec4 aSeed; attribute float aEnd; varying float vA;
void main() {
  const float H = 7.5;
  vec3 dir = normalize(vec3(0.16, -1.0, 0.07));
  float sp = 8.5 + aSeed.w * 4.0;
  float s = mod(aSeed.z * H + uT * sp, H) - aEnd * (0.16 + aSeed.w * 0.14);
  vec3 p = vec3(uC.x + (aSeed.x * 2.0 - 1.0) * uHalf, 6.0, uC.z + (aSeed.y * 2.0 - 1.0) * uHalf) + dir * s;
  // nach außen hin, ganz oben und kurz über dem Boden blendet der Tropfen aus
  float edge = 1.0 - smoothstep(0.75, 1.0, max(abs(aSeed.x * 2.0 - 1.0), abs(aSeed.y * 2.0 - 1.0)));
  vA = edge * smoothstep(0.0, 1.2, s) * (1.0 - smoothstep(H - 1.6, H, s)) * (0.45 + 0.55 * aSeed.w) * (1.0 - aEnd * 0.75);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`,
      fragmentShader: `uniform float uK; varying float vA;
void main() { gl_FragColor = vec4(0.9, 0.95, 1.0, vA * uK * 0.62); }`
    })
  );
  m.frustumCulled = false;
  m.visible = false;
  m.renderOrder = 6;
  scene.add(m);
  return m;
})();
/* Schnee: weiche, runde Flocken, die langsam fallen und seitlich pendeln */
const wxSnow = (() => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(WX_N * 3), 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(wxSeeds, 4));
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: { uT: wxU.uT, uC: wxU.uC, uHalf: wxU.uHalf, uK: wxU.uK, uPx: wxU.uPx },
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float uT; uniform vec3 uC; uniform float uHalf; uniform float uPx;
attribute vec4 aSeed; varying float vA;
void main() {
  const float H = 7.0;
  float sp = 0.55 + aSeed.w * 0.5;
  float s = mod(aSeed.z * H + uT * sp, H);
  float ph = aSeed.z * 40.0;
  vec3 p = vec3(uC.x + (aSeed.x * 2.0 - 1.0) * uHalf + sin(uT * 0.7 + ph) * 0.22 + s * 0.08,
                5.6 - s,
                uC.z + (aSeed.y * 2.0 - 1.0) * uHalf + cos(uT * 0.5 + ph * 1.3) * 0.18);
  float edge = 1.0 - smoothstep(0.75, 1.0, max(abs(aSeed.x * 2.0 - 1.0), abs(aSeed.y * 2.0 - 1.0)));
  vA = edge * smoothstep(0.0, 0.8, s) * (1.0 - smoothstep(H - 0.9, H, s)) * (0.55 + 0.45 * aSeed.w);
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_PointSize = max(1.5, (0.026 + aSeed.w * 0.034) * uPx / -mv.z);
  gl_Position = projectionMatrix * mv;
}`,
      fragmentShader: `uniform float uK; varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.12, d);
  if (a < 0.01) discard;
  gl_FragColor = vec4(1.0, 1.0, 1.0, a * vA * uK * 0.9);
}`
    })
  );
  m.frustumCulled = false;
  m.visible = false;
  m.renderOrder = 6;
  scene.add(m);
  return m;
})();
/* Sonnenstrahlen: wenige breite, sehr zarte Lichtbahnen entlang der Sonnenrichtung. Jede Bahn dreht sich um ihre Achse zur Kamera, hat weiche Ränder und atmet langsam. */
const wxRays = (() => {
  const N = 5,
    rand = rng(99),
    base = [],
    uv = [],
    par = [],
    idx = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU + rand() * 0.6,
      d = 0.25 + rand() * 0.75,
      w = 0.5 + rand() * 0.6,
      ph = rand() * TAU;
    for (const [sx, sy] of [
      [-1, 0],
      [1, 0],
      [-1, 1],
      [1, 1]
    ]) {
      base.push(Math.cos(a) * d, 0, Math.sin(a) * d);
      uv.push(sx, sy);
      par.push(w, ph);
    }
    idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(base, 3));
  g.setAttribute('aUv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aPar', new THREE.Float32BufferAttribute(par, 2));
  g.setIndex(idx);
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { uT: wxU.uT, uC: wxU.uC, uHalf: wxU.uHalf, uK: wxU.uK, uSun: wxU.uSun },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `uniform float uT; uniform vec3 uC; uniform float uHalf; uniform vec3 uSun;
attribute vec2 aUv; attribute vec2 aPar; varying vec2 vUv; varying float vPh;
void main() {
  vec3 foot = vec3(uC.x + position.x * uHalf * 0.8, -0.4, uC.z + position.z * uHalf * 0.8);
  vec3 p = foot + uSun * (aUv.y * 11.0);
  vec3 side = normalize(cross(uSun, cameraPosition - p));
  p += side * aUv.x * aPar.x * (0.8 + aUv.y * 1.6); // nach oben hin breiter, wie ein Lichtkegel aus einer Wolkenlücke
  vUv = aUv; vPh = aPar.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`,
      fragmentShader: `uniform float uT; uniform float uK; varying vec2 vUv; varying float vPh;
void main() {
  float x = 1.0 - abs(vUv.x);
  float across = x * x * (3.0 - 2.0 * x); // weiche Flanken ohne Kante
  // am Boden am hellsten, nach oben verliert sich die Bahn im Himmel
  float along = smoothstep(0.0, 0.1, vUv.y) * pow(1.0 - vUv.y, 1.2);
  float breathe = 0.65 + 0.35 * sin(uT * 0.35 + vPh);
  gl_FragColor = vec4(vec3(1.0, 0.92, 0.72) * across * along * breathe * uK * 0.12, 1.0);
}`
    })
  );
  m.frustumCulled = false;
  m.visible = false;
  m.renderOrder = 5;
  scene.add(m);
  return m;
})();
/* Regenbogen: ein weicher Bogen gegenüber der Sonne, der nach einem Schauer eine Weile stehen bleibt */
const wxBow = (() => {
  const R = 11,
    m = new THREE.Mesh(
      new THREE.RingGeometry(R - 0.8, R, 128, 1, 0, Math.PI),
      new THREE.ShaderMaterial({
        uniforms: { uK: { value: 0 } },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        vertexShader: `varying float vR; varying float vAng;
void main() {
  vR = (length(position.xy) - ${(R - 0.8).toFixed(1)}) / 0.8;
  vAng = atan(position.y, position.x) / 3.14159265;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
        fragmentShader: `uniform float uK; varying float vR; varying float vAng;
void main() {
  float h = mix(0.8, 0.0, vR); // innen Violett, außen Rot
  vec3 c = clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
  c = mix(vec3(1.0), c, 0.72);
  float a = smoothstep(0.0, 0.3, vR) * smoothstep(1.0, 0.7, vR) * smoothstep(0.02, 0.3, vAng) * smoothstep(0.98, 0.7, vAng);
  gl_FragColor = vec4(c, a * uK * 0.42);
}`
      })
    );
  m.frustumCulled = false;
  m.visible = false;
  m.renderOrder = -5;
  scene.add(m);
  return m;
})();
/* Welches Wetter passt gerade: Schnee im Winter und am Berg, in der Wüste nur Sonne, nachts keine Strahlen */
function pickWeather() {
  const night = nightK > 0.5,
    isleNow = moodKey(),
    season = shownSeason ? shownSeason.key : '';
  if (isleNow === 'wueste') return night ? null : 'rays';
  if (isWinter()) return 'snow';
  if (isleNow === 'berg' && season !== 'summer' && Math.random() < 0.5) return 'snow';
  if (night) return 'rain';
  return Math.random() < 0.5 ? 'rain' : 'rays';
}
function startWeather(kind, forced) {
  wx.kind = kind;
  wx.forced = !!forced;
  wx.hold = 40 + Math.random() * 30;
}
function stepWeather(dt) {
  const allowed = settings.weather && !RM && !demo && tiles.length > 0 && quality.level >= 1;
  if (!allowed && !wx.forced) {
    wx.kind = null;
    wx.bowHold = 0;
  } else if (wx.kind) {
    wx.hold -= dt;
    if (wx.hold <= 0) {
      if (wx.kind === 'rain' && nightK < 0.3) wx.bowHold = 38;
      wx.kind = null;
      wx.forced = false;
      wx.wait = 100 + Math.random() * 140;
    }
  } else if ((!over || calm === 'watch') && !photo && calm !== 'lapse') {
    wx.wait -= dt;
    if (wx.wait <= 0) {
      const kind = pickWeather();
      if (kind) startWeather(kind);
      else wx.wait = 60;
    }
  }
  if (!wx.kind && wx.bowHold <= 0 && wx.rain + wx.snow + wx.rays + wx.bow < 0.004) {
    // nichts am Himmel: die meiste Zeit endet der Schritt hier
    if (wxRain.visible || wxSnow.visible || wxRays.visible || wxBow.visible)
      wxRain.visible = wxSnow.visible = wxRays.visible = wxBow.visible = false;
    wx.rain = wx.snow = wx.rays = wx.bow = 0;
    wxSky[0] = wxSky[1] = wxSky[2] = wxSun = 1;
    return;
  }
  wx.bowHold = Math.max(0, wx.bowHold - dt);
  const k = Math.min(1, dt * 0.3);
  wx.rain += ((wx.kind === 'rain' ? 1 : 0) - wx.rain) * k;
  wx.snow += ((wx.kind === 'snow' ? 1 : 0) - wx.snow) * k;
  wx.rays += ((wx.kind === 'rays' ? 1 : 0) - wx.rays) * k;
  wx.bow += ((wx.bowHold > 0 && nightK < 0.4 ? 1 : 0) - wx.bow) * k * 0.6;
  // Licht: Regen dämpft und kühlt, Schnee hellt leicht auf, Sonnenstrahlen wärmen
  wxSky[0] = 1 - 0.36 * wx.rain - 0.1 * wx.snow + 0.04 * wx.rays;
  wxSky[1] = 1 - 0.33 * wx.rain - 0.08 * wx.snow + 0.01 * wx.rays;
  wxSky[2] = 1 - 0.28 * wx.rain - 0.05 * wx.snow - 0.05 * wx.rays;
  wxSun = 1 - 0.42 * wx.rain - 0.2 * wx.snow + 0.08 * wx.rays;
  const n = quality.level >= 3 ? WX_N : quality.level === 2 ? 760 : 380;
  wxU.uT.value = T;
  wxU.uC.value.copy(isle.c);
  wxU.uHalf.value = isle.ext + 3.5;
  wxU.uPx.value = (canvas.height || 600) / (2 * Math.tan((camera.fov * Math.PI) / 360));
  wxRain.visible = wx.rain > 0.01;
  wxSnow.visible = wx.snow > 0.01;
  wxRays.visible = wx.rays > 0.01 && nightK < 0.6 && quality.level >= 2; // große, durchscheinende Flächen: auf der Stufe Niedrig bleibt nur das wärmere Licht
  wxBow.visible = wx.bow > 0.01;
  if (wxRain.visible) {
    wxU.uK.value = wx.rain;
    wxRain.geometry.setDrawRange(0, n * 2);
  }
  if (wxSnow.visible) {
    wxU.uK.value = wx.snow;
    wxSnow.geometry.setDrawRange(0, n);
  }
  if (wxRays.visible) {
    // Regen, Schnee und Strahlen teilen sich uK nie: es läuft immer nur eine Episode, beim Überblenden gewinnt die neue
    if (!wxRain.visible && !wxSnow.visible) wxU.uK.value = wx.rays * (1 - nightK) * Math.min(1, Math.max(0, sunV.y * 2.5));
    else wxRays.visible = false;
    wxU.uSun.value.copy(sunV);
  }
  if (wxBow.visible) {
    // ein Regenbogen steht immer dem Betrachter gegenüber: er bleibt hinter der Insel und spannt sich über sie, die Füße verlieren sich im Wolkenmeer
    const cp = camera.position,
      dx = controls.target.x - cp.x,
      dy = controls.target.y - cp.y,
      dz = controls.target.z - cp.z,
      dl = Math.hypot(dx, dy, dz) || 1,
      far = dl + 9,
      size = (far * Math.tan((camera.fov * Math.PI) / 360)) / 8; // füllt in jeder Entfernung denselben Teil des Bildes
    wxBow.position.set(cp.x + (dx / dl) * far, cp.y + (dy / dl) * far - 1.2 * size, cp.z + (dz / dl) * far);
    wxBow.scale.setScalar(size * 0.8);
    wxBow.lookAt(cp.x, wxBow.position.y, cp.z);
    wxBow.material.uniforms.uK.value = wx.bow;
  }
}
