/* ---------- Kachelbeutel: gemischte Ziehung ohne lange Serien ---------- */
/* Kacheln kommen aus einem gemischten Beutel statt aus reinem Würfeln: in je 12 Kacheln steckt jede Landschaft, und nie liegt dreimal dieselbe hintereinander */
const BAGMIX = ['wald', 'wald', 'wald', 'feld', 'feld', 'wasser', 'wasser', 'wiese', 'wiese', 'dorf', 'dorf', 'berg'];
let bag = [],
  lastTypes = [];
/* In einer Etappe der Reise kommt die Landschaft des Reiseziels deutlich häufiger: auf der Waldinsel vor allem Wald */
function bagMix() {
  const b = BAGMIX.slice();
  if (desertGame) b.push('wueste');
  if (riverGame) b.push('fluss');
  const more = (gameRule() || {}).more;
  if (more) for (let k = 0; k < 5; k++) b.push(more);
  return b;
}
function freshBag() {
  const b = bagMix();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(next(tileSt) * (i + 1)),
      t = b[i];
    b[i] = b[j];
    b[j] = t;
  }
  return b;
}
function drawType() {
  if (!bag.length) bag = freshBag();
  let i = bag.length - 1;
  if (lastTypes[0] === bag[i]) {
    const triple = lastTypes[1] === bag[i];
    if (triple && !bag.some(t => t !== bag[i])) {
      bag = freshBag().concat(bag);
      i = bag.length - 1;
    } // nur noch dieselbe Landschaft im Beutel: den nächsten dazunehmen
    let j = -1;
    for (let k = bag.length - 1; k >= 0; k--)
      if (bag[k] !== bag[i]) {
        j = k;
        break;
      }
    if (j >= 0 && (triple || next(tileSt) < 0.5)) i = j;
  }
  const t = bag.splice(i, 1)[0];
  lastTypes = [t, lastTypes[0]];
  return t;
}
function newItem(type) {
  if (!type) type = drawType();
  const x = next(tileSt);
  const opt =
    type === 'dorf' && x < 0.35 ? 'church' : type === 'feld' && x < 0.3 ? 'mill' : type === 'wasser' && x < 0.35 ? 'boat' : undefined;
  return { type, opt, seed: Math.floor(next(tileSt) * 2 ** 31) };
}
/* Mit wie vielen Kacheln einer Landschaft bis zum Ende der Insel zu rechnen ist: die schon gezogenen in der Ablage, der Rest des
   angebrochenen Beutels, jeder volle Beutel danach und vom letzten, nur noch angebrochenen Beutel der Anteil, der im Mittel kommt.
   Das ist bewusst keine Garantie: Aufträge sollen fordern dürfen, aber nicht aussichtslos sein. */
function comingTiles(type) {
  if (!isFinite(remaining)) return Infinity;
  let left = remaining,
    n = 0;
  for (const it of queue) {
    if (left <= 0) break;
    left--;
    if (it.type === type) n++;
  }
  const rest = bag.slice(Math.max(0, bag.length - left));
  n += rest.filter(t => t === type).length;
  left = Math.max(0, left - rest.length);
  const mix = bagMix(),
    per = mix.filter(t => t === type).length;
  return n + Math.floor(left / mix.length) * per + Math.round(((left % mix.length) * per) / mix.length);
}
