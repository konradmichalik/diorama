demo = false;
clearInterval(demoTimer);
const val = c => c.g + (c.bonus ? 28 : 0),
  qt = (a, p) => a.slice().sort((x, y) => x - y)[Math.floor((a.length - 1) * p)];
for (const m of ['short', 'tight', 'free', 'seasons', 'storm'])
  for (const md of ['smart', 'random']) {
    const out = [];
    for (let g = 0; g < 30; g++) {
      newGame(m);
      let guard = 0;
      while (!over && guard++ < 300) {
        let cells = [...frontier.values()];
        if (!cells.length) throw new Error('no cells in ' + m);
        if (md === 'smart' && queue.length > 1) {
          const a = Math.max(...cells.map(val));
          swap();
          const b = Math.max(...[...frontier.values()].map(val));
          if (a >= b) swap();
          cells = [...frontier.values()];
        }
        const c = md === 'random' ? cells[Math.floor(Math.random() * cells.length)] : cells.sort((x, y) => val(y) - val(x))[0];
        place(c.q, c.r);
        if (guard === 5) {
          undo();
          const c2 = [...frontier.values()][0];
          place(c2.q, c2.r);
        }
      }
      if (m === 'tight' && (tiles.length !== 37 || tiles.some(t => hexDist(t.q, t.r) > 3)))
        throw new Error('tight shape broken ' + tiles.length);
      out.push({ placed, score, q: questsDone, capped: guard >= 300 });
    }
    const s = out.map(x => x.score),
      p = out.map(x => x.placed);
    console.log(
      m,
      md,
      'placed',
      qt(p, 0),
      qt(p, 0.5),
      qt(p, 1),
      'score q25/50/75/max',
      qt(s, 0.25),
      qt(s, 0.5),
      qt(s, 0.75),
      qt(s, 1),
      'quests med',
      qt(
        out.map(x => x.q),
        0.5
      ),
      'capped',
      out.filter(x => x.capped).length
    );
  }
newGame('zen');
let zi = 0;
while (frontier.size && zi < 200) {
  if (zi % 4 === 0) {
    zenType = ORDER[(zi / 4) % 6];
    queue = [newItem(zenType)];
    refreshFrontier();
  }
  const c = [...frontier.values()][zi % frontier.size];
  place(c.q, c.r);
  zi++;
  if (zi === 10) {
    undo();
    zenDay = 2;
    hud();
  }
}
console.log(
  'zen tiles',
  tiles.length,
  'over',
  over,
  'score',
  score,
  'remaining',
  remaining,
  'queue',
  queue.length,
  'bestBy',
  JSON.stringify(stats.bestBy)
);
if (tiles.length !== 90 || over) throw new Error('Zen soll 90 Kacheln ohne Ende erlauben');

{
  newGame('free', 12345);
  const a = [queue.map(t => t.type).join(), quests.map(q => q.text).join()].join('|');
  newGame('free', 12345);
  const b = [queue.map(t => t.type).join(), quests.map(q => q.text).join()].join('|');
  console.log(
    'code deterministic',
    a === b,
    islandCode(),
    JSON.stringify(parseCode(islandCode())),
    parseCode('zen-1'),
    parseCode('quatsch')
  );
  if (a !== b) throw new Error('gleicher Inselcode muss dieselbe Insel ergeben');
}
{
  newGame('free');
  const seq = [];
  for (let k = 0; k < 600; k++) seq.push(drawType());
  let run = 1,
    mx = 1;
  const cnt = {};
  seq.forEach((t, i) => {
    cnt[t] = (cnt[t] || 0) + 1;
    run = i && seq[i - 1] === t ? run + 1 : 1;
    mx = Math.max(mx, run);
  });
  console.log('bag counts', JSON.stringify(cnt), 'longest run', mx);
}
{
  const val = c => c.g + (c.bonus ? 28 : 0);
  const hard = [];
  for (const d of DEST)
    for (let i = 0; i < 3; i++) {
      stats.camp = stats.camp || {};
      stats.tut = 1;
      stats.games = 3;
      const res = {};
      for (const md of ['aim', 'greedy', 'random']) {
        let hit = 0,
          sc = [],
          have = [];
        for (let g = 0; g < 24; g++) {
          startStage(d.type, i);
          const st = stageNow();
          let guard = 0;
          if (!st) throw new Error('no stage');
          if (mode !== 'camp') throw new Error('mode ' + mode);
          while (!over && guard++ < 300) {
            let cells = [...frontier.values()];
            if (!cells.length) throw new Error('no cells camp ' + d.type + i);
            const aimv = c =>
              val(c) +
              (md === 'aim' && st.goal[1] && queue[0].type === st.goal[1]
                ? 40 * neighbours(c.q, c.r).filter(t => t && t.type === st.goal[1]).length
                : 0);
            if (md !== 'random' && queue.length > 1) {
              const a = Math.max(...cells.map(aimv));
              swap();
              const b = Math.max(...[...frontier.values()].map(aimv));
              if (a >= b) swap();
              cells = [...frontier.values()];
            }
            const c = md === 'random' ? cells[Math.floor(Math.random() * cells.length)] : cells.sort((x, y) => aimv(y) - aimv(x))[0];
            place(c.q, c.r);
          }
          if (guard >= 300) throw new Error('capped camp ' + d.type + i);
          if (campHit) hit++;
          sc.push(score);
          have.push(goalHave(st.goal));
          stats.camp[d.type] = stats.camp[d.type] || [0, 0, 0];
          if (md !== 'aim') stats.camp[d.type][i] = 0;
        }
        const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
        res[md] = hit + '/24 have ' + med(have) + ' score ' + med(sc);
      }
      stats.camp[d.type][i] = 1;
      console.log(
        'camp',
        d.type,
        i + 1,
        goalText(STAGES[d.type][i].goal),
        '| aim',
        res.aim,
        '| greedy',
        res.greedy,
        '| random',
        res.random
      );
      // jede Etappe muss für einen einfachen, gezielten Spieler regelmäßig erreichbar sein
      if (parseInt(res.aim) + parseInt(res.greedy) < 8) hard.push(`${d.type} ${i + 1}`);
    }
  if (hard.length) throw new Error('Etappen kaum zu schaffen: ' + hard.join(', '));
  console.log(
    'missing',
    REACTIONS.filter(R => !isFound(R))
      .map(R => R.name + (R.special ? '(S)' : R.rare ? '(R)' : ''))
      .join(', ')
  );
  console.log('camp found', Object.keys(stats.found || {}).length, 'of', REACTIONS.length, 'desert open', desertOpen());
}
