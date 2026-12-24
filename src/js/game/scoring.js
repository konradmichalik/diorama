/* ---------- Punkte eines Zuges ---------- */
// eine Etappe der Reise spielt ganz in einer Jahreszeit
function gain(q, r, type) {
  let g = baseGain(q, r, type);
  const S = seasonAt(placed);
  if (S) {
    if (type === S.type) g *= 2;
    if (S.key === 'winter' && type !== 'wasser') g += 5 * neighbours(q, r).filter(n => n.type === 'wasser').length;
  }
  return g;
}
function baseGain(q, r, type) {
  const ns = neighbours(q, r),
    cnt = k => ns.filter(n => n.type === k).length;
  if (type === 'wueste') return Math.max(0, 10 * (cnt('wasser') + cnt('dorf')) + 5 * cnt('wueste') - 5 * (cnt('wald') + cnt('feld')));
  if (type === 'fluss') return 10 * (cnt('fluss') + cnt('wasser')) + 5 * cnt('feld'); // ein Fluss sucht Anschluss und bewässert Felder
  if (type === 'feld') return Math.max(0, 10 * cnt('feld') + 5 * cnt('dorf') - 5 * cnt('wueste')); // neben der Wüste verdorrt es
  if (type === 'dorf') return 5 * new Set(ns.map(n => n.type)).size;
  if (type === 'berg') return 15 * cnt('berg');
  if (type === 'wiese') return 5 * ns.length;
  return Math.max(0, 10 * cnt(type) - (type === 'wald' ? 5 * cnt('wueste') : 0));
}
function groupSize(q, r, seenAll) {
  const start = map.get(key(q, r));
  if (!start) return 0;
  const seen = new Set([key(q, r)]),
    stack = [start];
  while (stack.length) {
    const c = stack.pop();
    for (const n of neighbours(c.q, c.r))
      if (n.type === start.type && !seen.has(key(n.q, n.r))) {
        seen.add(key(n.q, n.r));
        stack.push(n);
      }
  }
  if (seenAll) for (const k of seen) seenAll.add(k);
  return seen.size;
}
