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
function renderTrip(from, animate) {
  const n = foundCount(),
    news = gameFinds.map(id => RBY[id]).filter(Boolean),
    fill = $('tripFill'),
    end = (n / JR().length) * 100,
    begin = ((n - news.length) / JR().length) * 100;
  $('tripText').textContent = `Entdeckungen: ${n}` + (news.length ? ` · neu: ${news.map(R => R.name).join(', ')}` : ' · zur Reisekarte');
  $('tripStep').textContent = n;
  fill.style.transition = 'none';
  fill.style.width = (animate && !RM ? begin : end) + '%';
  if (animate && !RM)
    setTimeout(() => {
      fill.style.transition = 'width 1.4s cubic-bezier(.2,.8,.2,1)';
      fill.style.width = end + '%';
    }, 1900);
  if (animate && news.length) setTimeout(() => showFinds(news), RM ? 600 : 3400);
}
/* Die Reisekarte: die Inselkette als schwebender Pfad aus echten Kacheln, in 3D gerendert. Sichtbar sind nur erreichte Inseln und die nächste als nacktes Land; alles dahinter liegt noch im Dunst. */
let tripMap = { key: '', url: '', isles: [], home: [0, 0] },
  jrArmed = 0;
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
  if (n) startStage(n.type, n.i);
  else if (demo) endIntro('free');
  else {
    $('journal').hidden = true;
    newGame('free');
  }
}
const renderJourney = plainly(function renderJourney() {
  const shown = DEST.filter((d, i) => reached(d.type) || i === 0 || reached(DEST[i - 1].type)); // erreichte Inseln und die nächste
  const id = REACTIONS.map(R => (isFound(R) ? 1 : 0)).join('') + '|' + shown.map(d => (reached(d.type) ? 1 : 0)).join('');
  if (tripMap.key === id && tripMap.url) return tripMap;
  if (!pv || !thumbWorld) return tripMap;
  const W = small ? 2600 : 3600,
    H = small ? 650 : 900,
    cv = pv.r.domElement,
    keepPR = pv.r.getPixelRatio(),
    keepSize = pv.r.getSize(new THREE.Vector2()),
    keepPos = pv.cam.position.clone(),
    keepAspect = pv.cam.aspect;
  let isles = [],
    home = [0, 0, 0];
  try {
    clearWorld(thumbWorld);
    // Plätze der Kacheln einer Insel: Mitte, innerer Ring, dann einige des äußeren Rings für Inseln mit mehr Entdeckungen
    const local = [
        pos(0, 0),
        pos(1, 0),
        pos(0, 1),
        pos(1, -1),
        pos(-1, 1),
        pos(-1, 0),
        pos(0, -1),
        pos(2, -1),
        pos(-2, 1),
        pos(1, 1),
        pos(-1, -1)
      ],
      step = 5.9;
    const isle = k => [k ? k * step : 1.6, Math.sin(k * 1.25 + 0.6) * 1.9, Math.cos(k * 1.9) * 0.45]; // x, z, Höhe
    const h0 = isle(0),
      xs = [h0[0]].concat(shown.map((d, gi) => isle(gi + 1)[0])),
      x0 = Math.min(...xs) - 2,
      x1 = Math.max(Math.max(...xs) + 3, x0 + 27),
      mx = (x0 + x1) / 2;
    const put = (x, z, y, make) => {
      // baut eine Kachel und hebt sie auf ihre Flughöhe
      const starts = thumbWorld.pools.map(p => p.im.count);
      make();
      thumbWorld.pools.forEach((p, n) => {
        const arr = p.im.instanceMatrix.array;
        for (let k = starts[n]; k < p.im.count; k++) arr[k * 16 + 13] += y;
      });
      CUR.g.position.y += y;
      CUR.wg.position.y += y;
    };
    put(h0[0] - mx, h0[1], h0[2], () => buildTile(thumbWorld, { type: 'dorf', opt: 'home', seed: 99 }, h0[0] - mx, h0[1])); // hier beginnt die Reise
    home = [h0[0] - mx, h0[1], h0[2]];
    shown.forEach((d, gi) => {
      const [ix, iz, iy] = isle(gi + 1),
        list = REACTIONS.filter(R => R.isle === d.type),
        open = reached(d.type),
        n = list.length;
      const cx = local.slice(0, n).reduce((a, c) => a + c[0], 0) / n,
        cz = local.slice(0, n).reduce((a, c) => a + c[1], 0) / n;
      list.forEach((R, k) => {
        const [rx, rz] = turn(local[k][0] - cx, local[k][1] - cz, (gi * Math.PI) / 3),
          x = ix + rx - mx,
          z = iz + rz;
        put(x, z, iy, () => {
          if (open && isFound(R)) buildTile(thumbWorld, { type: R.type, opt: '#' + R.v, seed: 4711 + R.v * 131 + gi * 17 }, x, z);
          else {
            useWorld(thumbWorld);
            baseTile(R.type, x, z, rng(977 + R.v * 53 + gi));
          }
        });
      });
      isles.push([d.type, ix - mx, iz, iy]);
    });
    flush(thumbWorld);
    pv.w.root.visible = false;
    thumbWorld.root.visible = true;
    pv.r.setPixelRatio(1);
    pv.r.setSize(W, H, false);
    pv.cam.aspect = W / H;
    pv.cam.updateProjectionMatrix();
    const dist = ((x1 - x0) / 2 + 2) / ((Math.tan((pv.cam.fov * Math.PI) / 360) * W) / H);
    pv.cam.position.set(0.1, 0.56, 0.82).normalize().multiplyScalar(dist);
    pv.cam.lookAt(0, -0.75, 0);
    pv.cam.updateMatrixWorld();
    if (envMain) {
      waterMat.envMap = pv.env;
      winMat.envMap = pv.env;
    }
    pv.r.render(pv.s, pv.cam);
    const url = cv.toDataURL('image/png'),
      v = new THREE.Vector3(),
      proj = (x, y, z) => {
        v.set(x, y, z).project(pv.cam);
        return [(v.x * 0.5 + 0.5) * 100, (-v.y * 0.5 + 0.5) * 100];
      };
    tripMap = {
      key: id,
      url: typeof url === 'string' && url.length > 500 ? url : '',
      isles: isles.map(([t, x, z, y]) => [t].concat(proj(x, y + 1.7, z - 1.2))),
      home: proj(home[0], home[2] + 1.5, home[1])
    };
  } catch (e) {}
  thumbWorld.root.visible = false;
  pv.w.root.visible = true;
  clearWorld(thumbWorld);
  pv.r.setPixelRatio(keepPR);
  pv.r.setSize(keepSize.x, keepSize.y, false);
  pv.cam.aspect = keepAspect;
  pv.cam.updateProjectionMatrix();
  pv.cam.position.copy(keepPos);
  pv.cam.lookAt(0, 0.12, 0);
  pv.r.render(pv.s, pv.cam);
  if (envMain) {
    waterMat.envMap = envMain;
    winMat.envMap = envMain;
  }
  return tripMap;
});
/* Schirm 1: die Karte mit den Inseln und dem Knopf zum Weiterreisen */
function openJournal() {
  menu.hidden = true;
  $('settings').hidden = true;
  $('questInfo').hidden = true;
  $('journal').hidden = false;
  $('jrMapView').hidden = false;
  $('jrIsleView').hidden = true;
  $('jrBack').hidden = true;
  const seen = DEST.filter(d => reached(d.type)).length,
    n = foundCount();
  $('jrKicker').textContent = 'Diorama';
  $('jrTitle').textContent = 'Die Reise';
  $('jrCount').textContent = `${seen} ${seen === 1 ? 'Insel' : 'Inseln'} erreicht · ${n} ${n === 1 ? 'Entdeckung' : 'Entdeckungen'}`;
  $('jrNextText').textContent = nextText();
  $('jrGo').textContent = nextStage() || !arrived() ? 'Weiterreisen' : 'Freie Insel';
  const m = renderJourney();
  $('jrPanImg').hidden = !m.url;
  if (m.url) $('jrPanImg').src = m.url;
  const label = (cls, x, y, text, dot, onTap) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'jrIsle ' + cls;
    b.style.left = x + '%';
    b.style.top = y + '%';
    if (dot) b.style.setProperty('--dot', dot);
    b.textContent = text;
    b.addEventListener('click', onTap);
    return b;
  };
  const marks = [
    label('home' + (arrived() ? '' : ' next'), m.home[0], m.home[1], arrived() ? 'Ankunft ✓' : 'Ankunft', '#E9C46A', () =>
      confirmGo(() => startTut())
    )
  ];
  const nx = nextStage();
  for (const [t, x, y] of m.isles || []) {
    const d = destOf(t),
      open = reached(t),
      dots = [0, 1, 2].map(k => (campDone(t, k) ? '●' : '○')).join('');
    marks.push(
      label(
        (open ? '' : 'shut') + (nx && nx.type === t && arrived() ? ' next' : ''),
        x,
        y,
        open ? `${d.name} ${dots}` : t === 'wueste' ? '? ? ?' : d.name,
        TYPES[t].dot,
        () => openIsle(t)
      )
    );
    marks[marks.length - 1].dataset.short = open
      ? `${d.name.replace('insel', '')} ${dots}`
      : t === 'wueste'
        ? '? ? ?'
        : d.name.replace('insel', '');
  }
  $('jrSpots').replaceChildren(...marks);
  $('jrClose').focus();
  // Schilder, die sich überdecken, rücken eine Zeile nach oben
  const declutter = () => {
    const els = [...$('jrSpots').children].sort((p, q) => parseFloat(p.style.left) - parseFloat(q.style.left)),
      box = $('jrPan').getBoundingClientRect();
    const hits = (el, i) => {
      const r = el.getBoundingClientRect();
      return (
        r.top < box.top + 2 ||
        els.slice(0, i).some(o => {
          const p = o.getBoundingClientRect();
          return p.right > r.left - 3 && p.left < r.right + 3 && p.bottom > r.top - 2 && p.top < r.bottom + 2;
        })
      );
    };
    const lay = () => {
      els.forEach(el => {
        el.style.marginTop = '';
      });
      let bad = 0;
      els.forEach((el, i) => {
        const h = el.getBoundingClientRect().height + 4;
        if (!h || !hits(el, i)) return;
        for (const m of [-h, h, -2 * h, 2 * h]) {
          el.style.marginTop = m + 'px';
          if (!hits(el, i)) return;
        }
        el.style.marginTop = '';
        bad++;
      });
      return bad;
    };
    els.forEach(el => {
      if (el.dataset.full) el.textContent = el.dataset.full;
    });
    if (lay() || els.some(el => el.style.marginTop)) {
      els.forEach(el => {
        if (el.dataset.short) {
          el.dataset.full = el.dataset.full || el.textContent;
          el.textContent = el.dataset.short;
        }
      });
      lay();
    }
  };
  requestAnimationFrame(declutter);
  setTimeout(declutter, 300);
  const pan = $('jrPan'),
    cur = [...$('jrSpots').children].find(el => el.classList.contains('next')) || $('jrSpots').lastElementChild;
  setTimeout(() => {
    if (cur && pan.scrollTo) pan.scrollTo({ left: cur.offsetLeft - pan.clientWidth / 2, behavior: 'auto' });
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
      b.addEventListener('click', () => confirmGo(() => startStage(type, k)));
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
    ? R.text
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
$('trip').addEventListener('click', openJournal);
