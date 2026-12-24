/* ---------- Spielregeln ---------- */
const TYPES = {
  wald: { name: 'Wald', rule: '+10 je Wald nebenan', w: 24, ms: [4, 8, 12, 16], dot: '#3A8051' },
  feld: { name: 'Feld', rule: '+10 je Feld, +5 je Dorf nebenan', w: 20, ms: [4, 8, 12, 16], dot: '#D9B24A' },
  wasser: { name: 'Wasser', rule: '+10 je Wasser nebenan', w: 18, ms: [4, 8, 12, 16], dot: '#3FA0CE' },
  wiese: { name: 'Wiese', rule: '+5 je Nachbar, egal welcher', w: 16, ms: [5, 10], dot: '#8FC764' },
  dorf: { name: 'Dorf', rule: '+5 je Landschaftsart nebenan', w: 14, ms: [3, 6, 9], dot: '#C2513E' },
  berg: { name: 'Berg', rule: '+15 je Berg nebenan', w: 10, ms: [3, 6, 9], dot: '#8C948E' },
  wueste: { name: 'Wüste', rule: '+10 je Wasser und Dorf, +5 je Wüste, −5 je Wald und Feld nebenan', w: 8, ms: [3, 6, 9], dot: '#E2B872' },
  fluss: { name: 'Fluss', rule: '+10 je Fluss und Wasser, +5 je Feld nebenan', w: 8, ms: [3, 6, 9], dot: '#62B8E2' }
};
CAPCOL.wueste = col('#E3C489');
CAPCOL.fluss = col('#86BF5E');
/* Die Wüste gibt es erst, wenn das Reisetagebuch weit genug gefüllt ist; die Insel des Tages bleibt für alle gleich und kommt ohne sie aus */
const desertOpen = () => reached('wueste');
let desertGame = false;
/* Der Fluss kommt mit der ersten Etappe der Seeninsel dazu. Er verbindet sich sichtbar mit Flüssen und Wasser nebenan. */
const riverOpen = () => campDone('wasser', 0);
let riverGame = false;
const typesNow = () => ORDER.filter(t => (t !== 'wueste' || desertGame) && (t !== 'fluss' || riverGame));
const ORDER = Object.keys(TYPES);
const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, -1],
  [-1, 1]
];
/* Spielarten: gleiche Kacheln und Wertung, andere Rahmenbedingungen */
const MODES = {
  free: {
    name: 'Freie Insel',
    info: 'Zufällige Kacheln, Aufträge bringen Nachschub',
    deck: 26,
    quests: 3,
    bonus: true,
    medals: [750, 550, 350]
  },
  daily: {
    need: 1,
    name: 'Insel des Tages',
    info: 'Für alle dieselben Kacheln und Aufträge, jeden Tag mit einer anderen Sonderregel',
    hint: 'Heute bauen alle dieselbe Insel. Jeden Tag gilt eine andere Sonderregel, sie steht oben links: Tippe darauf für die Erklärung.',
    deck: 26,
    quests: 3,
    bonus: true,
    medals: [750, 550, 350]
  },
  storm: {
    need: 6,
    name: 'Stürmische Insel',
    info: 'Alle 6 Kacheln zieht ein Sturm auf und reißt die ungeschützteste Randkachel fort',
    deck: 28,
    quests: 3,
    bonus: true,
    medals: [700, 500, 300],
    hint: 'Alle 6 Kacheln zieht ein Sturm auf. Er reißt die Kachel fort, die am weitesten ins Freie ragt. Berge und Wälder brechen den Wind: Eine Kachel neben einem Berg oder neben zwei Wäldern bleibt liegen, ebenso der Ankerplatz. Jede verlorene Kachel kostet 25 Punkte. Findet der Sturm nichts, gibt es 30 Punkte dazu.'
  },
  seasons: {
    hidden: true,
    name: 'Jahreszeiten',
    info: 'Alle 7 Kacheln wechselt die Jahreszeit und belohnt eine andere Landschaft',
    deck: 28,
    quests: 3,
    bonus: true,
    medals: [1050, 850, 650],
    hint: 'Alle 7 Kacheln wechselt die Jahreszeit. Jede verdoppelt eine Landschaft: Frühling Wiese, Sommer Feld, Herbst Wald, Winter Berg. Im Winter ist das Wasser gefroren und bringt jeder Kachel nebenan +5.'
  },
  short: {
    hidden: true,
    name: 'Ankunft',
    info: '12 Kacheln, eine Partie in zwei Minuten',
    deck: 12,
    quests: 2,
    bonus: true,
    medals: [220, 170, 120]
  },
  tight: {
    hidden: true,
    name: 'Enge Insel',
    info: 'Ein festes Sechseck füllen, jede Kachel zählt',
    deck: 34,
    quests: 3,
    bonus: false,
    radius: 3,
    medals: [900, 750, 600],
    hint: 'Fülle das ganze Sechseck. Es gibt keine Bonuskacheln: Aufträge und geschlossene Lücken bringen stattdessen Punkte.'
  },
  zen: {
    need: 4,
    name: 'Zen',
    info: 'Ohne Punkte und ohne Ende, du wählst jede Kachel',
    deck: Infinity,
    quests: 0,
    bonus: false,
    hint: 'Wähle unten eine Landschaft und baue ohne Punkte und ohne Ende. Die Tageszeit stellst du selbst.'
  }
};
const MEDAL_NAMES = ['Gold', 'Silber', 'Bronze'];
const HINT =
  'Tippe auf ein markiertes Feld, um die Kachel zu legen. Ziehen dreht die Insel. Felder mit ★ erfüllen einen Auftrag oder schließen eine Lücke. Landschaften verwandeln sich, wenn die richtige Nachbarin daneben liegt.';
const ZEN_U = [0.08, 0.35, 0.68, 1],
  ZEN_DAY = ['Morgen', 'Mittag', 'Abend', 'Nacht'],
  ZEN_MAX = 90;
const cfg = () => MODES[mode];
const hexDist = (q, r) => (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2;
function shapeCells(rad) {
  const out = [];
  for (let q = -rad; q <= rad; q++) for (let r = Math.max(-rad, -q - rad); r <= Math.min(rad, -q + rad); r++) out.push([q, r]);
  return out;
}
const key = (q, r) => q + ',' + r;
