/* ---------- Rückmeldungen im Bild: Punktzahlen, Jubel und Hinweise an der Insel ---------- */
const pv3 = new THREE.Vector3();
function toScreen(x, y, z) {
  pv3.set(x, y, z).project(camera);
  return [(pv3.x * 0.5 + 0.5) * (viewW || canvas.clientWidth), (-pv3.y * 0.5 + 0.5) * (viewH || canvas.clientHeight), pv3.z];
}
/* Zwischenerfolg: ein Siegel mit Sechseck-Konfetti, der neue Auftragszettel rutscht nach, der Sonnenbogen pulst */
const fresh = new Set();
function celebrate(title, reward, delay, kicker, glyph) {
  if (demo) return;
  setTimeout(() => {
    if (over) return; // am Ende erzählt die Abschlusskarte, was erreicht wurde
    const el = document.createElement('div'),
      burst = document.createElement('div'),
      seal = document.createElement('div'),
      txt = document.createElement('div');
    el.className = 'cheer';
    burst.className = 'burst';
    seal.className = 'seal';
    txt.className = 'cheerText';
    seal.textContent = glyph || '★';
    const tones = ['#F6CF57', '#7DBE5A', '#4FB0DC', '#E9806A', '#FBF8EE'];
    for (let k = 0; k < 14; k++) {
      const p = document.createElement('i');
      p.style.setProperty('--a', k * 25.7 + Math.random() * 14 + 'deg');
      p.style.setProperty('--d', 70 + Math.random() * 60 + 'px');
      p.style.setProperty('--t', Math.random() * 0.12 + 's');
      p.style.background = tones[k % tones.length];
      burst.append(p);
    }
    const a = document.createElement('small'),
      b = document.createElement('b'),
      c = document.createElement('span');
    a.textContent = kicker || 'Auftrag erfüllt';
    b.textContent = title;
    c.textContent = reward;
    txt.append(a, b, c);
    el.append(burst, seal, txt);
    $('cheers').append(el);
    const dial = document.querySelector('.bogen');
    if (dial) {
      dial.classList.remove('pulse');
      void dial.offsetWidth;
      dial.classList.add('pulse');
    }
    setTimeout(() => el.remove(), 2700);
  }, delay);
}
/* Die Punkte-Marken liegen als Schrift über dem Bild: zieht eine Wolke davor, blenden sie aus */
function behindCloud(x, y, z) {
  const cp = camera.position;
  for (const c of clouds) {
    if (!c.g.visible || c.g.scale.x < 0.5) continue; // auf dieser Insel nicht am Himmel
    const g = c.g,
      th = g.rotation.y,
      ca = Math.cos(th),
      sa = Math.sin(th),
      hx = g.count * 0.15 + 0.55;
    const ax = cp.x - g.position.x,
      ay = cp.y - g.position.y - 0.08,
      az = cp.z - g.position.z,
      bx = x - g.position.x,
      by = y - g.position.y - 0.08,
      bz = z - g.position.z;
    const Ax = (ax * ca - az * sa) / hx,
      Ay = ay / 0.55,
      Az = (ax * sa + az * ca) / 0.8,
      Bx = (bx * ca - bz * sa) / hx,
      By = by / 0.55,
      Bz = (bx * sa + bz * ca) / 0.8;
    const dx = Bx - Ax,
      dy = By - Ay,
      dz = Bz - Az,
      t = Math.max(0, Math.min(1, -(Ax * dx + Ay * dy + Az * dz) / (dx * dx + dy * dy + dz * dz)));
    const px = Ax + dx * t,
      py = Ay + dy * t,
      pz = Az + dz * t;
    if (px * px + py * py + pz * pz < 1) return true;
  }
  return false;
}
/* Verdeckt die Landschaft den Punkt? Der Sehstrahl wird vom Punkt zur Kamera abgeschritten und mit einer groben Höhe je Landschaft verglichen. */
const LAND_TOP = { berg: 1.15, wald: 0.56, dorf: 0.42 };
function behindLand(x, y, z) {
  const cp = camera.position;
  let dx = cp.x - x,
    dy = cp.y - y,
    dz = cp.z - z;
  const len = Math.hypot(dx, dy, dz);
  if (len < 0.01 || dy <= 0) return false;
  dx /= len;
  dy /= len;
  dz /= len;
  for (let d = 0.45; d < len; d += 0.16) {
    const h = y + dy * d;
    if (h > 1.2) break;
    const px = x + dx * d,
      pz = z + dz * d,
      fr = pz / (1.5 * R),
      fq = px / (1.732 * R) - fr / 2;
    let q = Math.round(fq),
      r = Math.round(fr);
    const s = Math.round(-fq - fr),
      dq = Math.abs(q - fq),
      dr = Math.abs(r - fr),
      ds = Math.abs(s + fq + fr);
    if (dq > dr && dq > ds) q = -r - s;
    else if (dr > ds) r = -q - s;
    const t = map.get(key(q, r));
    if (!t) continue;
    const [cx, cz] = pos(q, r),
      off = Math.hypot(px - cx, pz - cz),
      top = LAND_TOP[t.type];
    if (h < (top ? (t.type === 'berg' ? 0.2 + (top - 0.2) * Math.max(0, 1 - off / 0.8) : off < 0.82 ? top : 0.1) : 0.1)) return true;
  }
  return false;
}
/* Eine Verwandlung leuchtet auf: ein Ring, der sich über die Kachel legt, und ein paar aufsteigende Funken */
function turnFx(x, z, delay, grade) {
  if (RM || demo) return;
  setTimeout(() => {
    const [sx, sy] = toScreen(x, 0.3, z),
      el = document.createElement('div');
    el.className = 'turnFx' + (grade === 2 ? ' special' : grade === 1 ? ' rare' : '');
    el.style.left = sx + 'px';
    el.style.top = sy + 'px';
    el.style.setProperty('--z', Math.max(0.6, Math.min(2, 26 / camera.position.distanceTo(controls.target))));
    el.innerHTML = '<i></i><b></b><b></b><b></b><b></b><b></b>';
    $('labels').appendChild(el);
    setTimeout(() => el.remove(), 1300);
  }, delay);
}
function popup(x, y, z, text, big, delay, cls) {
  if (demo) return; // die Vorschau-Insel des Startbilds meldet nichts
  setTimeout(() => {
    const [sx, sy] = toScreen(x, y, z),
      el = document.createElement('div');
    el.className = 'pop' + (big ? ' big' : '') + (cls ? ' ' + cls : '');
    el.textContent = text;
    el.style.left = sx + 'px';
    el.style.top = sy + 'px';
    $('labels').appendChild(el);
    setTimeout(() => el.remove(), 1700);
  }, delay);
}
