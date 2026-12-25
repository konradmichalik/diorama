/* ---------- Zustand der laufenden Insel, Einstellungen, Inselcode und gespeicherter Fortschritt ---------- */
let tiles = [],
  map = new Map(),
  queue = [],
  frontier = new Map();
let remaining = 26,
  score = 0,
  gifted = {}, // welche Werkstätten auf dieser Insel ihre Kachel schon geschenkt haben
  pts = { tile: 0, find: 0, quest: 0, gap: 0, meet: 0, storm: 0, best: 0 }, // woher die Punkte dieser Insel kommen
  placed = 0,
  over = false,
  hover = null,
  kb = -1;
let mode = 'free',
  quests = [],
  questsDone = 0;
const tileSt = { s: 1 },
  questSt = { s: 2 };
let demo = false,
  demoTimer = 0,
  dialP = 0,
  zenType = 'wald',
  zenDay = 0;
/* Einstellungen liegen wie die Rekorde nur in diesem Browser */
const settings = {
  sound: true,
  music: true,
  numbers: true,
  spin: false,
  tilt: false,
  quality: 'auto',
  cap30: false,
  big: false,
  fps: false,
  autoLevel: -1
};
try {
  Object.assign(settings, JSON.parse(localStorage.getItem('diorama-settings') || '{}'));
} catch (e) {}
let runBase = 0,
  shared = false;
const islandCode = () => (mode === 'daily' ? 'free' : mode) + '-' + (runBase >>> 0).toString(36);
function parseCode(str) {
  const m = /^\s*([a-z]+)-([0-9a-z]{1,7})\s*$/i.exec(String(str || ''));
  if (!m) return null;
  const md = m[1].toLowerCase();
  if (!MODES[md] || md === 'zen' || md === 'daily') return null;
  const b = parseInt(m[2], 36);
  return Number.isFinite(b) ? { mode: md, base: b | 0 } : null;
}
let anims = [],
  uDay = 0.06,
  dayMax = 0.06,
  autoDist = true,
  lastMove = null,
  fc = 0;
/* Rekorde und Serie liegen nur in diesem Browser */
const stats = {
  journey: 0,
  found: {},
  best: 0,
  games: 0,
  quests: 0,
  dailyDate: '',
  dailyBest: 0,
  streak: 0,
  lastDaily: '',
  bestBy: {}
};
try {
  Object.assign(stats, JSON.parse(localStorage.getItem('diorama-stats') || '{}'));
  delete stats.gallery; // die frühere Bildergalerie gibt es nicht mehr: ihre Bilder verlassen den Spielstand beim nächsten Speichern
  stats.best = Math.max(stats.best, +localStorage.getItem('diorama-best') || 0);
} catch (e) {}
if (!stats.bestBy || typeof stats.bestBy !== 'object') stats.bestBy = {};
const saveStats = () => {
  try {
    localStorage.setItem('diorama-stats', JSON.stringify(stats));
  } catch (e) {}
};
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const today = () => ymd(new Date());
const dayBefore = s => {
  const [y, m, d] = s.split('-').map(Number);
  return ymd(new Date(y, m - 1, d - 1));
};
/* Zufall mit merkbarem Zustand: die Insel des Tages zieht für alle dieselben Kacheln */
function next(st) {
  st.s = (st.s + 0x6d2b79f5) | 0;
  let t = Math.imul(st.s ^ (st.s >>> 15), 1 | st.s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
