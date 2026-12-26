/* ---------- Ton: alles wird im Browser erzeugt, es gibt keine Audiodateien ---------- */
let ac = null,
  sfxBus = null,
  musBus = null,
  pluckBus = null,
  noiseBuf = null,
  musicOn = false,
  musicTimer = 0,
  nextBar = 0,
  barNo = 0;
const SCALE = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99, 880];
const MUSVOL = 0.42;
/* iPhone: der Stummschalter schaltet Web-Audio ab, solange die Seite nicht als Wiedergabe gilt. Neuere Systeme kennen dafür eine Einstellung, ältere brauchen ein stilles Audio-Element, das mitläuft. */
let hush = null,
  unlocked = false;
function unlockAudio() {
  if (unlocked && ac && ac.state === 'running' && (musicOn || !settings.music)) return;
  if (!settings.sound && !settings.music) return;
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
  } catch (e) {}
  if (!audio()) return;
  if (ac.state !== 'running') {
    try {
      ac.resume();
    } catch (e) {}
  }
  if (unlocked) return;
  unlocked = true;
  try {
    const b = ac.createBufferSource();
    b.buffer = ac.createBuffer(1, 1, 22050);
    b.connect(ac.destination);
    b.start(0);
  } catch (e) {}
  startMusic(); // die Musik beginnt mit der ersten Berührung, also schon im Menü
  if (!navigator.audioSession && /iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document) {
    try {
      hush = new Audio(
        'data:audio/wav;base64,UklGRvQHAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YdAHAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA=='
      );
      hush.loop = true;
      hush.setAttribute('playsinline', '');
      const p = hush.play();
      if (p && p.catch) p.catch(() => {});
    } catch (e) {}
  }
}
for (const type of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(type, unlockAudio, { capture: true, passive: true });
function audio() {
  if (ac) {
    if (ac.state !== 'running' && ac.state !== 'closed') {
      try {
        ac.resume();
      } catch (e) {}
    }
    return ac;
  }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const master = ac.createGain();
    master.gain.value = 0.9;
    master.connect(ac.destination);
    sfxBus = ac.createGain();
    sfxBus.gain.value = 0.8;
    sfxBus.connect(master);
    musBus = ac.createGain();
    musBus.gain.value = 0;
    musBus.connect(master);
    const echo = ac.createDelay(1),
      fb = ac.createGain(),
      wet = ac.createGain();
    echo.delayTime.value = 0.44;
    fb.gain.value = 0.34;
    wet.gain.value = 0.5;
    echo.connect(fb);
    fb.connect(echo);
    echo.connect(wet);
    wet.connect(musBus);
    pluckBus = ac.createGain();
    pluckBus.connect(musBus);
    pluckBus.connect(echo);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
  } catch (e) {
    ac = null;
  }
  return ac;
}
function envelope(g, at, attack, peak, decay) {
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(peak, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
}
function osc(type, f, at, dur, peak, dest, glideTo, attack) {
  const o = ac.createOscillator(),
    g = ac.createGain(),
    a = attack || 0.006;
  o.type = type;
  o.frequency.setValueAtTime(f, at);
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, at + dur);
  envelope(g, at, a, peak, dur);
  o.connect(g);
  g.connect(dest);
  o.start(at);
  o.stop(at + a + dur + 0.05);
}
function noise(at, dur, peak, dest, type, f0, f1, q) {
  const src = ac.createBufferSource(),
    fl = ac.createBiquadFilter(),
    g = ac.createGain();
  src.buffer = noiseBuf;
  src.loop = true;
  fl.type = type;
  fl.frequency.setValueAtTime(f0, at);
  if (f1) fl.frequency.exponentialRampToValueAtTime(f1, at + dur);
  fl.Q.value = q || 0.8;
  envelope(g, at, 0.01, peak, dur);
  src.connect(fl);
  fl.connect(g);
  g.connect(dest);
  src.start(at);
  src.stop(at + dur + 0.1);
}
/* jede Landschaft klingt beim Aufsetzen anders */
const TEXTURE = {
  wald(t) {
    for (let k = 0; k < 3; k++) noise(t + k * 0.07, 0.07, 0.07, sfxBus, 'highpass', 3200);
  },
  feld(t) {
    noise(t, 0.28, 0.06, sfxBus, 'bandpass', 2600, 1400, 1.2);
  },
  wasser(t) {
    osc('sine', 300, t, 0.13, 0.2, sfxBus, 720);
    osc('sine', 520, t + 0.1, 0.1, 0.09, sfxBus, 940);
    noise(t, 0.16, 0.05, sfxBus, 'bandpass', 1300, 700, 1.5);
  },
  wiese(t) {
    for (const dt of [0, 0.09, 0.21]) osc('sine', 2300, t + dt, 0.06, 0.045, sfxBus, 3100);
  },
  dorf(t) {
    osc('sine', 1318.5, t, 1.0, 0.09, sfxBus);
    osc('sine', 1975.5, t, 0.55, 0.04, sfxBus);
    osc('sine', 2637, t, 0.3, 0.02, sfxBus);
  },
  berg(t) {
    noise(t, 0.5, 0.3, sfxBus, 'lowpass', 320, 90);
    osc('sine', 72, t, 0.4, 0.28, sfxBus, 40);
  },
  fluss(t) {
    osc('sine', 340, t, 0.12, 0.16, sfxBus, 620);
    noise(t, 0.34, 0.07, sfxBus, 'bandpass', 1700, 800, 1.2);
  },
  wueste(t) {
    noise(t, 0.6, 0.16, sfxBus, 'bandpass', 2400, 900);
    osc('sine', 392, t + 0.05, 0.3, 0.05, sfxBus, 330);
  }
};
function sfxPlace(type, g, bonus) {
  if (demo || !settings.sound || !audio()) return;
  const t0 = ac.currentTime + 0.02,
    land = t0 + (RM ? 0 : 0.36);
  if (!RM) noise(t0, 0.3, 0.05, sfxBus, 'bandpass', 1900, 520, 0.7);
  osc('sine', 125, land, 0.24, 0.5, sfxBus, 46, 0.004);
  noise(land, 0.09, 0.18, sfxBus, 'lowpass', 950, 220);
  TEXTURE[type](land + 0.05);
  if (type === moodKey()) {
    // die Landschaft, nach der die Insel heißt, landet etwas voller: ein warmer Grundton in der Tonart der Insel
    const f = CHORDS[0][0] * Math.pow(2, theme().semi / 12);
    osc('sine', f, land + 0.02, 1.1, 0.07, sfxBus);
    osc('sine', f * 1.5, land + 0.06, 0.8, 0.028, sfxBus);
  }
  if (g > 0) {
    const k = Math.min(SCALE.length - 1, Math.round(g / 10) + 1);
    osc('triangle', SCALE[k], land + 0.13, 0.7, 0.15, sfxBus);
    osc('sine', SCALE[k] * 2, land + 0.13, 0.4, 0.045, sfxBus);
  }
  if (bonus) [4, 6, 8, 9].forEach((n, k) => osc('triangle', SCALE[n], land + 0.42 + k * 0.1, 0.8, 0.12, sfxBus));
}
// eine Verwandlung: ein kurzes Aufglitzern, das nach oben läuft; Seltenes und Besonderes klingen voller
function sfxTurn(wait, grade, k) {
  if (demo || !settings.sound || !audio()) return;
  const t = ac.currentTime + wait,
    base = Math.min(PLUCK.length - 3, 1 + (k || 0));
  noise(t, 0.35, 0.035, sfxBus, 'bandpass', 5200, 2600, 0.8);
  [0, 1, 2].slice(0, 2 + (grade ? 1 : 0)).forEach((n, i) => {
    osc('sine', PLUCK[base + n] * 2, t + i * 0.07, 0.5, 0.05, sfxBus);
    osc('triangle', PLUCK[base + n], t + i * 0.07, 0.45, 0.04, sfxBus);
  });
  if (grade === 2) osc('sine', PLUCK[base] / 2, t, 1.1, 0.07, sfxBus);
}
function sfxUi(kind) {
  if (demo || !settings.sound || !audio()) return;
  const t = ac.currentTime + 0.01;
  if (kind === 'swap') {
    osc('triangle', 660, t, 0.08, 0.09, sfxBus);
    osc('triangle', 880, t + 0.06, 0.1, 0.08, sfxBus);
  } else if (kind === 'undo') osc('sine', 520, t, 0.2, 0.13, sfxBus, 250);
  else osc('triangle', 900, t, 0.05, 0.05, sfxBus);
}
function sfxEnd(wait, missed) {
  if (!settings.sound || !audio()) return;
  const t = ac.currentTime + (wait || 0.6);
  // Ziel verfehlt: zwei ruhige, absteigende Töne statt des aufsteigenden Schlussklangs
  if (missed) [4, 2].forEach((n, k) => osc('sine', SCALE[n], t + k * 0.32, 1.6, 0.07, sfxBus));
  else [0, 2, 4, 7].forEach((n, k) => osc('triangle', SCALE[n], t + k * 0.16, 1.8, 0.1, sfxBus));
}
// leiser Einzelton für jede Zeile der Abschlusskarte, Schritt für Schritt höher
function sfxStep(k, wait) {
  if (!settings.sound || !audio()) return;
  osc('triangle', PLUCK[Math.min(PLUCK.length - 1, 2 + k)], ac.currentTime + wait, 0.5, 0.05, sfxBus);
}

/* Hintergrundmusik: weiche Akkordflächen und einzelne gezupfte Töne mit Echo, nachts ruhiger und dunkler */
const CHORDS = [
  [130.81, 196, 246.94, 329.63],
  [110, 164.81, 196, 261.63],
  [87.31, 130.81, 164.81, 220],
  [98, 146.83, 196, 246.94]
];
const PLUCK = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
/* Jede Insel der Reise färbt dasselbe Thema anders: Reihenfolge und Lage der Akkorde, Tonvorrat, Tempo, Dichte und Klang der Zupftöne.
   order: Folge der vier Akkorde · semi: Transposition in Halbtönen · open: nur Grundton und Quinte · drone: ein liegender Klang
   pluck: Tonvorrat in Hz · count: Zupfstellen je Takt · skip: Anteil ausgelassener · steady: gleichmäßiger Takt statt freiem · run: aufsteigende Läufe
   oct: Lage der Zupftöne · lp: Helligkeit der Fläche · bell: gelegentlicher Glockenton */
const THEME0 = { order: [0, 1, 2, 3], semi: 0, pluck: PLUCK, count: 4, skip: 0.22, bar: 6, oct: 1, lp: 950 };
const THEMES = {
  // tiefer und dunkler: die Mollseite des Themas, wenige warme Töne
  wald: {
    order: [1, 2, 0, 3],
    semi: 0,
    pluck: [440, 523.25, 587.33, 659.25, 783.99, 880],
    count: 3,
    skip: 0.3,
    bar: 6.6,
    oct: 0.5,
    lp: 760
  },
  // hell und etwas schneller, mehr Zupftöne
  wiese: { order: [0, 3, 1, 2], semi: 2, pluck: PLUCK, count: 5, skip: 0.2, bar: 5.4, oct: 1, lp: 1150 },
  // wiegender Dreiertakt
  feld: {
    order: [2, 0, 3, 0],
    semi: 0,
    pluck: [523.25, 587.33, 659.25, 783.99, 880],
    count: 3,
    skip: 0.08,
    bar: 5.7,
    oct: 1,
    lp: 980,
    steady: true
  },
  // die wärmste Fassung, ab und zu eine Glocke
  dorf: { order: [0, 2, 1, 3], semi: -2, pluck: PLUCK, count: 4, skip: 0.25, bar: 6, oct: 1, lp: 900, bell: true },
  // weit und langsam: offene Quinten, viel Raum
  berg: {
    order: [3, 0, 2, 0],
    semi: -5,
    pluck: [523.25, 783.99, 1046.5, 1174.66, 1567.98],
    count: 2,
    skip: 0.15,
    bar: 7.5,
    oct: 1,
    lp: 1250,
    open: true
  },
  // fließend: perlende Läufe aufwärts
  wasser: {
    order: [2, 1, 0, 3],
    semi: 3,
    pluck: [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5],
    count: 6,
    skip: 0.1,
    bar: 6,
    oct: 1,
    lp: 1050,
    run: true
  },
  // ein liegender Klang, darüber eine Tonleiter mit fremdem Einschlag, sparsam
  wueste: {
    order: [0, 0, 0, 0],
    semi: 2,
    pluck: [523.25, 554.37, 659.25, 698.46, 783.99, 830.61, 932.33, 1046.5],
    count: 3,
    skip: 0.35,
    bar: 7,
    oct: 0.5,
    lp: 820,
    drone: true
  }
};
const theme = () => THEMES[moodKey()] || THEME0;
function playBar(t, n) {
  const TH = theme(),
    BAR = TH.bar,
    key = Math.pow(2, TH.semi / 12),
    base = CHORDS[TH.order[n % 4]],
    chord = TH.drone ? [base[0], base[0] * 1.5, base[0] * 2] : TH.open ? [base[0], base[0] * 1.5, base[0] * 2, base[0] * 3] : base,
    lp = ac.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = TH.lp - 400 * nightK;
  lp.connect(musBus);
  chord.forEach((f, k) => {
    for (const det of [-5, 6]) {
      const o = ac.createOscillator(),
        g = ac.createGain();
      o.type = k === 0 ? 'sine' : 'triangle';
      o.frequency.value = f * key;
      o.detune.value = det;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.05, t + 2.2);
      g.gain.linearRampToValueAtTime(0.035, t + BAR - 0.5);
      g.gain.linearRampToValueAtTime(0.0001, t + BAR + 1.8);
      o.connect(g);
      g.connect(lp);
      o.start(t);
      o.stop(t + BAR + 2);
    }
  });
  const count = nightK > 0.5 ? Math.max(2, TH.count - 2) : TH.count,
    start = Math.floor(Math.random() * TH.pluck.length);
  for (let k = 0; k < count; k++) {
    if (Math.random() < TH.skip) continue;
    const when = t + ((k + (TH.steady || TH.run ? 0.1 : Math.random() * 0.6)) * BAR) / count,
      note = TH.run ? TH.pluck[(start + k) % TH.pluck.length] : TH.pluck[Math.floor(Math.random() * TH.pluck.length)],
      f = note * key * TH.oct * (nightK > 0.5 ? 0.5 : 1);
    osc('sine', f, when, 1.7, 0.085, pluckBus);
    osc('triangle', f * 2, when, 0.45, 0.018, pluckBus);
  }
  if (TH.bell && n % 4 === 3 && nightK < 0.5) {
    // Dorfglocke: Grundton mit zwei leisen Obertönen, lang ausklingend
    const f = base[0] * key * 4,
      when = t + BAR * 0.5;
    osc('sine', f, when, 3.2, 0.05, pluckBus);
    osc('sine', f * 2.4, when, 1.6, 0.014, pluckBus);
    osc('sine', f * 3.01, when, 1, 0.008, pluckBus);
  }
}
/* Überfahrt: ein paar Töne aus dem Thema der nächsten Insel kündigen ihre Stimmung an */
function sfxVoyage(type) {
  const TH = THEMES[type];
  if (!TH || !musicOn || !ac || ac.state !== 'running') return;
  const key = Math.pow(2, TH.semi / 12),
    base = CHORDS[TH.order[0]],
    notes = TH.drone || TH.open ? [base[0] * 2, base[0] * 3, base[0] * 4, base[0] * 6] : base.map(f => f * 2),
    t0 = ac.currentTime + 0.5;
  notes.forEach((f, k) => {
    osc('sine', f * key, t0 + k * 0.3, 1.9, 0.07, pluckBus);
    osc('triangle', f * key * 2, t0 + k * 0.3, 0.5, 0.014, pluckBus);
  });
}
/* Abschluss der Reise: jede Insel bringt den Grundton ihres Themas mit, am Ende ruht alles auf dem Akkord des Hauptthemas */
function sfxFinale(step) {
  if (!musicOn || !ac || ac.state !== 'running') return;
  const t0 = ac.currentTime + 0.7;
  DEST.forEach((d, k) => {
    const TH = THEMES[d.type],
      f = CHORDS[TH.order[0]][0] * Math.pow(2, TH.semi / 12) * 2;
    osc('sine', f, t0 + k * step, 2.2, 0.07, pluckBus);
    osc('triangle', f * 2, t0 + k * step, 0.5, 0.014, pluckBus);
  });
  const end = t0 + DEST.length * step + 0.3;
  [...CHORDS[0], CHORDS[0][0] * 4].forEach((f, k) => {
    osc('sine', f * 2, end + k * 0.22, 3.6, 0.065, pluckBus);
    osc('triangle', f * 4, end + k * 0.22, 0.6, 0.012, pluckBus);
  });
}
/* Dorffest: drei helle Töne, kurz und leise */
function sfxFeast() {
  if (!ac || ac.state !== 'running') return;
  const t0 = ac.currentTime + 0.05;
  [659.25, 783.99, 1046.5].forEach((f, k) => osc('triangle', f, t0 + k * 0.11, 0.5, 0.04, sfxBus));
}
/* Zeitraffer: jede Kachel ein leiser Ton, die Folge steigt über die Insel hinweg an */
function sfxLapse(i, n) {
  if (!ac || ac.state !== 'running') return;
  const f = PLUCK[Math.floor((i / Math.max(1, n)) * PLUCK.length * 2) % PLUCK.length] * (i / Math.max(1, n) > 0.5 ? 1 : 0.5);
  osc('sine', f, ac.currentTime + 0.02, 0.5, 0.03, sfxBus);
}
/* Reisekarte: eine Etappe ist neu geschafft, der Ballon zieht weiter */
function sfxTrip() {
  if (!settings.sound || !audio()) return;
  const t = ac.currentTime + 0.5;
  osc('triangle', 783.99, t, 0.5, 0.06, sfxBus);
  [523.25, 659.25, 783.99, 1046.5].forEach((f, k) => osc('sine', f, t + 0.7 + k * 0.14, 0.7, 0.045, sfxBus));
}
let themeWas = null;
function scheduleMusic() {
  if (!musicOn || !ac || ac.state !== 'running') return;
  if (nextBar < ac.currentTime) nextBar = ac.currentTime + 0.1;
  if (theme() !== themeWas) {
    themeWas = theme();
    barNo = 0; // jede Insel beginnt ihr Thema mit dem ersten Akkord
  }
  while (nextBar < ac.currentTime + 1.5) {
    playBar(nextBar, barNo++);
    nextBar += theme().bar;
  }
}
function startMusic() {
  if (musicOn || !settings.music || !audio()) return;
  musicOn = true;
  musBus.gain.setTargetAtTime(MUSVOL, ac.currentTime, 1.5);
  musicTimer = setInterval(scheduleMusic, 400);
  scheduleMusic();
}
function stopMusic() {
  musicOn = false;
  clearInterval(musicTimer);
  if (ac) musBus.gain.setTargetAtTime(0, ac.currentTime, 0.4);
}
document.addEventListener('visibilitychange', () => {
  if (!ac) return;
  if (document.hidden) {
    ac.suspend();
    if (hush) hush.pause();
  } else if (settings.music || settings.sound) {
    ac.resume();
    if (hush) {
      const p = hush.play();
      if (p && p.catch) p.catch(() => {});
    }
  }
});

/* ---------- Geräuschkulisse: wer nah an die Insel heranfährt, hört leise, was dort liegt. Wind in den Bäumen, Wasser, Wiese, Berg, nachts Grillen. ---------- */
const amb = { on: false, bus: null, layers: {}, next: 0, mix: {}, close: 0, birdAt: 0, cricketAt: 0, lapAt: 0, dropAt: 0 };
const AMB_LAYERS = {
  // Filter, Mittenfrequenz, Güte, Grundpegel, Tempo und Tiefe des langsamen An- und Abschwellens
  wald: ['bandpass', 1100, 0.6, 0.34, 0.13, 0.8],
  wiese: ['highpass', 3800, 0.5, 0.16, 0.21, 0.5],
  feld: ['bandpass', 2600, 0.9, 0.16, 0.17, 0.8],
  // Wasser hat fast kein Dauerrauschen (das klänge wie ein Lüfter): es lebt von einzelnen Wellen und Glucksern, siehe stepAmbience
  wasser: ['lowpass', 420, 0.5, 0.07, 0.19, 0.9],
  berg: ['bandpass', 330, 0.8, 0.36, 0.07, 0.85],
  wueste: ['bandpass', 520, 0.5, 0.28, 0.05, 0.85]
};
function ambStart() {
  if (amb.on || !audio() || !sfxBus) return;
  amb.on = true;
  amb.bus = ac.createGain();
  amb.bus.gain.value = 0;
  amb.bus.connect(sfxBus);
  for (const key in AMB_LAYERS) {
    const [type, f, q, , rate, depth] = AMB_LAYERS[key],
      src = ac.createBufferSource(),
      fl = ac.createBiquadFilter(),
      swell = ac.createGain(),
      g = ac.createGain(),
      lfo = ac.createOscillator(),
      lg = ac.createGain();
    src.buffer = noiseBuf;
    src.loop = true;
    src.playbackRate.value = 0.9 + Math.random() * 0.2; // jede Schicht läuft leicht versetzt, damit sie nicht gleich klingen
    fl.type = type;
    fl.frequency.value = f;
    fl.Q.value = q;
    swell.gain.value = 1 - depth / 2;
    lfo.frequency.value = rate;
    lg.gain.value = depth / 2;
    lfo.connect(lg);
    lg.connect(swell.gain);
    // ein zweites, langsameres Schwellen mit krummem Tempo: so kommen Böen und Pausen statt eines gleichmäßigen Rauschens
    const gust = ac.createGain(),
      lfo2 = ac.createOscillator(),
      lg2 = ac.createGain();
    gust.gain.value = 0.55;
    lfo2.frequency.value = rate * 0.37 + 0.011;
    lg2.gain.value = 0.45;
    lfo2.connect(lg2);
    lg2.connect(gust.gain);
    lfo2.start();
    g.gain.value = 0;
    src.connect(fl);
    fl.connect(swell);
    swell.connect(gust);
    gust.connect(g);
    g.connect(amb.bus);
    src.start();
    lfo.start();
    amb.layers[key] = g;
  }
}
/* Regen: ein weiches, breites Rauschen, das in Lautstärke und Klangfarbe ständig leicht schwankt, dazu vereinzelte runde Tropfen.
   Kurze, helle Rauschstöße klängen wie Knistern, ein gleichförmiges schmales Rauschen wie ein Lüfter. */
const rainSnd = { on: false, g: null, lp: null, dropAt: 0 };
function stepRainSound(k, now) {
  if (!ac || ac.state !== 'running' || !sfxBus) return;
  if (!rainSnd.on) {
    if (k < 0.1) return;
    const src = ac.createBufferSource(),
      hp = ac.createBiquadFilter(),
      lp = ac.createBiquadFilter(),
      g = ac.createGain();
    src.buffer = noiseBuf;
    src.loop = true;
    hp.type = 'highpass';
    hp.frequency.value = 420;
    hp.Q.value = 0.3;
    lp.type = 'lowpass';
    lp.frequency.value = 3200;
    lp.Q.value = 0.2;
    g.gain.value = 0;
    src.connect(hp);
    hp.connect(lp);
    lp.connect(g);
    g.connect(sfxBus);
    src.start();
    Object.assign(rainSnd, { on: true, g, lp });
  }
  const at = ac.currentTime;
  rainSnd.g.gain.setTargetAtTime(k < 0.1 ? 0 : 0.05 * k * (0.8 + Math.random() * 0.4), at, 0.6);
  rainSnd.lp.frequency.setTargetAtTime(2400 + Math.random() * 1800, at, 0.8);
  if (k > 0.3 && now > rainSnd.dropAt) {
    rainSnd.dropAt = now + 0.25 + Math.random() * 0.9;
    const f = 700 + Math.random() * 900;
    osc('sine', f, at + 0.02 + Math.random() * 0.2, 0.06, 0.035 * k, sfxBus, f * 1.7, 0.004);
  }
}
/* Welche Landschaften liegen um den Blickpunkt, und wie nah ist die Kamera? Zwei- bis dreimal je Sekunde reicht. */
function stepAmbience(now) {
  if (now < amb.next) return;
  amb.next = now + 0.35;
  const want = settings.sound && !demo && !document.hidden && tiles.length > 0;
  stepRainSound(want ? wx.rain : 0, now);
  if (!want) {
    if (amb.on) amb.bus.gain.setTargetAtTime(0, ac.currentTime, 0.3);
    return;
  }
  if (!ac || ac.state !== 'running') return; // erst nach der ersten Berührung gibt es Ton
  ambStart();
  if (!amb.on) return;
  const dist = camera.position.distanceTo(controls.target),
    far = Math.max(controls.minDistance + 4, isle.need * 0.95),
    close = Math.max(0, Math.min(1, (far - dist) / (far - controls.minDistance - 1.5))),
    mix = { wald: 0, wiese: 0, feld: 0, wasser: 0, berg: 0, wueste: 0, dorf: 0 };
  let sum = 0;
  // Was vorn liegt, klingt lauter als das, was hinter der Inselmitte liegt: beim Drehen ändert sich die Mischung
  let cdx = camera.position.x - controls.target.x,
    cdz = camera.position.z - controls.target.z;
  const cl = Math.hypot(cdx, cdz) || 1,
    reach = 2.2 + dist * 0.28;
  cdx /= cl;
  cdz /= cl;
  for (const t of tiles) {
    const [x, z] = pos(t.q, t.r),
      ox = x - controls.target.x,
      oz = z - controls.target.z,
      near = Math.max(0, 1 - Math.hypot(ox, oz) / (reach * 1.6)),
      front = Math.max(0, Math.min(1, 0.5 + (ox * cdx + oz * cdz) / reach)),
      w = near * (0.12 + front * front),
      key = t.type === 'fluss' ? 'wasser' : t.type;
    mix[key] += w;
    sum += w;
  }
  if (isWinter()) {
    // gefrorenes Wasser rauscht und gluckst nicht
    sum = sum - mix.wasser < 1e-6 ? 0 : sum - mix.wasser;
    mix.wasser = 0;
  }
  amb.close = close;
  amb.mix = mix;
  const at = ac.currentTime,
    night = nightK > 0.55;
  amb.bus.gain.setTargetAtTime(close * close * 0.42, at, 0.5);
  for (const key in amb.layers) {
    const share = sum ? mix[key] / sum : 0;
    amb.layers[key].gain.setTargetAtTime(share * AMB_LAYERS[key][3] * (night && key !== 'wasser' ? 0.6 : 1), at, 0.6);
  }
  if (close < 0.25 || !sum) return;
  // einzelne Stimmen: Vögel am Tag über Wald und Wiese, Grillen in der Nacht über Wiese und Feld
  const green = (mix.wald + mix.wiese * 0.6) / sum,
    open = (mix.wiese + mix.feld) / sum;
  if (!night && green > 0.2 && now > amb.birdAt) {
    amb.birdAt = now + 2.5 + Math.random() * 7 * (1.2 - green);
    const f = 2400 + Math.random() * 1800,
      n = 2 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++)
      osc(
        'sine',
        f * (1 + (k % 2) * 0.12),
        at + 0.05 + k * (0.09 + Math.random() * 0.04),
        0.09,
        0.05 * close * green,
        amb.bus,
        f * 1.25,
        0.012
      );
  }
  // Wasser: eine Welle läuft an und verebbt, dazwischen ein leises Glucksen
  const wet = mix.wasser / sum;
  if (wet > 0.12 && now > amb.lapAt) {
    amb.lapAt = now + 1.6 + Math.random() * 2.6;
    const src = ac.createBufferSource(),
      fl = ac.createBiquadFilter(),
      g = ac.createGain(),
      dur = 0.9 + Math.random() * 0.7,
      peak = 0.5 * wet * (0.6 + Math.random() * 0.4);
    src.buffer = noiseBuf;
    src.loop = true;
    src.playbackRate.value = 0.6 + Math.random() * 0.3;
    fl.type = 'bandpass';
    fl.Q.value = 0.9;
    fl.frequency.setValueAtTime(500, at);
    fl.frequency.exponentialRampToValueAtTime(1500, at + dur * 0.35); // die Welle läuft auf: heller
    fl.frequency.exponentialRampToValueAtTime(600, at + dur); // und zieht sich zurück
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(fl);
    fl.connect(g);
    g.connect(amb.bus);
    src.start(at);
    src.stop(at + dur + 0.1);
  }
  if (wet > 0.12 && now > amb.dropAt) {
    amb.dropAt = now + 0.7 + Math.random() * 2.4;
    const n = 1 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++) {
      const f = 380 + Math.random() * 420;
      osc('sine', f, at + 0.04 + k * (0.07 + Math.random() * 0.08), 0.07, 0.16 * wet, amb.bus, f * 1.9, 0.004);
    }
  }
  if (night && open > 0.15 && now > amb.cricketAt) {
    amb.cricketAt = now + 0.9 + Math.random() * 1.6;
    for (let k = 0; k < 5; k++) osc('sine', 4300, at + 0.03 + k * 0.045, 0.03, 0.1 * close * open, amb.bus, 0, 0.004);
  }
}
