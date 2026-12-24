/* ---------- Die Reise: sieben Reiseziele entlang der Inselkette, je drei Etappen in wechselnden Jahreszeiten. Die Entdeckungen sind die Sammelplätze der Reiseziele. ---------- */
const DEST = [
  { type: 'wald', name: 'Waldinsel' },
  { type: 'wiese', name: 'Wieseninsel' },
  { type: 'feld', name: 'Feldinsel' },
  { type: 'dorf', name: 'Dorfinsel' },
  { type: 'berg', name: 'Berginsel' },
  { type: 'wasser', name: 'Seeninsel' },
  { type: 'wueste', name: 'Wüsteninsel' }
];
const STAGES = {
  wald: [
    { season: 'spring', goal: ['area', 'wald', 7] },
    { season: 'autumn', goal: ['score', '', 420] },
    { night: true, goal: ['turns', '', 3] }
  ],
  wiese: [
    { season: 'summer', goal: ['count', 'wiese', 11] },
    { season: 'winter', goal: ['score', '', 400] },
    { season: 'spring', goal: ['turns', '', 3] }
  ],
  feld: [
    { season: 'summer', goal: ['area', 'feld', 7] },
    { season: 'spring', goal: ['score', '', 420] },
    { season: 'autumn', goal: ['turns', '', 4] }
  ],
  dorf: [
    { season: 'spring', goal: ['count', 'dorf', 10] },
    { season: 'summer', goal: ['score', '', 420] },
    { night: true, goal: ['turns', '', 2] }
  ],
  berg: [
    { season: 'winter', goal: ['area', 'berg', 5] },
    { season: 'summer', goal: ['score', '', 420] },
    { night: true, goal: ['turns', '', 4] }
  ],
  wasser: [
    { season: 'summer', goal: ['area', 'wasser', 7] },
    { season: 'autumn', goal: ['score', '', 450] },
    { season: 'winter', goal: ['turns', '', 3] }
  ],
  wueste: [
    { season: 'summer', goal: ['area', 'wueste', 5] },
    { season: 'spring', goal: ['score', '', 420] },
    { night: true, goal: ['turns', '', 2] }
  ]
};
MODES.camp = {
  name: 'Reise',
  info: '',
  deck: 20,
  quests: 3,
  bonus: true,
  hidden: true,
  hint: 'Eine Etappe der Reise: Die Kacheln dieses Reiseziels kommen häufiger. Erreichst du das Ziel oben links, ist die Etappe geschafft, auch wenn die Insel noch nicht fertig ist.'
};
