/* ---------- Jahreszeiten im Material: Schnee liegt auf allem, was nach oben zeigt, Laub färbt sich Baum für Baum, im Frühling blühen die Kronen.
   Der Wechsel läuft als Welle vom Inselmittelpunkt nach außen. Alles rechnet die Grafikkarte, es kostet keine zusätzlichen Zeichenaufrufe. ---------- */
const SEA = {
  old: { value: new THREE.Vector4() },
  now: { value: new THREE.Vector4() },
  front: { value: new THREE.Vector3(0, 0, 1e4) },
  on: { value: 0 }
}; // x Schnee, y Herbst, z Frühling, w Sommer
function addSeason(material, kind) {
  const prev = material.onBeforeCompile,
    prevKey = material.customProgramCacheKey ? material.customProgramCacheKey() : '';
  material.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.uniforms.uSeaOld = SEA.old;
    sh.uniforms.uSeaNow = SEA.now;
    sh.uniforms.uSeaF = SEA.front;
    sh.uniforms.uSeaK = { value: kind };
    sh.uniforms.uSeaOn = SEA.on;
    sh.vertexShader =
      'varying vec3 vSeaP;\nvarying float vSeaS;\n' +
      sh.vertexShader.replace(
        '#include <worldpos_vertex>',
        `
  vec4 seaP = vec4(transformed, 1.0); float seaS = 0.5;
#ifdef USE_INSTANCING
  seaP = instanceMatrix * seaP;
  vec4 seaO = modelMatrix * vec4(instanceMatrix[3].xyz, 1.0);
  seaS = fract(sin(dot(floor(seaO.xz * 2.6), vec2(12.9898, 78.233))) * 43758.5453);
#endif
  vSeaP = (modelMatrix * seaP).xyz; vSeaS = seaS;
#include <worldpos_vertex>`
      );
    sh.fragmentShader =
      'uniform vec4 uSeaOld;\nuniform vec4 uSeaNow;\nuniform vec3 uSeaF;\nuniform float uSeaK;\nuniform float uSeaOn;\nvarying vec3 vSeaP;\nvarying float vSeaS;\n' +
      sh.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
  if (uSeaOn > 0.5) { // ohne Jahreszeit kostet das Material nichts extra
    float seaD = distance(vSeaP.xz, uSeaF.xy) + sin(vSeaP.x * 5.0 + vSeaP.z * 3.7) * 0.14;
    vec4 sea = mix(uSeaOld, uSeaNow, 1.0 - smoothstep(uSeaF.z - 1.2, uSeaF.z, seaD));
    vec3 c0 = diffuseColor.rgb; float lum = dot(c0, vec3(0.3, 0.59, 0.11));
    float up = dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
    float dots = step(0.5, fract(sin(dot(floor(vSeaP * 34.0), vec3(12.9, 78.2, 37.7))) * 43758.5));
    if (uSeaK < 0.5) { /* Häuser, Holz, Fels: nur Schnee */ }
    else if (uSeaK < 1.5) { // Laubkronen
      vec3 au = vSeaS < 0.38 ? vec3(0.95, 0.7, 0.16) : vSeaS < 0.74 ? vec3(0.88, 0.43, 0.12) : vec3(0.7, 0.2, 0.13);
      float leafy = clamp((c0.g - max(c0.r, c0.b)) * 9.0, 0.0, 1.0); // nur Grünes ist Laub: Schafe, Früchte und Laternen aus demselben Material bleiben, wie sie sind
      c0 = mix(c0, au * (0.5 + lum * 1.1), sea.y * 0.94 * leafy);
      vec3 bl = vSeaS < 0.4 ? vec3(1.0, 0.7, 0.82) : vSeaS < 0.62 ? vec3(1.0, 0.97, 0.95) : c0 * vec3(0.9, 1.14, 0.84);
      c0 = mix(c0, mix(c0 * vec3(0.92, 1.12, 0.86), bl, vSeaS < 0.62 ? 0.35 + 0.6 * dots : 1.0), sea.z * leafy);
      c0 = mix(c0, c0 * vec3(0.9, 0.98, 0.8), sea.w * leafy);
    } else if (uSeaK < 2.5) { // Nadelbäume bleiben grün
      c0 = mix(c0, c0 * vec3(1.02, 0.93, 0.78), sea.y); c0 = mix(c0, c0 * vec3(0.95, 1.1, 0.92), sea.z);
    } else if (uSeaK < 3.5) { // Grasnarbe
      c0 = mix(c0, vec3(0.78, 0.63, 0.25) * (0.55 + lum * 0.95), sea.y * 0.62); c0 = mix(c0, c0 * vec3(0.9, 1.12, 0.88), sea.z); c0 = mix(c0, c0 * vec3(1.14, 1.04, 0.72), sea.w);
    } else if (uSeaK < 4.5) { // Halme, Blumen, Korn: verschwinden im Winter fast unter dem Schnee
      c0 = mix(c0, c0 * vec3(1.28, 0.98, 0.58), sea.y); c0 = mix(c0, c0 * vec3(0.95, 1.1, 0.95), sea.z); c0 = mix(c0, c0 * vec3(1.12, 1.04, 0.8), sea.w);
      c0 = mix(c0, vec3(0.93, 0.96, 1.0), sea.x * 0.82);
    }
    float lo = uSeaK > 4.5 ? 0.02 : uSeaK > 1.5 && uSeaK < 2.5 ? 0.2 : uSeaK > 0.5 && uSeaK < 1.5 ? 0.12 : 0.32;
    float snow = uSeaK > 3.5 && uSeaK < 4.5 ? 0.0 : smoothstep(lo, lo + (uSeaK > 1.5 && uSeaK < 2.5 ? 0.6 : 0.4), up) * sea.x * (uSeaK > 1.5 && uSeaK < 2.5 ? 0.82 : 1.0);
    diffuseColor.rgb = mix(c0, vec3(0.95, 0.975, 1.0), snow);
  }`
      );
  };
  material.customProgramCacheKey = () => 'sea-' + prevKey; // die Art steckt in einer Uniform: Materialien gleicher Bauart teilen sich ein Programm
}
{
  const kinds = { blob: 1, needle: 2, cap: 3, sway: 4, peak: 5, rockFacet: 5, stone: 5 },
    skip = { cloud: 1, waterBody: 1, sail: 1, lily: 1, ao: 1, soil: 1, under: 1, rockUnder: 1 };
  for (const k in M) if (M[k].isMeshStandardMaterial && !skip[k]) addSeason(M[k], kinds[k] || 0);
}
/* Bilder fürs Tagebuch, für Aufträge und die Einladung zeigen die Landschaft immer ohne Jahreszeit, sonst bliebe etwa ein Winterbild im Zwischenspeicher */
function seaPlain() {
  const o = SEA.old.value.clone(),
    n = SEA.now.value.clone(),
    f = SEA.front.value.clone(),
    on = SEA.on.value;
  SEA.old.value.set(0, 0, 0, 0);
  SEA.now.value.set(0, 0, 0, 0);
  SEA.front.value.z = 1e4;
  SEA.on.value = 0;
  return () => {
    SEA.old.value.copy(o);
    SEA.now.value.copy(n);
    SEA.front.value.copy(f);
    SEA.on.value = on;
  };
}
const plainly =
  f =>
  (...a) => {
    const back = seaPlain();
    try {
      return f(...a);
    } finally {
      back();
    }
  };
