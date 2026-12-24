/* ---------- Knöpfe der Ablage und des Ergebnisschirms ---------- */
$('share').addEventListener('click', ev => {
  const b = ev.currentTarget,
    text =
      `insularium · ${cfg().name}${mode === 'daily' ? ' ' + today() : ''}: ${score} Punkte, ${placed} Kacheln, ${questsDone} Aufträge` +
      (mode === 'zen' ? '' : `. Spiel dieselbe Insel: ${shareLink()}`);
  try {
    navigator.clipboard.writeText(text).then(
      () => {
        b.textContent = 'Kopiert';
      },
      () => {
        b.textContent = 'Kopieren nicht möglich';
      }
    );
  } catch (e) {
    b.textContent = 'Kopieren nicht möglich';
  }
});
/* Zen: Landschaft und Tageszeit frei wählen */
$('zenTypes').replaceChildren(
  ...ORDER.map(k => {
    const b = document.createElement('button'),
      d = document.createElement('i');
    b.id = 'zt-' + k;
    b.className = 'zt';
    b.setAttribute('aria-pressed', 'false');
    d.style.background = TYPES[k].dot;
    b.append(d, TYPES[k].name);
    b.addEventListener('click', () => {
      if (mode !== 'zen') return;
      zenType = k;
      queue = [newItem(k)];
      refreshFrontier();
      hud();
      showPreview(queue[0]);
      sfxUi('tick');
    });
    return b;
  })
);
$('zenDay').addEventListener('click', () => {
  zenDay = (zenDay + 1) % 4;
  hud();
  sfxUi('tick');
});
$('undo').addEventListener('click', undo);
$('swap').addEventListener('click', swap);
$('again').addEventListener('click', () =>
  $('again').dataset.go === 'next' ? goNext() : $('again').dataset.go === 'free' ? newGame('free') : newGame(mode)
);
$('introFree').addEventListener('click', goNext);
$('qiClose').addEventListener('click', () => {
  $('questInfo').hidden = true;
});
