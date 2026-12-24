/* ---------- Kachelbeutel: gemischte Ziehung ohne lange Serien ---------- */
/* Kacheln kommen aus einem gemischten Beutel statt aus reinem Würfeln: in je 12 Kacheln steckt jede Landschaft, und nie liegt dreimal dieselbe hintereinander */
const BAGMIX = ['wald', 'wald', 'wald', 'feld', 'feld', 'wasser', 'wasser', 'wiese', 'wiese', 'dorf', 'dorf', 'berg'];
let bag = [],
  lastTypes = [];
/* In einer Etappe der Reise kommt die Landschaft des Reiseziels deutlich häufiger: auf der Waldinsel vor allem Wald */
function freshBag() {
  const b = BAGMIX.slice();
  if (desertGame) b.push('wueste');
  if (riverGame) b.push('fluss');
  const more = (gameRule() || {}).more;
  if (more) for (let k = 0; k < 5; k++) b.push(more);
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
