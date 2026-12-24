// kleinster Lauf: eine freie Insel bis zum Ende, damit Ladefehler sofort auffallen
demo = false;
clearInterval(demoTimer);
newGame('free');
for (let guard = 0; !over && guard < 300; guard++) {
  const cells = [...frontier.values()];
  place(cells[0].q, cells[0].r);
}
console.log('load ok', placed, score);
