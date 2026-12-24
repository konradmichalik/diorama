/* ---------- Fluss: die achte Landschaft. Sein Lauf zeigt auf jeden Fluss und jedes Wasser nebenan, deshalb wird er neu gebaut, sobald ein solcher Nachbar dazukommt. ---------- */
// Welche der sechs Seiten (Reihenfolge wie DIRS) der Fluss gerade erreicht; gesetzt beim Aufbau auf der Insel, sonst leer
let riverArms = null;
const joinsRiver = t => !!t && (t.type === 'fluss' || t.type === 'wasser');
// Winkel der sechs Seiten in der Reihenfolge von DIRS; erst beim ersten Bau berechnet, weil DIRS später geladen wird
let riverAngles = null;
const RIVER_ANGLES = () => riverAngles || (riverAngles = DIRS.map(([q, r]) => Math.atan2(1.5 * r, 1.732 * (q + r / 2))));
const RIVER_BLUE = '#58B4DE',
  RIVER_BANK = '#D8C79A';
// zeichnet Ufer und Wasser und gibt die Winkel der Arme zurück, damit die Varianten ihren Schmuck daneben setzen können
function riverBed(P, cx, cz, rand) {
  let arms = riverArms ? RIVER_ANGLES().filter((a, i) => riverArms[i]) : [RIVER_ANGLES()[0], RIVER_ANGLES()[1]]; // Vorschaubilder: ein gerader Lauf
  const spring = !arms.length;
  if (spring) arms = [RIVER_ANGLES()[Math.floor(rand() * 6)]]; // ohne Anschluss: eine Quelle mit kurzem Bach
  const len = spring ? 0.5 : 0.88 * R;
  for (const a of arms) {
    const x = Math.cos(a) * len * 0.5,
      z = Math.sin(a) * len * 0.5;
    part('plain', P, x, 0.004, z, len, 0.012, 0.36, -a, 0, 0, col(RIVER_BANK));
    part('plain', P, x, 0.01, z, len, 0.014, 0.24, -a, 0, 0, col(RIVER_BLUE));
  }
  const pool = spring ? 0.24 : arms.length > 2 ? 0.2 : 0.15;
  L.blob.push({ m: m4(cx, 0.002, cz, pool + 0.07, 0.014, pool + 0.07), c: col(RIVER_BANK) });
  L.blob.push({ m: m4(cx, 0.008, cz, pool, 0.014, pool), c: col(RIVER_BLUE) });
  // Kiesel am Ufer
  for (const a of arms)
    for (let k = 0; k < 3; k++) {
      const d = 0.2 + rand() * 0.55,
        side = rand() < 0.5 ? 1 : -1,
        [x, z] = [Math.cos(a) * d - Math.sin(a) * 0.2 * side, Math.sin(a) * d + Math.cos(a) * 0.2 * side];
      rockAt(cx + x, 0.012, cz + z, 0.22 + rand() * 0.2, rand, 0.62);
    }
  return arms;
}
// freie Stellen abseits des Wassers
function riverSpots(arms, rand, n, min) {
  const out = [];
  for (let guard = 0; out.length < n && guard < 80; guard++) {
    const [x, z] = randHex(rand, 0.8),
      d = Math.hypot(x, z),
      a = Math.atan2(z, x);
    const near = arms.some(b => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 0.5 / Math.max(d, 0.25));
    if (d < (min || 0.3) || near) continue;
    out.push([x, z]);
  }
  return out;
}
VARIANTS.fluss = [
  [
    1,
    (g, P, cx, cz, rand) => {
      // Flusslauf zwischen Gras und Schilf
      const arms = riverBed(P, cx, cz, rand);
      tufts(cx, cz, rand, 55, '#5FA045', [[0, 0, 0.3]]);
      for (const [x, z] of riverSpots(arms, rand, 2, 0.45)) leafTree(cx + x, cz + z, 0.8 + rand() * 0.3, rand);
      for (const [x, z] of riverSpots(arms, rand, 3)) bush(cx + x, 0, cz + z, 1.1, rand);
    }
  ],
  [
    0,
    (g, P, cx, cz, rand) => {
      // Brücke: ein Holzsteg über den ersten Arm, daneben ein Weg
      const arms = riverBed(P, cx, cz, rand),
        a = arms[0],
        B = P.clone().multiply(m4(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42, 1, 1, 1, -a + Math.PI / 2));
      part('wood', B, 0, 0.06, 0, 0.62, 0.02, 0.16);
      for (const s of [-1, 1]) {
        part('timber', B, 0, 0.11, 0.075 * s, 0.6, 0.012, 0.012);
        for (const px of [-0.28, 0, 0.28]) part('timber', B, px, 0.08, 0.075 * s, 0.014, 0.07, 0.014);
        part('wood', B, 0.36 * s, 0.03, 0, 0.12, 0.02, 0.16, 0, 0, -0.35 * s);
      }
      tufts(cx, cz, rand, 40, '#5FA045', [[0, 0, 0.3]]);
      for (const [x, z] of riverSpots(arms, rand, 2, 0.5)) bush(cx + x, 0, cz + z, 1.2, rand);
      lamp(P, Math.cos(a) * 0.42 - Math.sin(a) * 0.4, Math.sin(a) * 0.42 + Math.cos(a) * 0.4);
    }
  ],
  [
    0,
    (g, P, cx, cz, rand) => {
      // Auwald: Weiden und Erlen dicht am Wasser
      const arms = riverBed(P, cx, cz, rand);
      tufts(cx, cz, rand, 60, '#4F9440', [[0, 0, 0.3]]);
      for (const [x, z] of riverSpots(arms, rand, 6, 0.36)) leafTree(cx + x, cz + z, 0.85 + rand() * 0.45, rand);
      for (const [x, z] of riverSpots(arms, rand, 4)) bush(cx + x, 0, cz + z, 1.2, rand, 0.3);
    }
  ],
  [
    0,
    (g, P, cx, cz, rand) => {
      // Flussaue: Blumen bis ans Ufer
      const arms = riverBed(P, cx, cz, rand);
      tufts(cx, cz, rand, 80, '#6DAE4E', [[0, 0, 0.3]]);
      const spots = riverSpots(arms, rand, 46, 0.26);
      for (const [x, z] of spots)
        L.flower.push({
          m: m4(cx + x, 0.04, cz + z, 1, 1, 1),
          c: col(['#FFD84D', '#FFFFFF', '#F59AC0', '#B79BF0'][Math.floor(rand() * 4)])
        });
      for (const [x, z] of riverSpots(arms, rand, 1, 0.5)) leafTree(cx + x, cz + z, 0.9, rand);
    }
  ]
];
