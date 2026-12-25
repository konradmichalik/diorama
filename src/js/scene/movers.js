/* ---------- Bewegte Kleinteile: Tiere und Leute aus Instanzen, die sich als Gruppe ein Stück verschieben ---------- */
// Jeder Eintrag merkt sich, welche Instanzen zu ihm gehören und wo sie in Ruhe stehen; die Bildschleife verschiebt sie gemeinsam.
let movers = [];
const MOVES = {
  // Schafe: gemächlich hin und her, ab und zu ein kleiner Hüpfer
  // bei Regen und Schnee rücken sie zusammen und bleiben stehen
  graze: (m, t) => {
    const k = 1 - 0.85 * Math.max(wx.rain, wx.snow);
    return [
      Math.sin(t * 0.22 + m.ph) * 0.07 * k,
      Math.max(0, Math.sin(t * 1.7 + m.ph * 3)) ** 8 * 0.012 * k,
      Math.cos(t * 0.17 + m.ph * 1.7) * 0.06 * k
    ];
  },
  // Enten: ziehen Schleifen und wippen auf dem Wasser
  swim: (m, t) => [Math.sin(t * 0.3 + m.ph) * 0.12, Math.sin(t * 2.1 + m.ph) * 0.003, Math.sin(t * 0.23 + m.ph * 2) * 0.1],
  // Schmetterlinge: flattern in Bögen über der Wiese
  flutter: (m, t) => [
    Math.sin(t * 0.9 + m.ph) * 0.2,
    0.03 + Math.abs(Math.sin(t * 6 + m.ph)) * 0.035,
    Math.cos(t * 0.7 + m.ph * 1.3) * 0.18
  ],
  // Vögel: kreisen über den Wipfeln
  circle: (m, t) => [Math.cos(t * 0.5 + m.ph) * 0.34, Math.sin(t * 1.3 + m.ph) * 0.03, Math.sin(t * 0.5 + m.ph) * 0.34],
  // Leute: gehen eine kurze Strecke auf und ab
  walk: (m, t) => {
    const s = Math.sin(t * 0.4 + m.ph) * m.amp;
    return [m.dx * s, Math.abs(Math.sin(t * 5 + m.ph)) * 0.004, m.dz * s];
  }
};
// alles, was `build` in die Instanzlisten legt, bewegt sich später gemeinsam nach dem Muster `spec.kind`
function moving(spec, build) {
  if (!W.main || RM || !CUR.movers) return build(); // Vorschaubilder und „Bewegung reduzieren“ bleiben ruhig
  const starts = W.pools.map(p => p.im.count);
  build();
  const ranges = [];
  W.pools.forEach((p, i) => {
    if (p.im.count > starts[i]) ranges.push({ p, s: starts[i], n: p.im.count - starts[i] });
  });
  CUR.movers.push(Object.assign({ ranges, ph: Math.random() * TAU }, spec));
}
function stepMovers(t, list) {
  list = list || movers;
  if (!list.length || RM || (TIERS[quality.level] || {}).extras === false) return; // auf der kleinsten Grafikstufe bleibt alles stehen
  for (const m of list) {
    if (m.owner && anims.includes(m.owner)) continue; // solange die Kachel noch fällt
    if (m.kind === 'swim' && isWinter()) continue; // Enten und Schwäne bleiben auf dem Eis stehen
    if (m.rainOnly) {
      // der Schirm wartet unter der Insel, bis es regnet; solange er dort liegt, wird nichts neu geschrieben
      const show = wx.rain > 0.3;
      if (!show && !m.up) continue;
      m.up = show;
    }
    let [ox, oy, oz] = MOVES[m.kind](m, t);
    if (m.rainOnly && m.up) oy += 30;
    if (m.glowI !== undefined && nightK > 0.2 && m.glowI < glow.n) {
      // nachts trägt der Spaziergänger eine Laterne: ihr Schein wandert mit
      const at = glow.p.geometry.attributes.position;
      if (!m.glow0) m.glow0 = [at.getX(m.glowI), at.getY(m.glowI), at.getZ(m.glowI)];
      at.setXYZ(m.glowI, m.glow0[0] + ox, m.glow0[1] + oy, m.glow0[2] + oz);
      at.needsUpdate = true;
    }
    for (const rg of m.ranges) {
      if (rg.s + rg.n > rg.p.im.count) continue; // der Zug wurde zurückgenommen
      const arr = rg.p.im.instanceMatrix.array;
      for (let i = 0; i < rg.n; i++) {
        const k = (rg.s + i) * 16;
        arr[k + 12] = rg.base[i * 16 + 12] + ox;
        arr[k + 13] = rg.base[i * 16 + 13] + oy;
        arr[k + 14] = rg.base[i * 16 + 14] + oz;
      }
      rg.p.touch(rg.s, rg.s + rg.n);
    }
  }
}
