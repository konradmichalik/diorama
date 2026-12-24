/* ---------- Die Reise im Spiel: Etappen starten, Ziele prüfen, Entdeckungen freischalten ---------- */
let camp = null,
  campHit = false,
  campNews = '', // was die geschaffte Etappe freigeschaltet hat, für die Abschlusskarte
  campMove = 0; // bester einzelner Zug dieser Etappe
function campDone(t, i) {
  return !!(stats.camp && stats.camp[t] && stats.camp[t][i]);
}
function reached(t) {
  const i = DEST.findIndex(d => d.type === t);
  return i <= 0 || campDone(DEST[i - 1].type, 0);
}
function can(R) {
  return R.lv === 1 || (reached(R.isle) && (!R.rare || campDone(R.isle, R.special ? 1 : 0)));
} // die ersten sechs Verwandlungen gibt es immer, alles Weitere öffnet die Reise
const stageNow = () => (camp ? STAGES[camp.type][camp.i] : null);
const destOf = t => DEST.find(d => d.type === t);
// Zielarten einer Etappe: [Art, Landschaft oder Entdeckung, Menge]
const GOALS = {
  area: { text: g => `${TYPES[g[1]].name}-Gebiet mit ${g[2]}`, have: g => largest(g[1]) },
  count: { text: g => `${g[2]}× ${TYPES[g[1]].name} auf der Insel`, have: g => tiles.filter(t => t.type === g[1]).length },
  score: { text: g => `${g[2]} Punkte`, have: () => score },
  quests: { text: g => `${g[2]} Aufträge erfüllen`, have: () => questsDone },
  // eine bestimmte Entdeckung mehrfach auf der Insel
  find: { text: g => `${g[2]}× ${g[1]}`, have: g => tiles.filter(t => (RBY[t.type + t.v] || {}).name === g[1]).length },
  // ein einzelner Zug mit vielen Punkten
  move: { text: g => `Ein Zug mit ${g[2]} Punkten`, have: () => campMove },
  // mehrere Landschaften, jede mit einem zusammenhängenden Gebiet ab vier Kacheln
  lands: { text: g => `${g[2]} Landschaften mit Gebiet ab 3`, have: () => typesNow().filter(t => largest(t) >= 3).length }
};
const goalText = g => GOALS[g[0]].text(g);
const goalHave = g => GOALS[g[0]].have(g);
// wie ein Ziel gelingt, in einem Satz
function goalHow(g) {
  const R = g[0] === 'find' ? REACTIONS.find(x => x.name === g[1]) : null;
  return {
    area: 'Ein Gebiet sind gleiche Kacheln, die sich berühren.',
    count: 'Es zählt jede Kachel dieser Landschaft, egal wo sie liegt.',
    score: 'Passende Nachbarn, Entdeckungen und erfüllte Aufträge bringen Punkte.',
    quests: 'Felder mit ★ erfüllen einen der Aufträge oben.',
    find: R ? `Dazu braucht es: ${R.how || `${TYPES[R.type].name} neben ${TYPES[R.near].name}`}.` : '',
    move: 'Es zählt alles, was ein einzelner Zug bringt: Nachbarn, Entdeckungen und Aufträge zusammen.',
    lands: 'Ein Gebiet sind gleiche Kacheln, die sich berühren. Gebraucht werden mehrere Landschaften mit je einem solchen Gebiet.'
  }[g[0]];
}
// Erklärung zum Ziel der Etappe: was zählt, wie weit man ist und wie es gelingt
const goalHelp = g => `Ziel: ${goalText(g)}. Stand: ${Math.min(goalHave(g), g[2])} von ${g[2]}. ${goalHow(g)}`;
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
  // beim ersten Mal das Prinzip, später jede neue Zielart einmal
  const goal = stageNow().goal;
  if (!(stats.tips && stats.tips.stage))
    tipOnce(
      'stage',
      'Oben links steht das Ziel dieser Etappe; tippe darauf für Stand und Hilfe. Die Landschaft der Insel kommt hier häufiger, und es gilt eine Jahreszeit oder die Nacht.'
    );
  else tipOnce('goal-' + goal[0], `Ziel dieser Etappe: ${goalText(goal)}. ${goalHow(goal)}`);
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
        // je einmal: für Entdeckungen ferner Inseln und für seltene der erreichten
        tipOnce(
          reached(R.isle) ? 'lock-rare' : 'lock',
          reached(R.isle)
            ? 'Hier könnte etwas Seltenes entstehen. Seltene Entdeckungen einer Insel öffnen sich mit ihrer ersten Etappe, besondere mit der zweiten. Die Reisekarte zeigt, was noch verschlossen ist.'
            : 'Diese Kachel könnte sich hier verwandeln. Viele Entdeckungen öffnen sich erst, wenn deine Reise ihre Insel erreicht. Die Reisekarte zeigt, welche das sind.'
        );
        break;
      }
    }
  }
  if (!demo && !tut && queue[0] && queue[0].type === 'fluss')
    tipOnce(
      'river',
      'Neu im Beutel: der Fluss. Er wächst an jeden Fluss und jedes Wasser nebenan heran und bringt dafür +10, neben Feldern +5.'
    );
  if (mode !== 'camp' || !camp) return;
  campMove = Math.max(campMove, score - before.score);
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
    campNews = first ? won : '';
    celebrate('Etappe geschafft', won, 900, MODES.camp.name, '★');
    const newQuest = first && camp.i === 2 && QUEST_EXTRA.find(X => X.isle === camp.type);
    if (newQuest) {
      campNews += ` · neue Auftragsart: ${newQuest.name}`;
      celebrate('Neue Auftragsart', newQuest.text, 2600, 'Freigeschaltet', '★');
    }
    if (first && camp.type === 'wasser' && camp.i === 0) {
      campNews += ' · neue Landschaft: Fluss';
      celebrate('Neue Landschaft: Fluss', 'Ab der nächsten Insel im Beutel', 2600, 'Freigeschaltet', '≈');
    }
  }
  hud();
});
on('newGame', () => {
  campMove = 0;
  campNews = '';
});

/* ---------- Überfahrt: ein kurzer Moment zwischen Karte und Insel, der auf das nächste Ziel einstimmt. Dahinter baut sich die Insel schon auf. ---------- */
let voyageT = 0;
function voyage(type, i) {
  const box = $('voyage'),
    st = STAGES[type][i],
    sky = stageSky(st),
    S = st.night ? null : SEASONS.find(x => x.key === st.season),
    first = i === 0 && !campDone(type, 0),
    src = thumb('area', type);
  clearTimeout(voyageT);
  box.className = 'voyage ' + (st.night ? 'night' : st.season);
  $('voyageKicker').textContent = first ? 'Neues Reiseziel' : 'Die Reise geht weiter';
  $('voyageTitle').textContent = destOf(type).name;
  $('voyagePips').textContent = [0, 1, 2].map(k => (campDone(type, k) ? '●' : k === i ? '◉' : '○')).join(' ');
  $('voyageSky').textContent = `Etappe ${i + 1} · ${sky[0]} ${sky[1]}` + (S ? ` · ${S.note}` : ' · im Licht der Laternen');
  $('voyageGoal').textContent = 'Ziel: ' + goalText(st.goal);
  $('voyageArt').replaceChildren(...(src ? [Object.assign(document.createElement('img'), { src, alt: '' })] : []));
  $('journal').hidden = true;
  menu.hidden = true;
  box.hidden = false;
  let ready = false;
  const leave = () => {
    if (!ready || box.hidden) return;
    clearTimeout(voyageT);
    box.classList.add('out');
    voyageT = setTimeout(
      () => {
        box.hidden = true;
      },
      RM ? 0 : 520
    );
  };
  box.onclick = leave;
  // erst einblenden, dann die Insel dahinter aufbauen: so fällt ihr Aufbau nicht als Ruckeln auf
  voyageT = setTimeout(
    () => {
      startStage(type, i);
      ready = true;
      voyageT = setTimeout(leave, 2600);
    },
    RM ? 0 : 420
  );
}
