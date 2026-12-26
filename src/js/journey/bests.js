/* ---------- Bestwerte: die besten Inseln je Spielart und je Etappe der Reise ---------- */
function openBests() {
  const mk = (tag, cls, text) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text !== undefined) e.textContent = text;
      return e;
    },
    top = Math.max(stats.best || 0, ...Object.values(stats.bestBy || {})),
    topMode = Object.keys(stats.bestBy || {}).find(m => stats.bestBy[m] === top && MODES[m]);
  menu.hidden = true;
  $('bestsLead').replaceChildren(
    ...[
      [top ? String(top) : '–', topMode ? 'Bester Wert · ' + (topMode === 'camp' ? 'Reise' : MODES[topMode].name) : 'Bester Wert'],
      [String(stats.games || 0), stats.games === 1 ? 'Insel gebaut' : 'Inseln gebaut'],
      [
        fmtTime(stats.time),
        'Spielzeit' +
          (stats.timeSince ? ' seit ' + new Date(stats.timeSince).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' }) : '')
      ],
      [String(stats.streak || 0), stats.streak === 1 ? 'Tag in Folge' : 'Tage in Folge']
    ].map(([n, t]) => {
      const box = mk('div', 'questStat');
      box.append(mk('b', '', n), mk('small', '', t));
      return box;
    })
  );
  // Spielarten mit Wertung; Zen zählt keine Punkte
  $('bestsModes').replaceChildren(
    ...['camp', 'free', 'daily', 'storm']
      .filter(m => MODES[m])
      .map(m => {
        const row = mk('div', 'bestRow'),
          ic = mk('span', 'mIcon'),
          v = stats.bestBy[m];
        ic.innerHTML = MODEICON[m] || miniBalloon().replace(' class="rtBalloon"', ''); // die Reise hat kein Spielart-Zeichen: der Ballon steht für sie
        row.append(
          ic,
          mk('span', 'bestName', m === 'camp' ? 'Reise' : MODES[m].name),
          mk('b', v ? '' : 'none', v ? String(v) : 'noch offen')
        );
        return row;
      })
  );
  // die Reise: je Insel drei Etappen
  $('bestsTrip').replaceChildren(
    ...DEST.map(d => {
      const row = mk('div', 'bestIsle'),
        art = mk('span', 'bestArt'),
        steps = mk('span', 'bestSteps');
      art.innerHTML = miniIsle(d.type);
      for (let i = 0; i < 3; i++) {
        const v = stats.campBest && stats.campBest[d.type] && stats.campBest[d.type][i],
          done = campDone(d.type, i),
          cell = mk('span', 'bestStep' + (done ? ' done' : ''));
        cell.append(mk('small', '', 'Etappe ' + (i + 1)), mk('b', '', v ? String(v) : done ? '✓' : '–'));
        cell.title = v ? `Bester Wert: ${v} Punkte` : done ? 'Geschafft, bevor Bestwerte je Etappe gezählt wurden' : 'Noch nicht geschafft';
        steps.append(cell);
      }
      row.append(art, mk('span', 'bestName', d.name), steps);
      return row;
    })
  );
  $('bestsBox').hidden = false;
  $('bestsBox').scrollTop = 0;
  $('bestsClose').focus({ preventScroll: true });
}
$('openBests').addEventListener('click', openBests);
$('bestsClose').addEventListener('click', () => {
  $('bestsBox').hidden = true;
});
