/* ---------- Einführung: eine kurze geführte Insel beim ersten Start, später aus dem Menü ---------- */
// Jeder Schritt erklärt genau eine Sache und endet mit dem nächsten gelegten Feld. `early` blendet die Aufträge noch aus.
const TUT = [
  {
    early: true,
    text: () =>
      'Willkommen auf deiner ersten Insel. Unten liegt die Kachel, die du jetzt legst: ein Wald. Tippe auf eines der hellen Felder am Rand der Insel.'
  },
  {
    early: true,
    text: () =>
      'Jede Kachel bringt Punkte, wenn sie zu ihren Nachbarn passt. Wald mag Wald: +10 je Wald nebenan. Die Zahl auf einem Feld zeigt, was es bringt. Leg den zweiten Wald auf die höchste Zahl.'
  },
  {
    early: true,
    text: c =>
      `${c.gain > 0 ? `Das waren +${c.gain} Punkte. ` : ''}Jetzt kommt ein Dorf. Manche Nachbarn verändern einander: Leg das Dorf direkt neben einen Wald und schau, was mit dem Wald passiert.`
  },
  {
    early: true,
    text: c =>
      (c.turned || 'Liegt ein Dorf direkt neben einem Wald, wird aus dem Wald eine Lichtung. ') +
      'So eine Verwandlung heißt Entdeckung: Sie bringt Extrapunkte und wird auf der Reisekarte gesammelt. Leg die nächste Kachel, wohin du magst.'
  },
  {
    text: () =>
      'Oben liegen jetzt Aufträge. Ein erfüllter Auftrag bringt Punkte und eine Kachel Nachschub. Felder mit ★ erfüllen einen davon. Tippst du auf einen Auftrag, wird er erklärt.'
  },
  {
    text: () =>
      'Passt eine Kachel gerade nicht? Mit „Tauschen“ in der Ablage holst du die nächste nach vorn. Mit dem Pfeil oben rechts nimmst du einen Zug zurück.'
  },
  {
    text: () =>
      'Oben siehst du, wie viele Kacheln noch kommen. Sind alle gelegt, ist die Insel fertig. Bau sie in Ruhe zu Ende, danach beginnt die Reise auf der Waldinsel.'
  }
];
let tut = 0,
  tutArmed = 0,
  tutGame = false;
const tutSeen = { gain: 0, turned: '' };
// wer die Ankunft gespielt hat, kennt Tauschen und Aufträge schon; diese Tipps kommen dann nicht noch einmal
function tutLearned() {
  stats.tut = 1;
  stats.tips = Object.assign(stats.tips || {}, { swap: 1, quest: 1 });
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
      ? `Der Wald neben dem Dorf ist zur ${by(near).name} geworden. `
      : any
        ? `Schau auf die Insel: ${TYPES[any.type].name} neben ${TYPES[by(any).near].name} ist zu „${by(any).name}“ geworden. `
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
  startTut();
});
