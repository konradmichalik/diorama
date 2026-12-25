/* ---------- Tiefenunschärfe (Stufe Ultra): das Bild wird in eine Textur gezeichnet und nach Abstand zur Schärfeebene weichgezeichnet ---------- */
const dof = {
  on: false,
  rt: null,
  size: '',
  mat: null,
  quad: null,
  scene: new THREE.Scene(),
  cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
};
function dofSet(on) {
  dof.on = on && renderer.capabilities.isWebGL2;
  // die durchscheinenden Randfelder schreiben dann ihre Tiefe mit, sonst würden sie mit dem Wolkenmeer dahinter unscharf
  for (const m of [MARK.n, MARK.b, MARK.s, MARK.o, markLine]) {
    m.depthWrite = dof.on;
    m.needsUpdate = true;
  }
  if (!dof.on && dof.rt) {
    dof.rt.dispose();
    dof.rt = null;
    dof.size = '';
  }
}
function dofTarget() {
  const s = renderer.getDrawingBufferSize(new THREE.Vector2()),
    id = s.x + 'x' + s.y;
  if (dof.rt && dof.size === id) return;
  if (dof.rt) dof.rt.dispose();
  dof.size = id;
  // bei sehr dichter Auflösung glättet die Pixelzahl schon selbst: dann genügt die halbe Kantenglättung
  dof.rt = new THREE.WebGLRenderTarget(s.x, s.y, {
    samples: renderer.getPixelRatio() > 2 ? 2 : 4,
    depthTexture: new THREE.DepthTexture(s.x, s.y)
  });
  // Die Textur soll genau die Werte tragen, die sonst auf dem Bildschirm landen (sRGB, gemischt wie dort):
  // so sieht Durchscheinendes in Ultra aus wie in allen anderen Stufen. three schreibt nur für so gekennzeichnete Ziele sRGB.
  dof.rt.isXRRenderTarget = true;
  dof.rt.texture.encoding = THREE.sRGBEncoding;
  dof.rt.texture.internalFormat = 'RGBA8';
  if (!dof.mat) {
    dof.mat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      uniforms: {
        tColor: { value: null },
        tDepth: { value: null },
        uNear: { value: 0.1 },
        uFar: { value: 100 },
        uFocus: { value: 10 },
        uRange: { value: 3 },
        uMax: { value: 6 },
        uPx: { value: new THREE.Vector2() }
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        #include <packing>
        uniform sampler2D tColor; uniform sampler2D tDepth;
        uniform float uNear, uFar, uFocus, uRange, uMax; uniform vec2 uPx; varying vec2 vUv;
        float coc(vec2 uv){
          float z = -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, uNear, uFar);
          return clamp((abs(z - uFocus) - uRange * 0.55) / uRange, 0.0, 1.0);
        }
        void main(){
          float c0 = coc(vUv);
          vec4 sum = texture2D(tColor, vUv); float w = 1.0;
          // Proben auf einer Spirale: 14, wo das Bild unscharf ist, 5 in scharfen Flächen (dort zählt nur, ob Unscharfes hereinragt).
          // Scharfe Nachbarn bluten nicht in unscharfe Flächen und umgekehrt nur so weit, wie sie selbst unscharf sind.
          int taps = c0 > 0.03 ? 14 : 5;
          for (int i = 1; i <= 14; i++) {
            if (i > taps) break;
            float f = float(i), r = sqrt(f / float(taps)), a = f * 2.39996;
            vec2 uv = vUv + vec2(cos(a), sin(a)) * r * uPx * uMax * max(c0, 0.1);
            float ci = coc(uv), wi = mix(ci, 1.0, c0) * step(0.001, max(c0, ci));
            sum += texture2D(tColor, uv) * wi; w += wi;
          }
          gl_FragColor = sum / w;
        }`
    });
    dof.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), dof.mat);
    dof.quad.frustumCulled = false;
    dof.scene.add(dof.quad);
  }
  dof.mat.uniforms.tColor.value = dof.rt.texture;
  dof.mat.uniforms.tDepth.value = dof.rt.depthTexture;
  dof.mat.uniforms.uPx.value.set(1 / s.x, 1 / s.y);
}
/* zeichnet ein Bild: mit Tiefenunschärfe, wenn die Stufe sie hat, sonst direkt */
function drawScene() {
  if (!dof.on || photo) {
    renderer.render(scene, camera);
    return;
  }
  dofTarget();
  const u = dof.mat.uniforms,
    dist = camera.position.distanceTo(controls.target);
  u.uNear.value = camera.near;
  u.uFar.value = camera.far;
  u.uFocus.value = dist;
  u.uRange.value = Math.max(1.6, dist * 0.42); // nah dran wirkt die Insel wie ein Modell: schmale Schärfe
  u.uMax.value = (renderer.getPixelRatio() * viewH) / 190;
  renderer.setRenderTarget(dof.rt);
  renderer.render(scene, camera);
  dof.calls = renderer.info.render.calls;
  dof.tris = renderer.info.render.triangles;
  renderer.setRenderTarget(null);
  renderer.render(dof.scene, dof.cam);
}
