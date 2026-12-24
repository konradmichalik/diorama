/* ---------- Debug-Panel: misst jedes Bild, zeigt den Verlauf und führt ein Protokoll zum Kopieren ---------- */
const DN = 180;
const dbg = {
  ft: new Float32Array(DN),
  js: new Float32Array(DN),
  i: 0,
  n: 0,
  win: [],
  winJs: 0,
  winT: 0,
  log: [],
  events: [],
  long: 0,
  start: performance.now(),
  tick: 0,
  calls: 0,
  tris: 0,
  gpu: ''
};
try {
  const gl = renderer.getContext(),
    ext = gl.getExtension('WEBGL_debug_renderer_info');
  dbg.gpu = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || '');
} catch (e) {}
const dbgTime = () => {
  const s = Math.round((performance.now() - dbg.start) / 1000);
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
};
function dbgEvent(text) {
  dbg.events.push(dbgTime() + '  ' + text);
  if (dbg.events.length > 40) dbg.events.shift();
}
const pct = (sorted, p) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] : 0);
const tierLabel = () => (TIERS[quality.level] ? TIERS[quality.level].name : '?') + (settings.quality === 'auto' ? ' (Auto)' : '');
function dbgFrame(ms, jsMs) {
  dbg.ft[dbg.i] = ms;
  dbg.js[dbg.i] = jsMs;
  dbg.i = (dbg.i + 1) % DN;
  dbg.n = Math.min(DN, dbg.n + 1);
  if (ms > 50) dbg.long++;
  dbg.win.push(ms);
  dbg.winJs += jsMs;
  dbg.winT += ms;
  if (dbg.winT >= 5000) {
    const w = dbg.win.sort((a, b) => a - b);
    dbg.log.push({
      t: dbgTime(),
      fps: Math.round((1000 * w.length) / dbg.winT),
      p95: Math.round(pct(w, 0.95)),
      max: Math.round(w[w.length - 1]),
      js: +(dbg.winJs / w.length).toFixed(1),
      tier: tierLabel(),
      tiles: tiles.length,
      calls: dbg.calls,
      tris: dbg.tris,
      focus: document.hasFocus()
    });
    if (dbg.log.length > 120) dbg.log.shift();
    dbg.win = [];
    dbg.winJs = 0;
    dbg.winT = 0;
  }
  if (settings.fps && dbg.tick++ % 12 === 0) dbgDraw();
}
function dbgStats() {
  const a = Array.from(dbg.ft.subarray(0, dbg.n)).sort((x, y) => x - y),
    sum = a.reduce((x, y) => x + y, 0);
  let js = 0;
  for (let k = 0; k < dbg.n; k++) js += dbg.js[k];
  return {
    fps: a.length ? (1000 * a.length) / sum : 0,
    med: pct(a, 0.5),
    p95: pct(a, 0.95),
    low: a.length ? 1000 / pct(a, 0.99) : 0,
    js: dbg.n ? js / dbg.n : 0
  };
}
function dbgDraw() {
  const st = dbgStats(),
    t = TIERS[quality.level],
    f = v => v.toFixed(1).replace('.', ',');
  $('dbgFps').textContent = Math.round(st.fps);
  $('dbgText').textContent = [
    'Bildzeit    ' + f(st.med) + ' ms (95 %: ' + f(st.p95) + ')',
    'Tiefpunkt   ' + Math.round(st.low) + ' Bilder/s (1 %)',
    'Rechenzeit  ' + f(st.js) + ' ms je Bild',
    'Ruckler     ' + dbg.long + ' über 50 ms',
    'Aufrufe     ' + dbg.calls + ' · ' + Math.round(dbg.tris / 1000) + ' Tsd. Dreiecke',
    'Stufe       ' + tierLabel() + (settings.cap30 ? ' · 30er-Grenze' : ''),
    'Auflösung   ' + canvas.width + '×' + canvas.height + ' · ×' + renderer.getPixelRatio().toFixed(2).replace('.', ','),
    'Schatten    ' +
      (t && t.shadow ? sun.shadow.mapSize.x + (t.live ? ', laufend' : ', fest') : 'aus') +
      (settings.tilt ? ' · Unschärfe an' : ''),
    'Kacheln     ' + tiles.length + (document.hasFocus() ? '' : ' · ohne Fokus, halbe Rate')
  ].join('\n');
  const cv = $('dbgGraph'),
    c = cv.getContext && cv.getContext('2d');
  if (!c) return;
  const w = cv.width,
    h = cv.height,
    top = 50,
    bw = w / DN;
  c.clearRect(0, 0, w, h);
  for (let k = 0; k < dbg.n; k++) {
    const idx = (dbg.i - dbg.n + k + DN) % DN,
      ms = dbg.ft[idx],
      y = Math.min(h, (ms / top) * h),
      x = (DN - dbg.n + k) * bw;
    c.fillStyle = ms > 34 ? '#F2765A' : ms > 20 ? '#F2C94C' : '#7FD08A';
    c.fillRect(x, h - y, Math.max(1, bw - 0.5), y);
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.fillRect(x, h - Math.min(h, (dbg.js[idx] / top) * h), Math.max(1, bw - 0.5), 1.5);
  }
  c.fillStyle = 'rgba(255,255,255,0.35)';
  for (const ms of [16.7, 33.3]) c.fillRect(0, h - (ms / top) * h, w, 1);
}
function dbgReport() {
  const st = dbgStats(),
    L = [];
  L.push('insularium Leistungsprotokoll, Laufzeit ' + dbgTime());
  L.push('Grafikkarte: ' + (dbg.gpu || 'unbekannt'));
  L.push(
    'Bildschirm: ' +
      screen.width +
      '×' +
      screen.height +
      ', Seite ' +
      Math.round(document.body.getBoundingClientRect().height) +
      ' hoch' +
      (navigator.standalone ? ', Home-Screen-App' : '') +
      ', Fenster ' +
      innerHeight +
      ', Wurzel ' +
      document.documentElement.clientHeight
  );
  L.push(
    'Fenster: ' +
      innerWidth +
      '×' +
      innerHeight +
      ', Gerätefaktor ' +
      devicePixelRatio +
      ', Zeichenfläche ' +
      canvas.width +
      '×' +
      canvas.height +
      (small ? ', kleine/Touch-Geräteklasse' : '')
  );
  L.push(
    'Einstellungen: Stufe ' +
      tierLabel() +
      ', 30er-Grenze ' +
      (settings.cap30 ? 'an' : 'aus') +
      ', Unschärfe ' +
      (settings.tilt ? 'an' : 'aus') +
      ', Drehung ' +
      (settings.spin ? 'an' : 'aus')
  );
  L.push(
    'Letzte ' +
      dbg.n +
      ' Bilder: ' +
      Math.round(st.fps) +
      ' Bilder/s, Bildzeit Median ' +
      st.med.toFixed(1) +
      ' ms, 95 % ' +
      st.p95.toFixed(1) +
      ' ms, schwächstes 1 % ' +
      Math.round(st.low) +
      ' Bilder/s, Rechenzeit ' +
      st.js.toFixed(1) +
      ' ms'
  );
  L.push('Ruckler über 50 ms seit Start: ' + dbg.long + ' · Zeichenaufrufe ' + dbg.calls + ', Dreiecke ' + dbg.tris);
  L.push(
    '',
    'Verlauf in 5-Sekunden-Schritten',
    'Zeit | Bilder/s | 95 % ms | max ms | Rechenzeit ms | Stufe | Kacheln | Aufrufe | Dreiecke | Fokus'
  );
  for (const e of dbg.log) L.push([e.t, e.fps, e.p95, e.max, e.js, e.tier, e.tiles, e.calls, e.tris, e.focus ? 'ja' : 'nein'].join(' | '));
  L.push('', 'Ereignisse');
  for (const e of dbg.events) L.push(e);
  L.push('', navigator.userAgent);
  return L.join('\n');
}
$('dbgCopy').addEventListener('click', () => {
  const out = $('dbgOut'),
    text = dbgReport(),
    btn = $('dbgCopy');
  out.value = text;
  out.hidden = false;
  out.focus && out.focus();
  out.select && out.select();
  const done = ok => {
    btn.textContent = ok ? 'Kopiert' : 'Markiert, bitte kopieren';
    setTimeout(() => {
      btn.textContent = 'Protokoll kopieren';
    }, 2500);
  };
  try {
    navigator.clipboard.writeText(text).then(
      () => done(true),
      () => done(false)
    );
  } catch (e) {
    done(false);
  }
});
$('dbgClose').addEventListener('click', () => {
  settings.fps = false;
  applySettings();
});
