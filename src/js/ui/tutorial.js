/* ---------- Einführung: eine kurze geführte Insel beim ersten Start, später aus dem Menü ---------- */
// Jeder Schritt erklärt genau eine Sache und endet mit dem nächsten gelegten Feld. `early` blendet die Aufträge noch aus.
const TUT = [
  { early: true, text: () => 'Tippe auf ein helles Feld am Inselrand, um den Wald zu legen.' },
  { early: true, text: () => 'Die Zahl am Feld zeigt die Punkte. Wald neben Wald bringt +10: leg den zweiten Wald an den ersten.' },
  { early: true, text: () => 'Jetzt ein Dorf. Leg es neben einen Wald und schau, was mit dem Wald passiert.' },
  {
    text: c =>
      (c.turned || 'Neben einem Dorf wird ein Wald zur Lichtung. ') +
      'Solche Verwandlungen sind Entdeckungen. Oben liegen jetzt Aufträge; bau die Insel in Ruhe zu Ende.'
  }
];
/* Damit jeder Schritt zeigt, was er ankündigt: die ersten Wälder liegen nicht am Dorf (sonst gäbe es die Verwandlung zu früh),
   das Dorf kommt neben einen Wald. Passt kein Feld, bleiben alle offen. */
function tutAllow(q, r) {
  const ns = neighbours(q, r);
  if (tut === 1) return !ns.some(n => n.type === 'dorf');
  if (tut === 2) return ns.some(n => n.type === 'wald') && !ns.some(n => n.type === 'dorf');
  if (tut === 3) return ns.some(n => n.type === 'wald' && !n.opt);
  return true;
}
let tut = 0,
  tutArmed = 0,
  tutGame = false;
const tutSeen = { gain: 0, turned: '' };
// wer die Ankunft gespielt hat, kennt die Aufträge schon; dieser Tipp kommt dann nicht noch einmal
function tutLearned() {
  stats.tut = 1;
  stats.tips = Object.assign(stats.tips || {}, { quest: 1 });
}
function showCoach() {
  const box = $('coach');
  document.body.classList.toggle('tut-early', !!tut && !!TUT[tut - 1].early);
  if (!tut) {
    box.hidden = true;
    return;
  }
  $('coachText').textContent = TUT[tut - 1].text(tutSeen);
  $('coachStep').textContent = `Ankunft ${tut} von ${TUT.length}`;
  $('coachSkip').textContent = tut === TUT.length ? 'Fertig' : 'Überspringen';
  box.hidden = false;
  box.classList.remove('tip');
  box.classList.remove('show');
  void box.offsetWidth;
  box.classList.add('show');
}
function endTut() {
  if (!tut) {
    $('coach').hidden = true;
    return;
  }
  tut = 0;
  tutLearned();
  saveStats();
  showCoach();
}
function startTut() {
  if (demo) {
    demo = false;
    clearInterval(demoTimer);
    $('intro').hidden = true;
    document.body.classList.remove('intro-on');
  }
  menu.hidden = true;
  $('settings').hidden = true;
  $('journal').hidden = true;
  newGame('short', 4242);
  startMusic();
  // feste Folge, damit die Erklärungen zur Kachel passen
  queue = ['wald', 'wald', 'dorf', 'wasser', 'feld'].map(t => {
    const it = newItem(t);
    it.opt = undefined;
    return it;
  });
  refreshFrontier();
  hud();
  showPreview(queue[0]);
  $('hint').hidden = true;
  tutGame = true;
  tutSeen.gain = 0;
  tutSeen.turned = '';
  tut = 1;
  showCoach();
}
// die übrigen Tipps schweigen, solange die Insel der Einführung läuft
on('newGame', () => {
  tutGame = false;
  document.body.classList.remove('tut-early');
});
// nach jedem Zug der Einführung den nächsten Hinweis zeigen
on('placed', ({ q, r, before }) => {
  if (!tut) return;
  tutSeen.gain = score - before.score;
  if (tut === 3) {
    // am liebsten den Wald neben dem neuen Dorf zeigen, sonst irgendeine Verwandlung auf der Insel
    const by = t => t && RBY[t.type + t.v],
      near = neighbours(q, r).find(t => t && t.type === 'wald' && by(t)),
      any = tiles.find(t => by(t) && by(t).near);
    tutSeen.turned = near
      ? `Der Wald ist zur ${by(near).name} geworden. `
      : any
        ? `${TYPES[any.type].name} neben ${TYPES[by(any).near].name} ist zu „${by(any).name}“ geworden. `
        : '';
  }
  if (tut < TUT.length && !over) {
    tut++;
    showCoach();
    if (tut === TUT.length) {
      tutLearned();
      saveStats();
    }
  } else endTut();
});
$('coachSkip').addEventListener('click', endTut);
$('openTut').addEventListener('click', () => {
  if (placed > 0 && !over && !demo && performance.now() - tutArmed > 3000) {
    tutArmed = performance.now();
    $('openTutLbl').textContent = 'Laufende Insel verwerfen?';
    setTimeout(() => {
      $('openTutLbl').textContent = 'Ankunft wiederholen';
    }, 3000);
    return;
  }
  tutArmed = 0;
  $('openTutLbl').textContent = 'Ankunft wiederholen';
  $('aboutBox').hidden = true;
  startTut();
});
