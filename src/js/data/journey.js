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
    { season: 'autumn', goal: ['score', '', 800] },
    { night: true, goal: ['find', 'Glühwürmchenhain', 10] }
  ],
  wiese: [
    { season: 'summer', goal: ['count', 'wiese', 11] },
    { season: 'winter', goal: ['quests', '', 3] },
    { season: 'spring', goal: ['lands', '', 3] }
  ],
  feld: [
    { season: 'summer', goal: ['area', 'feld', 7] },
    { season: 'spring', goal: ['find', 'Kornspeicher', 6] },
    { season: 'autumn', goal: ['move', '', 70] }
  ],
  dorf: [
    { season: 'spring', goal: ['count', 'dorf', 10] },
    { season: 'summer', goal: ['score', '', 450] },
    { night: true, goal: ['find', 'Laternenfest', 7] }
  ],
  berg: [
    { season: 'winter', goal: ['area', 'berg', 5] },
    { season: 'summer', goal: ['score', '', 700] },
    { night: true, goal: ['quests', '', 4] }
  ],
  wasser: [
    { season: 'summer', goal: ['area', 'wasser', 7] },
    { season: 'autumn', goal: ['find', 'Regatta', 5] },
    { season: 'winter', goal: ['find', 'Eisfischer', 3] }
  ],
  wueste: [
    { season: 'summer', goal: ['area', 'wueste', 5] },
    { season: 'spring', goal: ['find', 'Dünenmeer', 3] },
    { night: true, goal: ['find', 'Oase', 3] }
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
