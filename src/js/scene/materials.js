/* ---------- Oberflächen: kleine gezeichnete Texturen geben jeder Fläche Struktur ---------- */
function canvasTex(n, draw, rx, ry) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = n;
  draw(cv.getContext('2d'), n, rng(n * 7 + rx * 13 + ry));
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = maxAniso;
  t.encoding = THREE.sRGBEncoding;
  return t;
}
const TX = {
  speckle: canvasTex(
    256,
    (c, n, r) => {
      c.fillStyle = '#fff';
      c.fillRect(0, 0, n, n);
      c.lineCap = 'round';
      for (let i = 0; i < 3200; i++) {
        const x = r() * n,
          y = r() * n,
          a = r() * TAU,
          l = 2 + r() * 6;
        c.strokeStyle = r() < 0.7 ? `rgba(0,0,0,${0.04 + r() * 0.14})` : `rgba(255,255,255,${0.3 + r() * 0.3})`;
        c.lineWidth = 0.8 + r() * 1.6;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
        c.stroke();
      }
    },
    3,
    3
  ),
  strata: canvasTex(
    256,
    (c, n, r) => {
      c.fillStyle = '#fff';
      c.fillRect(0, 0, n, n);
      for (let y = 0; y < n;) {
        const h = 5 + r() * 16;
        c.fillStyle = `rgba(0,0,0,${r() * 0.26})`;
        c.fillRect(0, y, n, h);
        y += h;
      }
      for (let i = 0; i < 90; i++) {
        c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.3)' : 'rgba(0,0,0,.2)';
        c.beginPath();
        c.ellipse(r() * n, r() * n, 2 + r() * 5, 1.5 + r() * 3, 0, 0, TAU);
        c.fill();
      }
    },
    3,
    1
  ),
  roof: canvasTex(
    128,
    (c, n, r) => {
      c.fillStyle = '#fff';
      c.fillRect(0, 0, n, n);
      for (let row = 0; row < 8; row++)
        for (let k = -1; k < 8; k++) {
          const x = k * 16 + (row % 2) * 8,
            y = row * 16;
          c.fillStyle = `rgba(0,0,0,${r() * 0.16})`;
          c.fillRect(x, y, 16, 16);
          c.fillStyle = 'rgba(0,0,0,.36)';
          c.fillRect(x, y + 13, 16, 3);
          c.fillRect(x, y, 1.5, 16);
          c.fillStyle = 'rgba(255,255,255,.25)';
          c.fillRect(x + 2, y + 1, 12, 2);
        }
    },
    1,
    5
  ),
  wood: canvasTex(
    128,
    (c, n, r) => {
      c.fillStyle = '#fff';
      c.fillRect(0, 0, n, n);
      for (let i = 0; i < 46; i++) {
        c.strokeStyle = `rgba(0,0,0,${0.06 + r() * 0.2})`;
        c.lineWidth = 0.6 + r() * 1.6;
        const y = r() * n;
        c.beginPath();
        c.moveTo(0, y);
        c.bezierCurveTo(n * 0.3, y + r() * 6 - 3, n * 0.6, y + r() * 6 - 3, n, y);
        c.stroke();
      }
    },
    1,
    1
  ),
  brick: canvasTex(
    128,
    (c, n, r) => {
      c.fillStyle = '#fff';
      c.fillRect(0, 0, n, n);
      for (let row = 0; row < 8; row++)
        for (let k = -1; k < 5; k++) {
          const x = k * 32 + (row % 2) * 16,
            y = row * 16;
          c.fillStyle = `rgba(0,0,0,${0.02 + r() * 0.2})`;
          c.fillRect(x + 1.5, y + 1.5, 29, 13);
          c.strokeStyle = 'rgba(0,0,0,.4)';
          c.lineWidth = 1.5;
          c.strokeRect(x, y, 32, 16);
        }
    },
    2,
    2
  )
};
function rep(t, rx, ry) {
  const c = t.clone();
  c.repeat.set(rx, ry);
  c.needsUpdate = true;
  return c;
}
const mat = (color, o) =>
  new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.9, metalness: 0, flatShading: true }, o || {}));
const tmat = (color, tex, bump, o) =>
  mat(color, Object.assign({ map: tex, bumpMap: tex, bumpScale: bump === undefined ? 0.012 : bump, flatShading: false }, o || {}));

const M = {
  grass: tmat('#6BA849', TX.speckle),
  meadow: tmat('#7AB854', TX.speckle),
  village: tmat('#82B85B', TX.speckle),
  field: tmat('#B9903F', TX.speckle),
  stone: tmat('#9AA29A', TX.speckle),
  soil: tmat('#8D6643', TX.strata, 0.02),
  cap: tmat('#ffffff', TX.speckle),
  under: tmat('#ffffff', rep(TX.speckle, 2, 2), 0.03, { flatShading: true }),
  rockUnder: tmat('#77706B', rep(TX.speckle, 2, 2), 0.03, { flatShading: true }),
  rockFacet: tmat('#ffffff', rep(TX.speckle, 2, 2), 0.02, { flatShading: true }),
  peak: tmat('#ffffff', rep(TX.speckle, 5, 3), 0.03, { flatShading: true, vertexColors: true }),
  waterBody: mat('#2C7BA8', { flatShading: false }),
  bark: tmat('#ffffff', rep(TX.wood, 1, 2), 0.02),
  needle: tmat('#ffffff', rep(TX.speckle, 4, 2), 0.02),
  blob: tmat('#ffffff', rep(TX.speckle, 3, 2), 0.012),
  plain: mat('#ffffff', { flatShading: false }),
  wall: tmat('#F2E7D3', rep(TX.speckle, 1, 1), 0.008),
  wall2: tmat('#EBD8BA', rep(TX.speckle, 1, 1), 0.008),
  timber: tmat('#5A4030', TX.wood, 0.01),
  wood: tmat('#7A5638', TX.wood, 0.012),
  woodLight: tmat('#A98558', TX.wood, 0.012),
  roofA: tmat('#B9503B', TX.roof, 0.03),
  roofB: tmat('#CF7A40', TX.roof, 0.03),
  roofC: tmat('#93493E', TX.roof, 0.03),
  slate: tmat('#5F6672', TX.roof, 0.03),
  brick: tmat('#A6624C', TX.brick, 0.015),
  plinth: tmat('#9B978F', rep(TX.brick, 3, 1), 0.02),
  hay: tmat('#DDB851', rep(TX.wood, 1, 3), 0.02),
  path: tmat('#D9C7A2', rep(TX.speckle, 2, 2), 0.01),
  sail: mat('#FFF8EC', { side: THREE.DoubleSide, flatShading: false }),
  cloud: mat('#FFFFFF', { roughness: 1, flatShading: false }),
  lily: mat('#5FA85A', { flatShading: false })
};
const winMat = new THREE.MeshStandardMaterial({
  color: '#33414E',
  emissive: '#FFC05A',
  emissiveIntensity: 0,
  roughness: 0.25,
  metalness: 0.1
});

/* Fließendes Wasser: helle Schlieren wandern über Fluss und Wasserfall. Das Muster hängt am Ort in der Welt, also läuft es über Kachelgrenzen hinweg in eine Richtung; an senkrechten Flächen fällt es nach unten. */
const flowU = { value: 0 };
function addFlow(material) {
  material.onBeforeCompile = sh => {
    sh.uniforms.uFlowT = flowU;
    sh.vertexShader =
      'varying vec3 vFlowP;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n#ifdef USE_INSTANCING\n  vFlowP = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;\n#else\n  vFlowP = (modelMatrix * vec4(position, 1.0)).xyz;\n#endif'
      );
    sh.fragmentShader =
      'uniform float uFlowT;\nvarying vec3 vFlowP;\n' +
      sh.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n  float flA = sin(vFlowP.x * 9.0 + vFlowP.z * 6.0 - vFlowP.y * 16.0 - uFlowT * 2.4);\n  float flB = sin(vFlowP.x * 4.0 - vFlowP.z * 11.0 - vFlowP.y * 9.0 - uFlowT * 1.5);\n  diffuseColor.rgb += vec3(0.2, 0.2, 0.18) * smoothstep(0.45, 1.0, flA * flB);'
      );
  };
  material.customProgramCacheKey = () => 'flow';
}
M.stream = mat('#58B4DE', { flatShading: false });
M.fall = mat('#DDF2FA', { side: THREE.DoubleSide, flatShading: false });
addFlow(M.stream);
addFlow(M.fall);
