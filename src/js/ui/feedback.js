/* ---------- Rückmeldungen im Bild: Punktzahlen, Jubel und Hinweise an der Insel ---------- */
const pv3 = new THREE.Vector3();
function toScreen(x, y, z) {
  pv3.set(x, y, z).project(camera);
  return [(pv3.x * 0.5 + 0.5) * canvas.clientWidth, (-pv3.y * 0.5 + 0.5) * canvas.clientHeight, pv3.z];
}
/* Zwischenerfolg: ein Siegel mit Sechseck-Konfetti, der neue Auftragszettel rutscht nach, der Sonnenbogen pulst */
const fresh = new Set();
function celebrate(title, reward, delay, kicker, glyph) {
  if (demo) return;
  setTimeout(() => {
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
function popup(x, y, z, text, big, delay) {
  setTimeout(() => {
    const [sx, sy] = toScreen(x, y, z),
      el = document.createElement('div');
    el.className = 'pop' + (big ? ' big' : '');
    el.textContent = text;
    el.style.left = sx + 'px';
    el.style.top = sy + 'px';
    $('labels').appendChild(el);
    setTimeout(() => el.remove(), 1700);
  }, delay);
}
