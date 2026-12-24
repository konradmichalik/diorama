demo = false;
clearInterval(demoTimer);
const val = c => c.g + (c.bonus ? 28 : 0);
const res = {};
for (const md of ['greedy', 'look', 'worstTie']) {
  const sc = [];
  let moves = 0,
    uniq = 0,
    tied = 0,
    cellsN = 0,
    spread = 0,
    swapWins = 0,
    zero = 0;
  for (let g = 0; g < 14; g++) {
    newGame('free');
    let guard = 0;
    while (!over && guard++ < 200) {
      let cells = [...frontier.values()];
      if (queue.length > 1) {
        const a = Math.max(...cells.map(val));
        swap();
        const b = Math.max(...[...frontier.values()].map(val));
        if (a >= b) swap();
        else swapWins++;
        cells = [...frontier.values()];
      }
      const vs = cells.map(val),
        mx = Math.max(...vs),
        nb = vs.filter(v => v === mx).length;
      moves++;
      cellsN += cells.length;
      if (nb === 1) uniq++;
      tied += nb;
      spread += mx - vs.slice().sort((a, b) => a - b)[Math.floor(vs.length / 2)];
      if (mx === 0) zero++;
      let c;
      if (md === 'look' && guard > 1) {
        const top = cells
          .slice()
          .sort((x, y) => val(y) - val(x))
          .slice(0, 5)
          .map(k => [k.q, k.r, val(k)]);
        let bestV = -1;
        for (const [q, r, v] of top) {
          place(q, r);
          const nv = over ? 0 : Math.max(0, ...[...frontier.values()].map(val));
          undo();
          if (v + nv * 0.9 > bestV) {
            bestV = v + nv * 0.9;
            c = { q, r };
          }
        }
      } else {
        const best = cells.filter(k => val(k) === mx);
        c = best[md === 'worstTie' ? best.length - 1 : 0];
      }
      place(c.q, c.r);
    }
    sc.push(score);
  }
  sc.sort((a, b) => a - b);
  console.log(
    md,
    'median',
    sc[7],
    'mean',
    Math.round(sc.reduce((a, b) => a + b) / sc.length),
    'uniqueBest',
    (uniq / moves).toFixed(2),
    'avgTied',
    (tied / moves).toFixed(1),
    'avgCells',
    (cellsN / moves).toFixed(1),
    'best-median',
    (spread / moves).toFixed(1),
    'swapBetter',
    (swapWins / moves).toFixed(2),
    'zeroBest',
    (zero / moves).toFixed(2)
  );
}
