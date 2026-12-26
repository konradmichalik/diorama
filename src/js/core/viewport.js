/* ---------- Fenstergröße, Ausrichtung und Anordnung der Anzeigen ---------- */
let sized = '',
  viewW = 0, // Größe der Zeichenfläche in CSS-Pixeln: einmal gelesen, damit die Bildschleife das Layout nicht befragt
  viewH = 0;
function resize() {
  const w = (viewW = canvas.clientWidth),
    h = (viewH = canvas.clientHeight),
    pr = Math.min(quality.ratio, window.devicePixelRatio || 1),
    id = w + 'x' + h + '@' + pr;
  if (id !== sized) {
    sized = id;
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
  } // das Telefon meldet beim Scrollen und Drehen oft dieselbe Größe mehrfach
  camera.aspect = w / h;
  camera.fov = w < h ? 40 : 28;
  camera.updateProjectionMatrix();
  layoutView();
  if (tiles.length) measure();
}
/* Die Ablage verdeckt den unteren Rand: das Bild so verschieben, dass die Insel in der freien Fläche sitzt */
function layoutView() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    tr = document.querySelector('.tray'),
    th = +tr.offsetHeight || 150;
  if (!(w > 0 && h > 0)) return;
  const flat = w > h && h <= 520;
  if (!demo && !flat && isle.room !== 1) {
    isle.room = 1;
    if (tiles.length) measure();
  }
  if (photo || document.body.classList.contains('calm')) {
    camera.clearViewOffset();
    return;
  } // im Fotomodus, beim Zuschauen und im Zeitraffer sitzt die Insel in der Bildmitte
  const r = tr.getBoundingClientRect ? tr.getBoundingClientRect() : null;
  if (demo) {
    /* Intro: Schriftzug oben, Knöpfe unten, die Insel schwebt frei dazwischen; im flachen Querformat steht beides links */
    const top = document.querySelector('.introTop'),
      acts = document.querySelector('.introActs'),
      a = top && top.offsetHeight ? top.getBoundingClientRect().bottom : h * 0.2,
      b = acts && acts.offsetHeight ? acts.getBoundingClientRect().top : h * 0.7;
    const room = flat ? 1 : Math.max(0.3, Math.min(1, (b - a) / h));
    if (flat) camera.setViewOffset(w, h, -Math.round(w * 0.22), 0, w, h);
    else camera.setViewOffset(w, h, 0, Math.round(h / 2 - (a + b) / 2), w, h);
    if (room !== isle.room) {
      isle.room = room; // die Insel rückt so weit weg, dass sie zwischen Schriftzug und Knöpfe passt
      if (tiles.length) measure();
    }
  } else if (flat && r && r.left > w * 0.4) {
    /* Querformat am Telefon: links die Aufträge, rechts die Ablage. Die Insel sitzt mittig in der freien Fläche dazwischen
       und rückt so weit weg, dass sie in deren Breite passt. */
    const qs = document.querySelector('.quests'),
      qr = qs && qs.offsetHeight ? qs.getBoundingClientRect() : null,
      left = qr ? qr.right + 6 : 0,
      right = r.left - 6,
      room = Math.max(0.5, Math.min(1, (right - left) / h));
    camera.setViewOffset(w, h, Math.round(w / 2 - (left + right) / 2), -8, w, h);
    if (room !== isle.room) {
      isle.room = room;
      if (tiles.length) measure();
    }
  } else {
    if (!demo && isle.room !== 1) {
      isle.room = 1;
      if (tiles.length) measure();
    }
    /* Hochformat: Aufträge stehen über der Insel, die Ablage darunter; die Insel sitzt in der Mitte der freien Fläche dazwischen */
    const qs = document.querySelector('.quests'),
      qr = qs && qs.offsetHeight ? qs.getBoundingClientRect() : null,
      top = qr && qr.width > w * 0.6 ? qr.bottom : 70,
      bottom = r && r.top > h * 0.4 ? r.top : h - th - 14;
    camera.setViewOffset(w, h, 0, Math.round(h / 2 - (top + bottom) / 2), w, h);
    const de = document.documentElement;
    if (de && de.style) de.style.setProperty('--tray-h', Math.max(0, Math.round(h - bottom)) + 'px'); // so hoch steht die Ablage: Erfolgsmeldungen setzen darüber auf
  }
}
/* Home-Screen-App auf iPhone und iPad: die Wurzel bekommt volle Bildschirmhöhe (siehe Stilregel html.alone), danach neu vermessen */
if (navigator.standalone === true) {
  document.documentElement.classList.add('alone');
  for (const ms of [0, 300, 1200])
    setTimeout(() => {
      try {
        resize();
      } catch (e) {}
    }, ms);
}
addEventListener('resize', resize);
on('newGame', () => setTimeout(layoutView, 60));
/* iPhone und iPad vergrößern die Seite bei Spreizgeste und Doppelklick: hier unerwünscht, gezoomt wird die Insel */
for (const type of ['gesturestart', 'gesturechange', 'dblclick'])
  document.addEventListener(type, ev => ev.preventDefault(), { passive: false });
addEventListener('orientationchange', () => setTimeout(resize, 250));
if (window.visualViewport) visualViewport.addEventListener('resize', resize);
