/* ---------- Entdeckungen im Spiel: welche Variante eine Kachel annimmt und wie Nachbarn sich verwandeln ---------- */
/* Welche Gestalt eine Kachel annimmt, bestimmen ihre Nachbarn; Kirche, Mühle und Boot bleiben, was sie sind */
const REACT = {};
for (const R of REACTIONS) (REACT[R.type] = REACT[R.type] || []).push(R);
function variantFor(q, r, type, opt, seed, all) {
  if (opt) return 0;
  const ns = neighbours(q, r),
    near = new Set(ns.map(n => n.type)),
    S = seasonAt(placed),
    info = {
      has: {},
      find: {}, // welche Entdeckungen nebenan liegen: darauf bauen die Ketten
      cnt: { wald: 0, wiese: 0, feld: 0, dorf: 0, berg: 0, wasser: 0, wueste: 0, fluss: 0 },
      kinds: near.size,
      season: S ? S.key : '',
      night: !!(gameRule() || {}).night || nightK > 0.55
    };
  for (const n of ns) {
    info.has[n.type] = true;
    const NR = !n.opt && RBY[n.type + n.v];
    if (NR) info.find[NR.key || NR.id] = true;
    info.cnt[n.type]++;
  }
  const ok = R => all || demo || can(R); // nur was die Reise schon geöffnet hat, kann entstehen
  for (const R of REACT[type]) if (ok(R) && R.special && R.when(info)) return R.v; // Besonderes geht vor Seltenem, Seltenes vor Einfachem
  for (const R of REACT[type]) if (ok(R) && R.rare && !R.special && R.when(info)) return R.v;
  for (const R of REACT[type]) if (ok(R) && !R.rare && near.has(R.near)) return R.v;
  return type === 'feld' && seed & 1 ? 1 : 0;
}
/* Was sich verwandeln würde, läge die nächste Kachel auf diesem Feld: 0 nichts, 1 eine bekannte Verwandlung, 2 eine neue Entdeckung.
   Die Kachel wird dafür kurz in die Karte gelegt und wieder herausgenommen. */
function turnsAt(q, r, item) {
  const k = key(q, r),
    ghost = { q, r, type: item.type, opt: item.opt, seed: item.seed, v: 0 };
  let out = 0;
  const see = id => {
    if (!RBY[id]) return;
    // nur Seltenes und Besonderes gilt als Fund, auf den ein Feld hinweist: einfache Verwandlungen entstehen ohnehin fast überall
    out = Math.max(out, (stats.found && stats.found[id]) || !RBY[id].rare ? 1 : 2);
  };
  map.set(k, ghost);
  if (!item.opt) see(item.type + variantFor(q, r, item.type, item.opt, item.seed));
  for (const [da, db] of DIRS) {
    const n = map.get(key(q + da, r + db));
    if (!n || n.opt || (RBY[n.type + n.v] && RBY[n.type + n.v].special)) continue;
    const nv = variantFor(n.q, n.r, n.type, n.opt, n.seed);
    if (nv !== n.v) {
      out = Math.max(out, 1);
      see(n.type + nv);
    }
  }
  map.delete(k);
  return out;
}
let gameFinds = [];
/* Eine Kachel verwandelt sich: die alte Gestalt verschwindet, die neue setzt sich mit einem kleinen Hüpfer an ihre Stelle */
function transformTile(t, nv, wait) {
  const b = t.built,
    [cx, cz] = pos(t.q, t.r);
  if (b) {
    for (const rg of b.ranges) {
      rg.p.im.instanceMatrix.array.fill(0, rg.s * 16, rg.s * 16 + rg.base.length);
      rg.p.touch(rg.s, rg.s + rg.base.length / 16);
    }
    for (const g of [b.g, b.wg]) {
      MAIN.root.remove(g);
      g.traverse(o => {
        if (o.geometry) o.geometry.dispose();
      });
      const i = MAIN.groups.indexOf(g);
      if (i >= 0) MAIN.groups.splice(i, 1);
    }
    for (const s of b.smoke) {
      scene.remove(s.m);
      const i = smoke.indexOf(s);
      if (i >= 0) smoke.splice(i, 1);
    }
    if (b.g1 > b.g0) {
      const at = glow.p.geometry.attributes.position;
      for (let i = b.g0; i < b.g1; i++) at.setY(i, -999);
      at.needsUpdate = true;
    }
    anims = anims.filter(a => a !== b);
    movers = movers.filter(mv => mv.owner !== b);
  }
  if (t.type === 'dorf') {
    const l = LIGHTS.find(x => !x.userData.free && Math.abs(x.position.x - cx) < 0.01 && Math.abs(x.position.z - cz - 0.1) < 0.01);
    if (l) l.userData.free = true;
  }
  holes++;
  t.v = nv;
  construct(t, true, 0.5, wait);
}
function discover(id, delay) {
  if (demo || !RBY[id]) return;
  if (!stats.found) stats.found = {};
  if (stats.found[id]) return;
  stats.found[id] = 1;
  saveStats();
  gameFinds.push(id);
  if (RBY[id].rare)
    setTimeout(
      () =>
        tipOnce(
          RBY[id].special ? 'special' : 'rare',
          RBY[id].special
            ? 'Besondere Entdeckungen entstehen nur in einer bestimmten Jahreszeit oder bei Nacht.'
            : 'Seltene Entdeckungen brauchen mehr als einen passenden Nachbarn.'
        ),
      delay + 2500
    );
  if (!RBY[id].rare) return; // einfache Entdeckungen nennt schon die Kachel selbst; die Karte oben bleibt Seltenem und Besonderem
  celebrate(
    RBY[id].name,
    'Neue Entdeckung',
    delay,
    (RBY[id].special ? 'Besondere Entdeckung · ' : RBY[id].rare ? 'Seltene Entdeckung · ' : 'Entdeckung · ') + recipe(RBY[id]),
    '✦'
  );
}
