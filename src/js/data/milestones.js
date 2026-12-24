/* ---------- MILESTONES: Ziele über alle Inseln hinweg, je drei Stufen ---------- */
// `have` liest den Stand aus dem gespeicherten Fortschritt; `unit` beschreibt, was gezählt wird
const MILESTONES = [
  { id: 'isles', name: 'Inselbauer', unit: 'Inseln vollendet', steps: [5, 25, 100], have: () => stats.games || 0 },
  { id: 'tiles', name: 'Kachelleger', unit: 'Kacheln gelegt', steps: [100, 500, 2000], have: () => (stats.ms && stats.ms.tiles) || 0 },
  { id: 'quests', name: 'Auftragsbuch', unit: 'Aufträge erfüllt', steps: [20, 100, 400], have: () => stats.quests || 0 },
  { id: 'finds', name: 'Entdecker', unit: 'Entdeckungen gemacht', steps: [10, 25, 46], have: () => foundCount() },
  { id: 'stages', name: 'Weltreisender', unit: 'Etappen geschafft', steps: [3, 12, 21], have: () => stagesDone() },
  { id: 'best', name: 'Punktejäger', unit: 'Punkte auf einer Insel', steps: [600, 900, 1200], have: () => stats.best || 0 },
  { id: 'move', name: 'Großer Wurf', unit: 'Punkte in einem Zug', steps: [60, 90, 120], have: () => (stats.ms && stats.ms.move) || 0 },
  { id: 'area', name: 'Weites Land', unit: 'Kacheln im größten Gebiet', steps: [8, 12, 16], have: () => (stats.ms && stats.ms.area) || 0 },
  { id: 'daily', name: 'Tagesgast', unit: 'Inseln des Tages gespielt', steps: [3, 10, 30], have: () => (stats.ms && stats.ms.daily) || 0 },
  { id: 'streak', name: 'Treue Seele', unit: 'Tage in Folge', steps: [3, 7, 14], have: () => (stats.ms && stats.ms.streak) || 0 },
  { id: 'meets', name: 'Gern gesehen', unit: 'verschiedene Begegnungen', steps: [3, 6, 8], have: () => meetCount() }
];
