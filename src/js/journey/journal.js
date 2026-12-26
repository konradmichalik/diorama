/* ---------- Reisetagebuch: Entdeckungen entstehen beim Bauen, das Tagebuch zeigt sie als Reise von Kachel zu Kachel ---------- */
const findImg = (t, i) => thumb('var', t + '#' + i);
const isFound = R => !!(stats.found && stats.found[R.id]);
const JR = () => REACTIONS; // das Tagebuch zeigt immer alle Stationen: das sandfarbene Inselchen am Ende deutet die Landschaft an, die erst mit Level 4 kommt
const foundCount = () => JR().filter(isFound).length;
const recipe = R =>
  R.rare
    ? isFound(R)
      ? R.how
      : R.special
        ? 'Besondere Entdeckung'
        : 'Seltene Entdeckung'
    : `${TYPES[R.type].name} neben ${TYPES[R.near].name}`;
/* Die Abschlusskarte erzählt in ruhigen Zeilen nacheinander, was die Insel gebracht hat: Etappe, Entdeckungen, Meilensteine.
   Jede Zeile bekommt ihren Einsatz als --d; ohne Animation stehen alle sofort da. */
function actRow(kind, glyph, title, note, at) {
  const tap = kind === 'stage' || kind === 'finds', // nur diese beiden Zeilen führen irgendwohin
    row = document.createElement(tap ? 'button' : 'div'),
    ico = document.createElement('i'),
    main = document.createElement('span'),
    b = document.createElement('b'),
    sm = document.createElement('small');
  row.className = 'act';
  row.dataset.act = kind;
  if (tap) row.type = 'button';
  row.style.setProperty('--d', at.toFixed(2) + 's');
  ico.className = 'actIco';
  ico.textContent = glyph;
  ico.setAttribute('aria-hidden', 'true');
  main.className = 'actMain';
  b.textContent = title;
  sm.textContent = note;
  main.append(b, sm);
  row.append(ico, main);
  return row;
}
function renderActs(start) {
  const box = $('acts'),
    rows = [],
    STEP = 0.6;
  let at = start;
  if (mode === 'camp' && camp) {
    const st = stageNow(),
      have = Math.min(goalHave(st.goal), 99999),
      ok = campHit || have >= st.goal[2],
      row = actRow(
        'stage',
        ok ? '★' : '☆',
        `${destOf(camp.type).name} · Etappe ${camp.i + 1} ${ok ? 'geschafft' : 'verfehlt'}`,
        `${goalText(st.goal)} · erreicht: ${have}` + (ok ? (campNews ? ' · ' + campNews : '') : ' · noch einmal oder andere Etappe'),
        at
      ),
      pips = document.createElement('span');
    pips.className = 'actPips';
    pips.setAttribute('aria-label', `${[0, 1, 2].filter(k => campDone(camp.type, k)).length} von 3 Etappen dieser Insel`);
    for (let k = 0; k < 3; k++) {
      const p = document.createElement('i');
      if (campDone(camp.type, k)) p.className = k === camp.i && ok ? 'on now' : 'on';
      pips.append(p);
    }
    row.append(pips);
    row.classList.toggle('miss', !ok);
    rows.push(row);
    at += STEP;
  }
  if (mode !== 'zen') {
    const n = foundCount(),
      all = JR().length,
      news = gameFinds.map(id => RBY[id]).filter(Boolean),
      row = actRow(
        'finds',
        '✦',
        news.length ? (news.length === 1 ? `Neue Entdeckung: ${news[0].name}` : `${news.length} neue Entdeckungen`) : 'Entdeckungen',
        `${n} von ${all} gefunden` + (news.length ? '' : ' · zur Reisekarte'),
        at
      ),
      bar = document.createElement('span'),
      fill = document.createElement('i');
    if (news.length) {
      const pics = document.createElement('span'),
        MAX = 6;
      pics.className = 'actPics';
      news.slice(0, news.length > MAX ? MAX - 1 : MAX).forEach((R, k) => {
        const img = document.createElement('img'),
          src = findImg(R.type, R.v);
        img.alt = R.name;
        img.title = R.name;
        img.style.setProperty('--i', k);
        if (src) img.src = src;
        pics.append(img);
      });
      if (news.length > MAX) {
        const more = document.createElement('em');
        more.textContent = '+' + (news.length - MAX + 1);
        more.style.setProperty('--i', MAX - 1);
        pics.append(more);
      }
      row.append(pics);
    }
    bar.className = 'actBar';
    fill.style.setProperty('--from', ((n - news.length) / all) * 100 + '%');
    fill.style.setProperty('--to', (n / all) * 100 + '%');
    bar.append(fill);
    row.append(bar);
    row.news = news;
    rows.push(row);
    at += STEP + (news.length ? 0.35 : 0);
  }
  if (gameMeet) {
    rows.push(
      actRow(
        'meet',
        '❖',
        `Begegnung: ${gameMeet.name}`,
        `${meetCount()} von ${Object.keys(ENCOUNTERS).length} Begegnungen` + (gameMeet.bonus ? ` · +${gameMeet.bonus} Punkte` : ''),
        at
      )
    );
    at += STEP;
  }
  if (gameMiles.length) {
    const row = actRow(
      'miles',
      '◆',
      gameMiles.length === 1 ? 'Medaille errungen' : `${gameMiles.length} Medaillen errungen`,
      gameMiles.map(m => `${m.name} (${m.tier})`).join(' · '),
      at
    );
    row.firstElementChild.innerHTML = medalSvg(gameMiles[0].id, gameMiles[0].level); // die Medaille selbst statt eines Zeichens
    row.firstElementChild.className = 'actIco actMedal';
    rows.push(row);
    at += STEP;
  }
  box.replaceChildren(...rows);
  box.hidden = !rows.length;
  return at;
}
$('acts').addEventListener('click', e => {
  const row = e.target.closest('.act');
  if (!row || row.tagName !== 'BUTTON') return;
  if (row.dataset.act === 'finds' && row.news && row.news.length) showFinds(row.news);
  else openJournal();
});
let jrArmed = 0;
const stagesDone = () => DEST.reduce((a, d) => a + [0, 1, 2].filter(k => campDone(d.type, k)).length, 0);
function nextStage() {
  for (const d of DEST) {
    if (!reached(d.type)) break;
    for (let k = 0; k < 3; k++) if (!campDone(d.type, k)) return { type: d.type, i: k };
  }
  return null;
}
const arrived = () => !!(stats.tut || stats.games > 0); // die Ankunft gilt als erledigt, sobald irgendeine Insel gebaut ist
function nextText() {
  if (!arrived()) return 'Ankunft · die ersten Schritte';
  const n = nextStage();
  if (!n) return 'Alle Etappen geschafft · freie Insel';
  const st = STAGES[n.type][n.i],
    sky = stageSky(st);
  return `${destOf(n.type).name} · Etappe ${n.i + 1} · ${sky[0]} ${sky[1]}`;
}
function goNext() {
  $('journal').hidden = true;
  if (!arrived()) return startTut();
  const n = nextStage();
  if (n) voyage(n.type, n.i);
  else if (demo) endIntro('free');
  else {
    $('journal').hidden = true;
    newGame('free');
  }
}
/* Die Reise als Route: ein gewundener Weg von Insel zu Insel, gezeichnet mit den flachen Miniaturen der Ladeanimation.
   Je Insel drei Etappensteine, die nächste Etappe mit ihrem Ziel, dazu die Wegpunkte, an denen etwas Neues dazukommt. */
function stageGifts(type, k) {
  const out = [];
  if (k === 0 && type === 'wasser') out.push(['≈', 'Neue Kachel: Fluss']);
  const X = k === 2 && QUEST_EXTRA.find(x => x.isle === type);
  if (X) out.push(['★', 'Auftragsart: ' + X.name]);
  return out;
}
/* Was die Reisekarte beim letzten Öffnen schon zeigte: neu geschaffte Etappen werden beim nächsten Öffnen in Szene gesetzt */
const jrKeys = () => DEST.flatMap(d => [0, 1, 2].filter(i => campDone(d.type, i)).map(i => d.type + i));
let jrShown = null;
function openJournal() {
  const before = jrShown || new Set(jrKeys()),
    freshKeys = jrKeys().filter(k => !before.has(k)),
    fresh = freshKeys.length > 0 && !RM;
  jrShown = new Set(jrKeys());
  menu.hidden = true;
  $('settings').hidden = true;
  $('questInfo').hidden = true;
  $('journal').hidden = false;
  $('jrMapView').hidden = false;
  $('jrIsleView').hidden = true;
  $('jrBack').hidden = true;
  const seen = DEST.filter(d => reached(d.type)).length,
    n = foundCount(),
    nx = arrived() ? nextStage() : null,
    el = (tag, cls, text) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text !== undefined) e.textContent = text;
      return e;
    };
  $('jrKicker').textContent = 'insularium';
  $('jrTitle').textContent = 'Die Reise';
  $('jrCount').textContent =
    `${seen} von ${DEST.length} Inseln erreicht · ${stagesDone()} von ${DEST.length * 3} Etappen · ${n} ${n === 1 ? 'Entdeckung' : 'Entdeckungen'}`;
  $('jrNextText').textContent = nextText();
  $('jrGo').textContent = nextStage() || !arrived() ? 'Weiterreisen' : 'Freie Insel';
  // eine Station der Route: Miniatur links oder rechts versetzt, daneben Name, Etappensteine und Wegpunkte
  const stop = (k, cls, art, onTap, fill) => {
    const row = el(onTap ? 'button' : 'div', 'rtStop ' + cls + (k % 2 ? ' odd' : '')),
      pic = el('span', 'rtArt'),
      body = el('span', 'rtBody');
    if (onTap) {
      row.type = 'button';
      row.addEventListener('click', onTap);
    }
    pic.innerHTML = art;
    fill(body, pic);
    row.append(pic, body);
    return row;
  };
  const rows = [
    stop(
      0,
      'done' + (arrived() ? '' : ' here'),
      miniHome(),
      () => confirmGo(() => startTut()),
      (body, pic) => {
        body.append(
          el('b', 'rtName', 'Ankunft'),
          el('small', 'rtNote', arrived() ? 'Die erste Insel ist gebaut.' : 'Hier beginnt die Reise: die erste Insel.')
        );
        if (!arrived()) pic.insertAdjacentHTML('beforeend', miniBalloon());
      }
    )
  ];
  DEST.forEach((d, i) => {
    const t = d.type,
      open = reached(t),
      full = campDone(t, 2),
      here = !!nx && nx.type === t,
      secret = !open && t === 'wueste';
    rows.push(
      stop(
        i + 1,
        (open ? (full ? 'done' : 'open') : 'shut') + (here ? ' here' : ''),
        miniIsle(t, !open),
        () => openIsle(t),
        (body, pic) => {
          if (here) pic.insertAdjacentHTML('beforeend', miniBalloon());
          const head = el('span', 'rtHead'),
            pips = el('span', 'rtPips');
          [0, 1, 2].forEach(k => {
            const st = STAGES[t][k],
              pip = el(
                'i',
                (campDone(t, k) ? 'on' : here && nx.i === k ? 'now' : '') + (freshKeys.includes(t + k) ? ' fresh' : ''),
                open ? stageSky(st)[0] : ''
              );
            pips.append(pip);
          });
          pips.setAttribute('aria-label', `${[0, 1, 2].filter(k => campDone(t, k)).length} von 3 Etappen geschafft`);
          head.append(el('b', 'rtName', secret ? '? ? ?' : d.name), pips);
          body.append(head);
          if (!open) {
            // nur die nächste verschlossene Insel sagt, wie man sie erreicht; alles dahinter liegt im Dunst
            if (reached(DEST[i - 1].type)) body.append(el('small', 'rtNote', `Öffnet sich mit der ersten Etappe der ${DEST[i - 1].name}.`));
            return;
          }
          if (here) {
            const st = STAGES[t][nx.i],
              sky = stageSky(st);
            body.append(el('small', 'rtGoal', `Etappe ${nx.i + 1} · ${sky[1]} · ${goalText(st.goal)}`));
          }
          const all = JR().filter(R => R.isle === t),
            got = all.filter(isFound).length;
          body.append(el('small', 'rtNote', `${got} von ${all.length} Entdeckungen`));
          // Wegpunkte: was die Etappen dieser Insel freischalten
          const tags = el('span', 'rtTags');
          [0, 1, 2].forEach(k => {
            for (const [glyph, text] of stageGifts(t, k)) {
              const tag = el('span', 'rtTag' + (campDone(t, k) ? ' on' : ''));
              tag.append(el('i', '', glyph), document.createTextNode(text));
              tag.title = campDone(t, k) ? 'Freigeschaltet' : `Kommt mit Etappe ${k + 1}`;
              tags.append(tag);
            }
          });
          body.append(tags);
        }
      )
    );
  });
  // der Weg zwischen den Stationen: gegangen in Gold, vor einem liegend gestrichelt und blass
  rows.forEach((row, k) => {
    if (k === rows.length - 1) return;
    const walked = arrived() && reached(DEST[k].type);
    row.insertAdjacentHTML('beforeend', miniPath(k % 2 === 1, walked));
  });
  if (DEST.every(d => [0, 1, 2].every(i => campDone(d.type, i)))) {
    // die ganze Reise ist geschafft: der Abschluss lässt sich noch einmal ansehen
    const end = document.createElement('button');
    end.type = 'button';
    end.className = 'jrFinale';
    end.textContent = 'Das insularium ansehen';
    end.addEventListener('click', () => {
      $('journal').hidden = true;
      openFinale();
    });
    rows.push(end);
  }
  $('jrRoute').replaceChildren(...rows);
  $('jrClose').focus({ preventScroll: true });
  const cur = rows.find(r => r.classList.contains('here')),
    box = $('journal');
  // die Karte blendet weich ein, statt aufzuplatzen
  box.classList.remove('in');
  void box.offsetWidth;
  box.classList.add('in');
  const was = fresh ? rows[1 + DEST.findIndex(d => d.type === freshKeys[freshKeys.length - 1].slice(0, -1))] : null;
  setTimeout(() => {
    if (!cur || !cur.scrollIntoView) return;
    if (!fresh || !was) {
      cur.scrollIntoView({ block: 'center', behavior: 'auto' });
      return;
    }
    /* Eine Etappe ist neu geschafft: die Karte zeigt erst die Insel, auf der das geschah, ihr Etappenstein leuchtet auf,
       dann zieht der Ballon zur nächsten Station und die Karte folgt ihm. */
    was.scrollIntoView({ block: 'center', behavior: 'auto' });
    const bal = cur.querySelector('.rtBalloon'),
      a = was.querySelector('.rtArt').getBoundingClientRect(),
      b = cur.querySelector('.rtArt').getBoundingClientRect();
    if (bal) {
      bal.style.setProperty('--dx', Math.round(a.left + a.width / 2 - (b.left + b.width / 2)) + 'px');
      bal.style.setProperty('--dy', Math.round(a.top - b.top) + 'px');
      bal.classList.add(was === cur ? 'hop' : 'fly');
    }
    if (was !== cur) setTimeout(() => cur.scrollIntoView({ block: 'center', behavior: 'smooth' }), 1100);
    sfxTrip();
  }, 40);
}
function confirmGo(go) {
  // eine laufende Insel nicht ohne Nachfrage verwerfen
  if (placed > 0 && !over && !demo && performance.now() - jrArmed > 3500) {
    jrArmed = performance.now();
    $('jrMsg').textContent = 'Die laufende Insel wird dabei verworfen. Noch einmal tippen zum Bestätigen.';
    return;
  }
  jrArmed = 0;
  $('jrMsg').textContent = '';
  go();
}
/* Schirm 2: eine Insel mit ihren drei Etappen und ihren Entdeckungen */
function openIsle(type) {
  const d = destOf(type),
    open = reached(type),
    all = REACTIONS.filter(R => R.isle === type),
    have = all.filter(isFound).length,
    i = DEST.indexOf(d);
  $('jrMapView').hidden = true;
  $('jrIsleView').hidden = false;
  $('jrBack').hidden = false;
  $('jrMsg').textContent = '';
  $('jrKicker').textContent = 'Die Reise';
  $('jrTitle').textContent = open || type !== 'wueste' ? d.name : 'Eine siebte Landschaft';
  $('jrCount').textContent = open
    ? `${have} von ${all.length} Entdeckungen`
    : `Noch nicht erreicht. Schaffe zuerst Etappe 1 der ${DEST[i - 1].name}.`;
  $('journal').style.setProperty('--dot', TYPES[type].dot);
  $('jrStages').replaceChildren(
    ...STAGES[type].map((st, k) => {
      const b = document.createElement('button'),
        sky = stageSky(st),
        done = campDone(type, k),
        free = open && (k === 0 || campDone(type, k - 1));
      b.type = 'button';
      b.className = 'jrStage' + (done ? ' done' : free ? ' free' : ' shut');
      b.disabled = !free && !done;
      const top = document.createElement('span'),
        txt = document.createElement('b'),
        foot = document.createElement('small');
      top.textContent = `${sky[0]} Etappe ${k + 1} · ${sky[1]}`;
      txt.textContent = open ? goalText(st.goal) : '…';
      foot.textContent = done ? '✓ geschafft' : free ? 'Spielen' : !open ? 'verschlossen' : `nach Etappe ${k}`;
      b.append(top, txt, foot);
      b.addEventListener('click', () => confirmGo(() => voyage(type, k)));
      return b;
    })
  );
  $('jrGridWrap').hidden = !open;
  if (open) {
    $('jrGrid').replaceChildren(
      ...all.map(R => {
        const b = document.createElement('button'),
          found = isFound(R),
          shut = !can(R);
        b.type = 'button';
        b.className = 'jrFind' + (found ? ' found' : shut ? ' shut' : '');
        if (found) {
          const img = document.createElement('img'),
            src = findImg(R.type, R.v);
          img.alt = '';
          if (src) img.src = src;
          b.append(img);
        } else {
          const q = document.createElement('i');
          q.textContent = shut ? '·' : R.special ? '☾' : R.rare ? '✦' : '?';
          b.append(q);
        }
        const cap = document.createElement('span');
        cap.textContent = found ? R.name : shut ? 'verschlossen' : R.special ? 'besonders' : R.rare ? 'selten' : 'unentdeckt';
        b.append(cap);
        b.setAttribute('aria-label', (found ? R.name : 'Unentdeckt') + (R.special ? ', besonders' : R.rare ? ', selten' : ''));
        b.addEventListener('click', () => pickFind(R));
        b.dataset.id = R.id;
        return b;
      })
    );
    pickFind(all.find(R => !isFound(R) && can(R)) || all[0]);
  }
  $('journal').querySelector('.jrScroll').scrollTop = 0;
}
function pickFind(R) {
  const found = isFound(R),
    shut = !can(R),
    rc = $('jrRecipe');
  [...$('jrGrid').children].forEach(el => el.setAttribute('aria-current', String(el.dataset.id === R.id)));
  rc.replaceChildren();
  if (shut) rc.append(`Öffnet sich mit Etappe ${R.special ? 2 : 1}`);
  else if (R.rare) rc.append((R.special ? '☾ ' : '✦ ') + (found ? R.how : R.special ? 'Besondere Entdeckung' : 'Seltene Entdeckung'));
  else
    for (const [t, sep] of [
      [R.type, ' neben '],
      [R.near, '']
    ]) {
      const d = document.createElement('i');
      d.style.background = TYPES[t].dot;
      rc.append(d, TYPES[t].name + sep);
    }
  $('jrStopName').textContent = found ? R.name : shut ? 'Noch verschlossen' : 'Noch unentdeckt';
  $('jrStopText').textContent = found
    ? R.text + (R.gift ? ' Schenkt einmal je Insel eine Kachel.' : '')
    : shut
      ? `Schaffe Etappe ${R.special ? 2 : 1} dieser Insel, dann kann diese Entdeckung entstehen.`
      : R.rare
        ? R.hint
        : `Leg ${TYPES[R.type].name} und ${TYPES[R.near].name} nebeneinander und sieh, was daraus wird.`;
  const img = $('jrStopImg'),
    src = found ? findImg(R.type, R.v) : '';
  img.hidden = !src;
  if (src) img.src = src;
}
function journeyLabel() {
  return 'Reisekarte';
}
$('jrBack').addEventListener('click', openJournal);
$('jrGo').addEventListener('click', () => confirmGo(goNext));
$('jrClose').addEventListener('click', () => {
  $('journal').hidden = true;
});
$('introJournal').addEventListener('click', openJournal);
$('openJournal').addEventListener('click', openJournal);
