/* ---------- Stimmung je Insel der Reise: Licht, Himmel, Dunst und was in der Luft schwebt. Alles dezent; das Spiel bleibt dasselbe. ---------- */
const MOOD0 = {
  sky: [1, 1, 1],
  sun: [1, 1, 1],
  hemi: 1,
  haze: 1,
  air: [1, 0.965, 0.86],
  airOp: 0.5,
  airSize: 0.03,
  wind: 0,
  drift: 1,
  cloudY: 0,
  cloudN: 5,
  birdN: 5,
  birdSize: 1,
  birdY: 2.3,
  birdR: 1.6,
  birdV: 1,
  flap: 1,
  flapA: 0.6,
  bird: [0.17, 0.2, 0.25],
  soil: [0.553, 0.4, 0.263]
};
/* sky/sun: Farbfaktoren · hemi: Helligkeit des Himmelslichts · haze: Sichtweite · air…: Schwebeteilchen · wind: wie weit sie treiben
   drift/cloudY/cloudN: Tempo, Höhe und Zahl der Wolken · bird…/flap…: Zahl, Größe, Höhe, Bahn, Tempo, Flügelschlag und Farbe der Vögel · soil: Erdschicht des Sockels */
const MOODS = {
  // kühles, grünliches Licht, etwas Dunst, Blütenstaub · kleine dunkle Singvögel · dunkler Waldboden
  wald: {
    sky: [0.82, 1, 0.9],
    sun: [0.88, 1, 0.84],
    hemi: 0.92,
    haze: 0.8,
    air: [0.87, 0.95, 0.72],
    airOp: 0.55,
    airSize: 0.028,
    wind: 0.05,
    drift: 0.8,
    cloudY: -0.1,
    cloudN: 4,
    birdN: 4,
    birdSize: 0.8,
    birdY: 2,
    birdR: 1.2,
    birdV: 1.2,
    flap: 1.3,
    flapA: 0.6,
    bird: [0.17, 0.2, 0.25],
    soil: [0.42, 0.31, 0.21]
  },
  // hell und freundlich, viele Pollen im Licht · der gewohnte Vogelschwarm
  wiese: {
    sky: [0.98, 1.04, 0.96],
    sun: [1.04, 1.02, 0.92],
    hemi: 1.06,
    haze: 1,
    air: [1, 0.96, 0.66],
    airOp: 0.75,
    airSize: 0.036,
    wind: 0.1,
    drift: 1,
    cloudY: 0,
    cloudN: 5,
    birdN: 5,
    birdSize: 1,
    birdY: 2.3,
    birdR: 1.6,
    birdV: 1,
    flap: 1,
    flapA: 0.6,
    bird: [0.17, 0.2, 0.25],
    soil: [0.55, 0.4, 0.26]
  },
  // goldenes Nachmittagslicht, Spreu über den Feldern · zwei Störche ziehen ihre Kreise · lehmiger Boden
  feld: {
    sky: [1.1, 0.98, 0.8],
    sun: [1.12, 1, 0.8],
    hemi: 1,
    haze: 0.95,
    air: [0.96, 0.85, 0.52],
    airOp: 0.6,
    airSize: 0.03,
    wind: 0.14,
    drift: 0.9,
    cloudY: 0.1,
    cloudN: 4,
    birdN: 2,
    birdSize: 1.7,
    birdY: 2.7,
    birdR: 2.2,
    birdV: 0.6,
    flap: 0.45,
    flapA: 0.5,
    bird: [0.93, 0.93, 0.9],
    soil: [0.6, 0.45, 0.27]
  },
  // warm und heimelig · flinke Schwalben dicht über den Dächern
  dorf: {
    sky: [1.06, 0.98, 0.9],
    sun: [1.07, 0.99, 0.88],
    hemi: 1,
    haze: 0.95,
    air: [1, 0.96, 0.86],
    airOp: 0.4,
    airSize: 0.028,
    wind: 0.04,
    drift: 1,
    cloudY: 0,
    cloudN: 5,
    birdN: 5,
    birdSize: 0.7,
    birdY: 1.9,
    birdR: 1,
    birdV: 1.7,
    flap: 1.6,
    flapA: 0.6,
    bird: [0.12, 0.15, 0.26],
    soil: [0.56, 0.38, 0.28]
  },
  // klare, kalte Höhenluft, weite Sicht, Eiskristalle · ein Greifvogel hoch oben, die Wolken ziehen tief und schnell · grauer Fels
  berg: {
    sky: [0.82, 0.95, 1.14],
    sun: [0.9, 0.98, 1.12],
    hemi: 1.08,
    haze: 1.4,
    air: [0.95, 0.98, 1],
    airOp: 0.6,
    airSize: 0.022,
    wind: 0.2,
    drift: 1.9,
    cloudY: -0.7,
    cloudN: 5,
    birdN: 1,
    birdSize: 2.2,
    birdY: 3.4,
    birdR: 2.6,
    birdV: 0.45,
    flap: 0.25,
    flapA: 0.18,
    bird: [0.3, 0.22, 0.16],
    soil: [0.49, 0.46, 0.44]
  },
  // helles, bläuliches Licht, Gischt · Möwen · feuchter Ton
  wasser: {
    sky: [0.86, 1.01, 1.1],
    sun: [0.94, 1, 1.07],
    hemi: 1.08,
    haze: 1.1,
    air: [0.9, 0.97, 1],
    airOp: 0.45,
    airSize: 0.026,
    wind: 0.12,
    drift: 1.2,
    cloudY: 0,
    cloudN: 5,
    birdN: 4,
    birdSize: 1.25,
    birdY: 2.4,
    birdR: 1.9,
    birdV: 0.8,
    flap: 0.6,
    flapA: 0.45,
    bird: [0.95, 0.96, 0.97],
    soil: [0.5, 0.43, 0.37]
  },
  // hartes, heißes Licht, blasser Himmel, Staub · ein einzelner Geier, kaum eine Wolke · heller Sandstein
  wueste: {
    sky: [1.18, 0.97, 0.74],
    sun: [1.16, 1, 0.76],
    hemi: 1.1,
    haze: 0.7,
    air: [0.93, 0.8, 0.55],
    airOp: 0.7,
    airSize: 0.034,
    wind: 0.3,
    drift: 0.6,
    cloudY: 0.5,
    cloudN: 1,
    birdN: 1,
    birdSize: 2,
    birdY: 3.6,
    birdR: 3,
    birdV: 0.35,
    flap: 0.2,
    flapA: 0.15,
    bird: [0.2, 0.17, 0.15],
    soil: [0.79, 0.64, 0.42]
  }
};
/* Stürmische Insel: schwerer, dunkler Himmel, jagende Wolken, Laub in der Luft, keine Vögel */
MOODS.storm = {
  sky: [0.8, 0.8, 0.82],
  sun: [0.8, 0.84, 0.92],
  hemi: 0.8,
  haze: 0.5,
  air: [0.78, 0.76, 0.66],
  airOp: 0.7,
  airSize: 0.034,
  wind: 1.3,
  drift: 3.4,
  cloudY: -0.25,
  cloudN: 5,
  birdN: 0,
  birdSize: 1,
  birdY: 2.3,
  birdR: 1.6,
  birdV: 1,
  flap: 1,
  flapA: 0.6,
  bird: [0.17, 0.2, 0.25],
  soil: [0.46, 0.36, 0.27]
};
/* Der Fels unter den Kacheln, je Insel; wird beim Bau der Kachel gelesen */
const UNDER = { wald: '#625C54', feld: '#7E7262', berg: '#8B8F93', wasser: '#6C7378', wueste: '#B79468' };
/* Welche Insel der Reise gerade gespielt wird; freie Inseln und das Startbild haben keine eigene Stimmung */
const moodKey = () => (mode === 'camp' && camp && !demo ? camp.type : null);
/* gale: wie nah und heftig der Sturm der Stürmischen Insel ist, 0 bis 1; galeFlash: der Stoß im Augenblick des Sturms */
let gale = 0,
  galeFlash = 0;
const moodNow = JSON.parse(JSON.stringify(MOOD0));
function stepMood(dt) {
  const to = MOODS[mode === 'storm' && !demo ? 'storm' : moodKey()] || MOOD0,
    k = Math.min(1, dt * 0.9); // gleitet in gut zwei Sekunden hinüber
  for (const key in MOOD0) {
    const a = moodNow[key],
      b = to[key];
    if (Array.isArray(a)) for (let i = 0; i < 3; i++) a[i] += (b[i] - a[i]) * k;
    else moodNow[key] = a + (b - a) * k;
  }
  M.soil.color.fromArray(moodNow.soil);
  birds.mat.color.fromArray(moodNow.bird);
}
