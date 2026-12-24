/* ---------- Meilensteine: zählen über alle Inseln mit und melden jede neu erreichte Stufe ---------- */
const mileTier = M => M.steps.filter(n => M.have() >= n).length;
const mileTiers = () => Object.fromEntries(MILESTONES.map(M => [M.id, mileTier(M)]));
const TIER_NAMES = ['', 'Bronze', 'Silber', 'Gold'];
function mileStats() {
  if (!stats.ms || typeof stats.ms !== 'object') stats.ms = {};
  return stats.ms;
}
// merkt sich die zuletzt gesehenen Stufen und feiert, was seither dazugekommen ist
let mileSeen = null;
on('newGame', () => {
  mileSeen = mileTiers();
  gameMiles = [];
});
let gameMiles = []; // auf dieser Insel erreichte Stufen, für die Abschlusskarte
function mileCheck() {
  if (!mileSeen) mileSeen = mileTiers();
  const out = [];
  for (const M of MILESTONES) {
    const now = mileTier(M);
    if (now <= (mileSeen[M.id] || 0)) continue;
    mileSeen[M.id] = now;
    out.push({ id: M.id, level: now, name: M.name, tier: TIER_NAMES[now], note: `${M.steps[now - 1]} ${M.unit}` });
  }
  return out;
}
on('placed', ({ before }) => {
  if (demo || tutGame) return;
  const ms = mileStats();
  ms.tiles = (ms.tiles || 0) + 1;
  ms.move = Math.max(ms.move || 0, score - before.score); // gemeldet wird am Ende der Insel, damit das Spiel ruhig bleibt
});
on('finished', () => {
  if (tutGame) return;
  const ms = mileStats();
  ms.area = Math.max(ms.area || 0, ...ORDER.map(t => largest(t)));
  if (mode === 'daily') ms.daily = (ms.daily || 0) + 1;
  ms.streak = Math.max(ms.streak || 0, stats.streak || 0);
  gameMiles = mileCheck();
});
function openMiles() {
  menu.hidden = true;
  const done = MILESTONES.reduce((n, M) => n + mileTier(M), 0),
    el = (tag, cls, text) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text !== undefined) e.textContent = text;
      return e;
    };
  $('milesLead').textContent = `${done} von ${MILESTONES.length * 3} Medaillen · gezählt wird über alle Inseln hinweg`;
  // je Errungenschaft eine Zeile mit drei Medaillen: Bronze, Silber, Gold
  $('milesList').replaceChildren(
    ...MILESTONES.map(M => {
      const row = el('div', 'medalLine' + (mileTier(M) === 3 ? ' full' : '')),
        head = el('div', 'medalHead'),
        set = el('div', 'medalSet'),
        have = M.have(),
        tier = mileTier(M),
        goal = M.steps[Math.min(tier, 2)],
        bar = el('span', 'questBar'),
        fill = el('i');
      fill.style.width = Math.min(100, (have / goal) * 100) + '%';
      bar.append(fill);
      head.append(
        el('b', '', M.name),
        el('small', '', tier === 3 ? `${have} ${M.unit}` : `${Math.min(have, goal)} von ${goal} ${M.unit}`),
        bar
      );
      M.steps.forEach((n, k) => {
        const box = el('span', 'medalItem' + (tier > k ? ' on' : ''));
        box.innerHTML = medalSvg(M.id, tier > k ? k + 1 : 0);
        box.append(el('small', '', String(n)));
        box.setAttribute('role', 'img');
        box.setAttribute('aria-label', `${TIER_NAMES[k + 1]}: ${n} ${M.unit}, ${tier > k ? 'erreicht' : 'noch offen'}`);
        set.append(box);
      });
      row.append(head, set);
      return row;
    })
  );
  // die Sammlung der Begegnungen: wen man schon getroffen hat, die anderen bleiben ein Fragezeichen
  const meets = document.createElement('div'),
    mh = document.createElement('b'),
    ml = document.createElement('div');
  meets.className = 'mile meets';
  mh.textContent = `Begegnungen · ${meetCount()} von ${Object.keys(ENCOUNTERS).length}`;
  ml.className = 'meetList';
  for (const t of Object.keys(ENCOUNTERS)) {
    const chip = document.createElement('span'),
      n = (stats.meet && stats.meet[t]) || 0;
    chip.className = n ? 'met' : '';
    chip.textContent = n ? `${ENCOUNTERS[t].name}${n > 1 ? ' ×' + n : ''}` : '?';
    chip.title = n ? TYPES[t].name : 'Noch nicht begegnet';
    ml.append(chip);
  }
  meets.append(mh, ml);
  $('milesList').append(meets);
  $('milesBox').hidden = false;
  $('milesClose').focus();
}
$('openMiles').addEventListener('click', openMiles);
$('milesClose').addEventListener('click', () => {
  $('milesBox').hidden = true;
});
