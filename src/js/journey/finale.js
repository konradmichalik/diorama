/* ---------- Abschluss der Reise: das insularium, die Sammlung aller sieben Inseln ---------- */
/* Die Inseln steigen nacheinander aus dem Wolkenmeer und ordnen sich im Bogen um den Ballon; jede bringt den Grundton ihres Themas mit.
   Dann erscheint der Schriftzug. Bewusst ruhig: Lichter statt Feuerwerk, ein Schlussakkord statt Fanfare. */
let finaleT = 0;
function openFinale() {
  const box = $('finale'),
    ring = $('finaleRing'),
    sky = $('finaleSky'),
    n = DEST.length,
    step = RM ? 0 : 0.5,
    after = RM ? 0 : 0.7 + n * step;
  ring.replaceChildren(
    ...DEST.map((d, k) => {
      const el = document.createElement('span'),
        a = Math.PI * (1.08 - (1.16 * k) / (n - 1)); // Bogen von links unten über oben nach rechts unten
      el.className = 'finaleIsle';
      el.style.left = (50 + Math.cos(a) * 37).toFixed(1) + '%';
      el.style.top = (66 - Math.sin(a) * 48).toFixed(1) + '%';
      el.style.setProperty('--t', (0.7 + k * step).toFixed(2) + 's');
      el.style.setProperty('--f', (k * 0.37).toFixed(2) + 's');
      el.innerHTML = miniIsle(d.type); // dieselben Miniaturen wie auf der Reiseroute
      return el;
    })
  );
  const bal = document.createElement('span');
  bal.className = 'finaleBalloon';
  bal.style.setProperty('--t', after.toFixed(2) + 's');
  bal.innerHTML = miniBalloon();
  ring.append(bal);
  sky.replaceChildren(
    ...Array.from({ length: RM ? 0 : 26 }, (_, i) => {
      const p = document.createElement('i'),
        s = 2 + ((i * 7) % 4);
      p.style.cssText = `left:${(i * 37 + 11) % 100}%;width:${s}px;height:${s}px;--t:${(after + (i % 9) * 0.6).toFixed(1)}s;--s:${7 + (i % 5)}s;--x:${((i % 7) - 3) * 9}px`;
      return p;
    })
  );
  const found = REACTIONS.filter(R => stats.found && stats.found[R.id]).length,
    all = found >= REACTIONS.length;
  $('finaleLine').textContent =
    `Sieben Inseln, ${n * 3} Etappen, ${all ? 'alle ' + found : found + ' von ' + REACTIONS.length} Entdeckungen. Dein insularium ist beisammen.`;
  box.style.setProperty('--after', after.toFixed(2) + 's');
  box.classList.remove('out');
  box.hidden = false;
  sfxFinale(step);
  clearTimeout(finaleT);
  finaleT = setTimeout(() => $('finaleFree').focus({ preventScroll: true }), (after + 2.2) * 1000);
}
function closeFinale(then) {
  const box = $('finale');
  clearTimeout(finaleT);
  box.classList.add('out');
  finaleT = setTimeout(
    () => {
      box.hidden = true;
    },
    RM ? 0 : 500
  );
  then();
}
$('finaleFree').addEventListener('click', () => closeFinale(() => newGame('free')));
$('finaleMap').addEventListener('click', () => closeFinale(openJournal));
