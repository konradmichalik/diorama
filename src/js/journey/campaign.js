/* ---------- Die Reise im Spiel: Etappen starten, Ziele prüfen, Entdeckungen freischalten ---------- */
let camp = null,
  campHit = false;
function campDone(t, i) {
  return !!(stats.camp && stats.camp[t] && stats.camp[t][i]);
}
function reached(t) {
  const i = DEST.findIndex(d => d.type === t);
  return i <= 0 || campDone(DEST[i - 1].type, 0);
}
function can(R) {
  return R.lv === 1 || (reached(R.type) && (!R.rare || campDone(R.type, R.special ? 1 : 0)));
} // die ersten sechs Verwandlungen gibt es immer, alles Weitere öffnet die Reise
const stageNow = () => (camp ? STAGES[camp.type][camp.i] : null);
const destOf = t => DEST.find(d => d.type === t);
function goalText(g) {
  const N = g[1] ? TYPES[g[1]].name : '';
  return g[0] === 'area'
    ? `${N}-Gebiet mit ${g[2]}`
    : g[0] === 'count'
      ? `${g[2]}× ${N} auf der Insel`
      : g[0] === 'score'
        ? `${g[2]} Punkte`
        : `${g[2]} Aufträge erfüllen`;
}
function goalHave(g) {
  return g[0] === 'area'
    ? largest(g[1])
    : g[0] === 'count'
      ? tiles.filter(t => t.type === g[1]).length
      : g[0] === 'score'
        ? score
        : questsDone;
}
const stageSky = st => (st.night ? ['☾', 'Nacht'] : (S => [S.glyph, S.name])(SEASONS.find(S => S.key === st.season)));
function startStage(type, i) {
  if (demo) {
    demo = false;
    clearInterval(demoTimer);
    $('intro').hidden = true;
    document.body.classList.remove('intro-on');
  }
  $('journal').hidden = true;
  menu.hidden = true;
  camp = { type, i };
  MODES.camp.name = `${destOf(type).name} · Etappe ${i + 1}`;
  newGame('camp');
  startMusic();
  tipOnce(
    'stage',
    'Oben links steht das Ziel dieser Etappe. Die Landschaft der Insel kommt hier häufiger, und die ganze Etappe spielt in einer Jahreszeit.'
  );
}
// nach jedem Zug: einmalige Tipps, dann prüfen, ob das Ziel der Etappe erreicht ist
on('placed', ({ q, r, before }) => {
  if (!demo && !tut) {
    if (questsDone > before.questsDone)
      tipOnce(
        'quest',
        'Auftrag erfüllt. Die Karten oben sind Aufträge: Felder mit ★ erfüllen einen davon. Tippe auf eine Karte für die Erklärung.'
      );
    const t0 = map.get(key(q, r)); // würde hier etwas entstehen, das die Reise noch nicht geöffnet hat?
    for (const t of [t0].concat(t0 ? neighbours(q, r) : [])) {
      if (!t || t.opt) continue;
      const R = RBY[t.type + variantFor(t.q, t.r, t.type, t.opt, t.seed, true)];
      if (R && !can(R)) {
        tipOnce(
          'lock-' + R.type,
          reached(R.type)
            ? `Diese Kachel könnte sich hier in etwas Seltenes verwandeln. Das schaltest du mit Etappe ${R.special ? 2 : 1} der ${destOf(R.type).name} frei.`
            : `Diese Kachel könnte sich hier verwandeln. Solche Entdeckungen schaltest du frei, sobald deine Reise die ${destOf(R.type).name} erreicht.`
        );
        break;
      }
    }
  }
  if (mode !== 'camp' || !camp) return;
  if (placed === 3)
    tipOnce(
      'swap',
      'Passt eine Kachel nicht, tausch sie in der Ablage gegen die nächste. Ziehen dreht die Insel, mit zwei Fingern oder dem Mausrad zoomst du.'
    );
  const st = stageNow();
  if (!campHit && goalHave(st.goal) >= st.goal[2]) {
    campHit = true;
    const first = !campDone(camp.type, camp.i);
    if (!stats.camp) stats.camp = {};
    if (!stats.camp[camp.type]) stats.camp[camp.type] = [0, 0, 0];
    stats.camp[camp.type][camp.i] = 1;
    saveStats();
    const nx = DEST[DEST.findIndex(d => d.type === camp.type) + 1];
    const won = !first
      ? 'Noch einmal geschafft'
      : camp.i === 0
        ? nx
          ? `${nx.name} erreicht · seltene Entdeckungen offen`
          : 'Seltene Entdeckungen offen'
        : camp.i === 1
          ? 'Besondere Entdeckungen offen'
          : `${destOf(camp.type).name} vollendet`;
    celebrate('Etappe geschafft', won, 900, MODES.camp.name, '★');
  }
  hud();
});
