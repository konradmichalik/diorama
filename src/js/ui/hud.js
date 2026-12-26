/* ---------- Anzeigen oben und der Ergebnisschirm ---------- */
function renderEnd(record, animate, tripFrom) {
  const ms = (cfg().medals || []).map((v, i) => [MEDAL_NAMES[i], v]),
    mi = ms.findIndex(m => score >= m[1]),
    medal = ms[mi],
    nextM = ms
      .slice()
      .reverse()
      .find(m => score < m[1]);
  $('doneName').textContent = 'Insel ' + islandName() + ' · ' + cfg().name;
  $('doneTitle').textContent = record ? 'Neuer Bestwert' : medal ? `${medal[0]} für deine Insel` : 'Die Insel ist vollendet';
  $('doneText').textContent =
    (medal && record ? `${medal[0]} für deine Insel. ` : '') +
    (nextM ? `${nextM[0]} gibt es ab ${nextM[1]} Punkten.` : medal ? 'Mehr geht nicht: die höchste Auszeichnung.' : '') +
    (mode === 'daily' ? ` Serie: ${stats.streak} ${stats.streak === 1 ? 'Tag' : 'Tage'}.` : '');
  $('doneText').hidden = !$('doneText').textContent;
  $('dsTiles').textContent = placed;
  $('dsQuests').textContent = questsDone;
  $('dsBest').textContent = stats.bestBy[mode] || score;
  const box = $('done'),
    m = $('doneMedal');
  m.className = 'medal ' + (['gold', 'silver', 'bronze'][mi] || 'plain');
  m.setAttribute('aria-label', medal ? medal[0] : 'Ohne Auszeichnung');
  box.classList.toggle('record', !!record);
  let missed = false;
  if (mode === 'camp' && camp) {
    const st = stageNow(),
      ok2 = campHit || goalHave(st.goal) >= st.goal[2];
    $('doneTitle').textContent = ok2 ? 'Etappe geschafft' : 'Ziel verfehlt';
    if (!ok2) {
      // ein verfehltes Ziel sieht nicht wie ein Erfolg aus: stille Plakette ohne Stern, kein Glanz
      m.className = 'medal missed';
      m.setAttribute('aria-label', 'Ziel verfehlt');
    }
    missed = !ok2;
    $('doneText').hidden = true; // Ziel und Stand stehen in der Etappen-Zeile
  }
  box.classList.toggle('missed', missed);
  $('otherMode').textContent = 'Reisekarte';
  $('coach').hidden = true;
  {
    const failed = mode === 'camp' && camp && !(campHit || goalHave(stageNow().goal) >= stageNow().goal[2]);
    const journeyDone = !failed && mode === 'camp' && !nextStage();
    $('again').textContent = failed
      ? 'Noch einmal'
      : journeyDone
        ? 'Die Reise vollenden'
        : nextStage() && mode !== 'zen'
          ? 'Weiterreisen'
          : 'Neue Insel';
    $('again').dataset.go = failed || mode === 'zen' ? '' : journeyDone ? 'finale' : nextStage() ? 'next' : '';
  }
  clearInterval(countTimer);
  const out = $('doneScore'),
    tray = box.closest('.tray');
  box.classList.remove('anim', 'skip');
  tray.classList.remove('ending');
  if (!animate || RM) {
    renderActs(0);
    out.textContent = score;
    return;
  }
  /* Abschluss in drei Takten: erst gehört der Blick der Insel, dann steigt die Karte auf (Auszeichnung, Punkte),
     danach erzählen die Zeilen nacheinander von Etappe, Entdeckungen und Meilensteinen. Ein Tipp auf die Karte überspringt alles. */
  const BEAT = 1.1,
    dur = Math.min(1400, 500 + score * 1.2),
    rowsAt = BEAT + 0.45 + dur / 1000 + 0.25;
  renderActs(rowsAt);
  [...$('acts').children].forEach((row, k) => sfxStep(k, parseFloat(row.style.getPropertyValue('--d')) + 0.15));
  box.style.setProperty('--b', BEAT + 's');
  void box.offsetWidth;
  box.classList.add('anim');
  tray.classList.add('ending');
  const t0 = performance.now() + BEAT * 1000 + 450;
  out.textContent = '0';
  countTimer = setInterval(() => {
    const k = box.classList.contains('skip') ? 1 : Math.min(1, (performance.now() - t0) / dur);
    if (k < 0) return;
    out.textContent = Math.round(score * (1 - Math.pow(1 - k, 3)));
    if (k >= 1) {
      clearInterval(countTimer);
      out.classList.remove('bump');
      void out.offsetWidth;
      out.classList.add('bump');
    }
  }, 33);
  /* Statt Konfetti: über der fertigen Insel steigen ein paar warme Lichter in den Abendhimmel */
  const layer = $('cheers'),
    n = RM || missed ? 0 : medal || record ? 14 : 8; // Lichter steigen nur, wenn es etwas zu feiern gibt
  for (let k = 0; k < n; k++) {
    const p = document.createElement('i'),
      sz = 4 + Math.random() * 4;
    p.className = 'glim';
    p.style.left = 18 + Math.random() * 64 + '%';
    p.style.top = 22 + Math.random() * 18 + '%';
    p.style.width = p.style.height = sz + 'px';
    p.style.setProperty('--t', BEAT + 0.4 + Math.random() * 2.6 + 's');
    p.style.setProperty('--s', 4 + Math.random() * 2.5 + 's');
    p.style.setProperty('--x', Math.random() * 60 - 30 + 'px');
    layer.append(p);
    setTimeout(() => p.remove(), 9500 + BEAT * 1000);
  }
}
// ein Tipp auf die Abschlusskarte zeigt sofort alles
$('done').addEventListener('click', e => {
  if (!e.target.closest('button')) $('done').classList.add('skip');
});
function hud() {
  const S = seasonAt(over ? placed - 1 : placed);
  const sc = $('score');
  const zen = mode === 'zen',
    shown = zen ? tiles.length : score;
  if (sc.textContent !== String(shown)) {
    sc.textContent = shown;
    sc.classList.remove('bump');
    void sc.offsetWidth;
    sc.classList.add('bump');
  }
  $('scoreLbl').textContent = zen ? 'Kacheln' : 'Punkte';
  $('left').textContent = zen ? '∞' : Math.max(0, remaining);
  dialP = zen ? [0.02, 0.38, 0.72, 1][zenDay] : Math.max(dialP, over ? 1 : placed / Math.max(1, placed + remaining));
  document.body.dataset.mode = mode;
  $('zenBar').hidden = !zen;
  $('zenDay').textContent = ZEN_DAY[zenDay];
  $('zenDay').setAttribute('aria-label', 'Tageszeit: ' + ZEN_DAY[zenDay] + '. Tippen wechselt sie.');
  for (const k of ORDER) $('zt-' + k).setAttribute('aria-pressed', String(zen && queue[0] && queue[0].type === k));
  $('zt-wueste').hidden = !desertOpen();
  $('zt-fluss').hidden = !riverOpen();
  const sd = $('sunDot');
  sd.setAttribute('cx', (60 - 50 * Math.cos(Math.PI * dialP)).toFixed(1));
  sd.setAttribute('cy', (58 - 50 * Math.sin(Math.PI * dialP)).toFixed(1));
  sd.setAttribute('fill', dayOf(dialP) > 0.6 ? '#F28C4B' : '#FFD15C'); // zum Abend hin wird die Sonne orange, wie auf der Insel
  // Stürmische Insel: eine Sturmwolke auf dem Bogen zeigt, wann der nächste Sturm kommt, und die bedrohte Kachel wird markiert
  markStorm();
  const sp = mode === 'storm' && !over ? (placed + stormIn()) / Math.max(1, placed + remaining) : 2;
  $('stormDot').setAttribute('visibility', sp <= 1 ? 'visible' : 'hidden');
  if (sp <= 1)
    $('stormDot').setAttribute(
      'transform',
      `translate(${(60 - 50 * Math.cos(Math.PI * sp)).toFixed(1)} ${(58 - 50 * Math.sin(Math.PI * sp)).toFixed(1)})`
    );
  $('play').hidden = over;
  $('done').hidden = !over;
  if (over) $('hint').hidden = true;
  if (queue[0]) {
    $('curName').textContent = TYPES[queue[0].type].name;
    $('curRule').textContent =
      mode === 'zen'
        ? 'Frei bauen, ohne Wertung'
        : TYPES[queue[0].type].rule +
          (S && S.type === queue[0].type ? ' · jetzt doppelt' : '') +
          (S && S.key === 'winter' && queue[0].type !== 'wasser' ? ' · +5 je Eisfläche' : '');
    $('curReact').hidden = !!queue[0].opt;
    $('curReact').textContent =
      '✦ neben ' +
      REACT[queue[0].type]
        .filter(R => !R.rare && can(R))
        .map(R => TYPES[R.near].name)
        .join(' · ');
  }
  const chip = it => {
    const c = document.createElement('span');
    c.className = 'chip';
    const d = document.createElement('i');
    d.style.background = TYPES[it.type].dot;
    c.append(d, TYPES[it.type].name);
    return c;
  };
  $('after').hidden = over || queue.length < 2 || zen;
  if (queue[1]) $('swapChip').replaceChildren(chip(queue[1]));
  $('next').hidden = queue.length < 3;
  if (queue[2]) $('afterList').replaceChildren(chip(queue[2]));
  $('undo').hidden = !lastMove || demo;
  if (S !== shownSeason) {
    shownSeason = S;
    setSeason(S);
    if (S && !demo && !over && placed > 0 && placed !== toastAt) {
      toastAt = placed;
      celebrate(S.name + ' beginnt', S.note, 350, 'Jahreszeit', S.glyph);
    }
  }
  const tag = document.createElement('button');
  tag.type = 'button';
  tag.className = 'tag';
  tag.title = 'Spielart erklären';
  tag.textContent =
    mode === 'camp' && camp
      ? (st =>
          `${stageSky(st)[0]} ${goalText(st.goal)} · ${campHit ? '✓' : Math.min(goalHave(st.goal), st.goal[2]) + '/' + st.goal[2]}` +
          (campHit ? campBest() : ''))(stageNow())
      : mode === 'daily'
        ? `Insel des Tages · ${dailyRule(runBase).short}`
        : mode === 'storm'
          ? `≋ Sturm in ${stormIn()} ${stormIn() === 1 ? 'Zug' : 'Zügen'}` + (stormAt ? '' : ' · alles geschützt')
          : S
            ? `${S.glyph} ${S.name} · ${TYPES[S.type].name} ×2 · noch ${SLEN - (placed % SLEN)}`
            : cfg().name;
  const rule = gameRule();
  tag.addEventListener('click', () =>
    showInfo(
      cfg().name,
      mode === 'camp' && camp ? goalHelp(stageNow().goal) : cfg().hint || cfg().info + '. ' + HINT,
      rule
        ? [
            rule.night ? 'Diese Insel spielt bei Nacht.' : S ? `Hier ist ${S.name}: ${S.note}.` : '',
            rule.more ? `${TYPES[rule.more].name} kommt häufiger.` : ''
          ]
            .filter(Boolean)
            .join(' ')
        : S
          ? `Jetzt ist ${S.name}: ${S.note}. Noch ${SLEN - (placed % SLEN)} ${SLEN - (placed % SLEN) === 1 ? 'Kachel' : 'Kacheln'} bis zur nächsten Jahreszeit.`
          : ''
    )
  );
  $('quests').replaceChildren(
    ...(mode !== 'free' && !over && !demo ? [tag] : []),
    ...(over
      ? []
      : quests.map((qu, qi) => {
          const d = document.createElement('button'),
            t = document.createElement('span');
          d.type = 'button';
          d.className = 'quest' + (fresh.delete(qi) ? ' fresh' : '');
          t.textContent = '★ ' + qu.text;
          const pic =
            qu.kind === 'score' || questBadge(qu)
              ? Object.assign(document.createElement('span'), { className: 'qBadge', textContent: questBadge(qu) || qu.n })
              : thumb(qu.kind, qu.type)
                ? Object.assign(document.createElement('img'), { className: 'qImg', src: thumb(qu.kind, qu.type), alt: '' })
                : null;
          const col = document.createElement('span'),
            sh = document.createElement('span');
          col.className = 'qBody';
          t.className = 'qLong';
          sh.className = 'qShort';
          sh.textContent =
            qu.kind === 'area'
              ? `${TYPES[qu.type].name}-Gebiet ${qu.n}`
              : qu.kind === 'count'
                ? `${qu.n}× ${TYPES[qu.type].name}`
                : qu.kind === 'score'
                  ? 'Punkte im Zug'
                  : qu.kind === 'fill'
                    ? qu.n === 6
                      ? 'Lücke schließen'
                      : qu.n + ' Nachbarn'
                    : questBadge(qu)
                      ? QUEST_EXTRA.find(X => X.kind === qu.kind).short
                      : `Dorf, ${qu.n} Arten`;
          d.setAttribute('aria-label', 'Auftrag: ' + qu.text);
          col.append(t, sh);
          if (pic) d.append(pic);
          d.append(col);
          d.setAttribute('aria-haspopup', 'dialog');
          d.title = 'Auftrag erklären';
          d.addEventListener('click', () => showQuest(qu));
          if (qu.kind === 'area' || qu.kind === 'count') {
            if (qu.n <= 8) {
              const row = document.createElement('div');
              row.className = 'pips';
              for (let k = 0; k < qu.n; k++) {
                const pip = document.createElement('i');
                if (k < qu.p) pip.className = 'on';
                row.append(pip);
              }
              col.append(row);
            } else {
              const b = document.createElement('b');
              b.textContent = Math.min(qu.p, qu.n) + '/' + qu.n;
              col.append(b);
            }
          }
          return d;
        }))
  );
  layoutView();
}
