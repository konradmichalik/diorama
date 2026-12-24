/* ---------- Sonderregel der laufenden Insel: Etappen der Reise und die Insel des Tages spielen in fester Jahreszeit oder bei Nacht und bevorzugen eine Landschaft ---------- */
const DAILY_SKIES = ['spring', 'summer', 'autumn', 'winter', 'night', null];
const DAILY_MORE = ['wald', 'feld', 'wasser', 'wiese', 'dorf', 'berg', null, null];
const MORE_NAMES = {
  wald: 'mehr Wald',
  feld: 'mehr Felder',
  wasser: 'mehr Wasser',
  wiese: 'mehr Wiesen',
  dorf: 'mehr Dörfer',
  berg: 'mehr Berge'
};
const dailyRules = new Map();
// Die Regel des Tages folgt allein aus dem Datum, damit sie für alle gleich ist
function dailyRule(day) {
  if (dailyRules.has(day)) return dailyRules.get(day);
  const h = Math.imul(day ^ 0x5bd1e995, 2654435761) >>> 0,
    sky = DAILY_SKIES[h % DAILY_SKIES.length],
    more = DAILY_MORE[(h >>> 8) % DAILY_MORE.length],
    S = sky && sky !== 'night' ? SEASONS.find(x => x.key === sky) : null,
    parts = [sky === 'night' ? 'Nacht' : S ? `${S.name}: ${S.note}` : '', more ? MORE_NAMES[more] : ''].filter(Boolean),
    rule = {
      season: S ? sky : null,
      night: sky === 'night',
      more,
      short:
        [sky === 'night' ? '☾ Nacht' : S ? `${S.glyph} ${S.name}` : '', more ? MORE_NAMES[more] : ''].filter(Boolean).join(' · ') ||
        'ohne Sonderregel',
      label: parts.join(' · ') || 'ohne Sonderregel'
    };
  dailyRules.set(day, rule);
  return rule;
}
const todayNumber = () => parseInt(today().replace(/-/g, ''), 10);
const campRules = new Map();
function gameRule() {
  if (mode === 'camp' && camp) {
    const id = camp.type + camp.i;
    let rule = campRules.get(id);
    if (!rule) {
      const st = STAGES[camp.type][camp.i];
      rule = { season: st.season || null, night: !!st.night, more: camp.type };
      campRules.set(id, rule); // die Bildschleife fragt in jedem Bild
    }
    return rule;
  }
  return mode === 'daily' ? dailyRule(runBase) : null;
}
