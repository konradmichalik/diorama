/* ---------- Eingabe ---------- */
const ray = new THREE.Raycaster(),
  ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
  hit = new THREE.Vector3(),
  ndc = new THREE.Vector2();
function cellAt(ev) {
  const b = canvas.getBoundingClientRect();
  ndc.set(((ev.clientX - b.left) / b.width) * 2 - 1, -((ev.clientY - b.top) / b.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  if (!ray.ray.intersectPlane(ground, hit)) return null;
  const fr = hit.z / (1.5 * R),
    fq = hit.x / (1.732 * R) - fr / 2,
    fs = -fq - fr;
  let q = Math.round(fq),
    r = Math.round(fr);
  const s = Math.round(fs);
  const dq = Math.abs(q - fq),
    dr = Math.abs(r - fr),
    ds = Math.abs(s - fs);
  if (dq > dr && dq > ds) q = -r - s;
  else if (dr > ds) r = -q - s;
  return frontier.get(key(q, r)) || null;
}
/* Verlorene Finger: geht ein Loslassen unterwegs verloren (auf dem iPhone etwa bei einer Systemgeste), hält die Kamerasteuerung
   den Finger weiter für aufgelegt und deutet danach jede Bewegung als Zwei-Finger-Zoom. Deshalb wird aufgeräumt, sobald
   kein Finger mehr auf dem Bild liegt, und noch einmal, bevor ein erster Finger neu aufsetzt. */
const touchIds = new Set();
function dropTouches() {
  for (const id of touchIds) canvas.dispatchEvent(new PointerEvent('pointercancel', { pointerId: id, pointerType: 'touch' }));
  touchIds.clear();
}
addEventListener(
  'pointerdown',
  ev => {
    if (ev.pointerType !== 'touch' || ev.target !== canvas) return;
    if (ev.isPrimary) dropTouches();
    touchIds.add(ev.pointerId);
  },
  { capture: true }
);
for (const type of ['touchend', 'touchcancel'])
  addEventListener(
    type,
    ev => {
      if (!ev.touches.length) dropTouches();
    },
    { capture: true, passive: true }
  );
addEventListener('blur', dropTouches);
document.addEventListener('visibilitychange', dropTouches);
let down = null;
canvas.addEventListener('pointerdown', ev => {
  down = { x: ev.clientX, y: ev.clientY, t: performance.now() };
  if (!demo) startMusic();
});
canvas.addEventListener('pointermove', ev => {
  if (ev.pointerType !== 'mouse' || ev.buttons) return;
  kb = -1;
  hover = cellAt(ev);
  canvas.style.cursor = hover ? 'pointer' : 'grab';
});
canvas.addEventListener('pointerleave', () => {
  hover = null;
});
canvas.addEventListener('pointerup', ev => {
  if (!down) return;
  const moved = Math.hypot(ev.clientX - down.x, ev.clientY - down.y),
    dt = performance.now() - down.t;
  down = null;
  if (moved > 8 || dt > 500) return;
  if (meetTap(ev)) return;
  const c = cellAt(ev);
  if (c) place(c.q, c.r);
});
canvas.addEventListener(
  'wheel',
  () => {
    autoDist = false;
  },
  { passive: true }
);
canvas.addEventListener(
  'touchstart',
  ev => {
    if (ev.touches.length > 1) autoDist = false;
  },
  { passive: true }
);
canvas.addEventListener('keydown', ev => {
  if (ev.key === 'g' && meetGreet()) return; // G wie grüßen: die Begegnung ohne Zeiger
  const cells = kbCells();
  if (!cells.length) return;
  if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') kb = (kb + 1) % cells.length;
  else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') kb = (kb - 1 + cells.length) % cells.length;
  else if ((ev.key === 'Enter' || ev.key === ' ') && kb >= 0) {
    ev.preventDefault();
    place(cells[kb].q, cells[kb].r);
    return;
  } else return;
  ev.preventDefault();
  const around = [
    ...new Set(
      neighbours(cells[kb].q, cells[kb].r)
        .filter(Boolean)
        .map(t => TYPES[t.type].name)
    )
  ];
  $('say').textContent = `Feld ${kb + 1} von ${cells.length}, ${cells[kb].g} Punkte, neben ${around.join(', ') || 'nichts'}.`;
});
addEventListener('keydown', ev => {
  if (ev.key === 'Escape') {
    menu.hidden = true;
    $('settings').hidden = true;
    $('questInfo').hidden = true;
    $('journal').hidden = true;
    $('milesBox').hidden = true;
    $('questsBox').hidden = true;
    $('scoreBox').hidden = true;
    $('bagBox').hidden = true;
    $('modesBox').hidden = true;
    $('shareBox').hidden = true;
    $('aboutBox').hidden = true;
    $('bestsBox').hidden = true;
    if (!$('card').hidden) $('card').hidden = true;
    else if (photo) exitPhoto();
    else if (calm) exitCalm();
  }
  if (ev.shiftKey && (ev.key === 'D' || ev.key === 'd') && !(ev.target && ev.target.tagName === 'TEXTAREA')) {
    settings.fps = !settings.fps;
    applySettings();
  }
});
