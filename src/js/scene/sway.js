/* ---------- Welten: die Insel und die kleine Vorschau teilen sich Formen und Materialien ---------- */
/* Geräteklasse: kleine und Touch-Geräte bekommen sparsamere Formen und weniger Kleinteile */
const small = matchMedia('(max-width:820px),(pointer:coarse)').matches;
const HI = !small,
  DENS = small ? 0.55 : 1,
  WSTEP = small ? 0.046 : 0.036;
/* Wind: Halme, Gräser und Tannen wiegen sich; die Bewegung rechnet die Grafikkarte */
const windU = { value: 0 },
  windAmp = { value: 1 }; // wie stark der Wind an Halmen und Wipfeln zerrt; die Stürmische Insel dreht ihn auf
function addSway(material, code, id) {
  material.onBeforeCompile = sh => {
    sh.uniforms.uTime = windU;
    sh.uniforms.uWindAmp = windAmp;
    sh.vertexShader =
      'uniform float uTime;\nuniform float uWindAmp;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n#ifdef USE_INSTANCING\n  float swP = uTime * 1.6 + instanceMatrix[3].x * 2.3 + instanceMatrix[3].z * 1.7;\n' +
          code +
          // Böen: eine Welle zieht langsam über die Insel und lässt Halme und Wipfel stärker ausschlagen
          '\n  swA *= 0.6 + 1.5 * smoothstep(0.1, 1.0, sin(uTime * 0.45 - instanceMatrix[3].x * 0.55 - instanceMatrix[3].z * 0.35)) * uWindAmp;' +
          '\n  transformed.x += sin(swP) * swA;\n  transformed.z += cos(swP * 0.8) * swA * 0.6;\n#endif'
      );
  };
  material.customProgramCacheKey = () => 'sway-' + id;
}
M.sway = M.plain.clone();
addSway(M.sway, '  float swA = (position.y + 0.09) * 0.2;', 'blade');
addSway(M.needle, '  float swA = instanceMatrix[3].y * 0.04 / max(length(instanceMatrix[0].xyz), 0.001);', 'tree');
