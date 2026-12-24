/* ---------- Jahreszeiten und Nacht im Spielverlauf: Wechsel, Übergang und Stimmung ---------- */
/* Jahreszeiten: alle SLEN Kacheln die nächste; jede verdoppelt eine Landschaft, der Winter friert das Wasser ein */
const SLEN = 7;
const SEASONS = [
  { key: 'spring', name: 'Frühling', type: 'wiese', glyph: '✿', note: 'Wiesen zählen doppelt', sea: [0, 0, 1, 0], look: {} },
  { key: 'summer', name: 'Sommer', type: 'feld', glyph: '☀\uFE0E', note: 'Felder zählen doppelt', sea: [0, 0, 0, 1], look: {} },
  { key: 'autumn', name: 'Herbst', type: 'wald', glyph: '❦', note: 'Wälder zählen doppelt', sea: [0, 1, 0, 0], look: { leaves: 1 } },
  {
    key: 'winter',
    name: 'Winter',
    type: 'berg',
    glyph: '❄\uFE0E',
    note: 'Berge zählen doppelt, gefrorenes Wasser bringt jeder Kachel +5',
    sea: [1, 0, 0, 0],
    look: { water: [0.72, 0.86, 0.92], rough: 0.45, snow: 1 }
  }
];
const seasonAt = n =>
  mode === 'seasons'
    ? SEASONS[Math.floor(Math.max(0, n) / SLEN) % 4]
    : mode === 'camp' && camp && STAGES[camp.type][camp.i].season
      ? SEASONS.find(S => S.key === STAGES[camp.type][camp.i].season)
      : null;
/* Das Aussehen der Jahreszeit: Schnee, Laub und Blüten malt das Material (siehe addSeason), der Wechsel läuft als Welle über die Insel; Wasser und Flocken blenden weich über */
const LOOK0 = { water: [0.247, 0.627, 0.808], rough: 0.24, snow: 0, leaves: 0 };
/* Wasser: etwas rauer und mit flacheren Wellen, sonst zerfällt der Glanz von Mond und Sonne aus der Nähe in ein Raster heller Punkte */
waterMat.roughness = LOOK0.rough;
waterMat.normalScale.set(0.3, 0.3);
waterTex.repeat.set(1.15, 1.15);
const lookNow = JSON.parse(JSON.stringify(LOOK0));
let lookTo = LOOK0,
  lookBusy = false,
  shownSeason = null,
  toastAt = -1,
  seaRun = false;
function setSeason(S, instant) {
  lookTo = Object.assign({}, LOOK0, S ? S.look : null);
  lookBusy = true;
  SEA.old.value.copy(SEA.now.value);
  SEA.now.value.fromArray(S ? S.sea : [0, 0, 0, 0]);
  SEA.on.value = 1;
  if (instant || RM) {
    SEA.front.value.z = 1e4;
    seaRun = false;
    SEA.on.value = SEA.now.value.lengthSq() > 0 ? 1 : 0;
  } else {
    SEA.front.value.set(isle.c.x, isle.c.z, 0);
    seaRun = true;
  }
  if (typeof renderer !== 'undefined') renderer.shadowMap.needsUpdate = true;
}
function stepLook(dt) {
  if (seaRun) {
    const F = SEA.front.value;
    F.z += dt * Math.max(2.6, isle.ext * 0.75);
    if (F.z > isle.ext + 5) {
      F.z = 1e4;
      seaRun = false;
      SEA.on.value = SEA.now.value.lengthSq() > 0 ? 1 : 0;
    }
  } // die Welle des Wechsels
  if (!lookBusy) return;
  const k = Math.min(1, dt * 1.1);
  let far = 0;
  for (const key in LOOK0) {
    const a = lookNow[key],
      b = lookTo[key];
    if (Array.isArray(a))
      for (let i = 0; i < 3; i++) {
        a[i] += (b[i] - a[i]) * k;
        far = Math.max(far, Math.abs(b[i] - a[i]));
      }
    else {
      lookNow[key] = a + (b - a) * k;
      far = Math.max(far, Math.abs(b - lookNow[key]));
    }
  }
  waterMat.color.setRGB(...lookNow.water);
  waterMat.roughness = lookNow.rough;
  if (far < 0.004) lookBusy = false;
}
