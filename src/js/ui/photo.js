/* ---------- Fotomodus, Postkarte und die Galerie der eigenen Inseln ---------- */
const NAME_A = [
  'Linden',
  'Mühlen',
  'Birken',
  'Schilf',
  'Nebel',
  'Morgen',
  'Abend',
  'Wind',
  'Korn',
  'Enten',
  'Stein',
  'Tannen',
  'Lerchen',
  'Honig',
  'Wolken',
  'Sonnen',
  'Mond',
  'Quell',
  'Hasel',
  'Erlen'
];
const NAME_B = ['au', 'hain', 'grund', 'höhe', 'bucht', 'wacht', 'eck', 'ruh', 'feld', 'horst', 'tal', 'born'];
const islandName = b => {
  const h = Math.imul((b === undefined ? runBase : b) ^ 0x5bd1e995, 2246822519) >>> 0;
  return NAME_A[h % NAME_A.length] + NAME_B[(h >>> 8) % NAME_B.length];
};
const dateText = () => {
  const d = new Date();
  return d.getDate() + '.' + (d.getMonth() + 1) + '.' + d.getFullYear();
};
let photo = false,
  photoDay = null;
/* Das aktuelle Bild der Insel, mittig auf w×h zugeschnitten und für den Moment schärfer gerechnet */
function grab(w, h, shift) {
  const cw = canvas.clientWidth,
    ch = canvas.clientHeight,
    s = Math.max(w / cw, h / ch),
    pr = Math.min(3, Math.max(renderer.getPixelRatio(), s));
  camera.clearViewOffset();
  renderer.setPixelRatio(pr);
  renderer.setSize(cw, ch, false);
  sized = '';
  if (shift) camera.setViewOffset(cw, ch, (-w / s) * shift, 0, cw, ch); // rückt die Insel aus der Mitte, etwa neben einen Schriftzug
  renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
  if (shift) camera.clearViewOffset();
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const c = out.getContext('2d'),
    src = renderer.domElement,
    sw = (w / s) * pr,
    sh = (h / s) * pr;
  c.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, w, h);
  resize();
  return out;
}
function rounded(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function hexPath(c, x, y, r) {
  c.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = (Math.PI / 3) * k - Math.PI / 2;
    c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  c.closePath();
}
function makeCard() {
  const tall = canvas.clientHeight > canvas.clientWidth,
    W = tall ? 1080 : 1500,
    H = tall ? 1440 : 1060,
    m = 44,
    pw = W - 2 * m,
    ph = tall ? 1060 : 790;
  const shot = grab(pw, ph),
    card = document.createElement('canvas');
  card.width = W;
  card.height = H;
  const c = card.getContext('2d'),
    font = (wt, px) => `${wt} ${px}px "Bricolage Grotesque","Avenir Next","Segoe UI",sans-serif`;
  c.fillStyle = '#F6F0DF';
  c.fillRect(0, 0, W, H);
  c.save();
  rounded(c, m, m, pw, ph, 22);
  c.clip();
  c.drawImage(shot, m, m);
  c.restore();
  c.strokeStyle = 'rgba(20,50,59,.16)';
  c.lineWidth = 2;
  rounded(c, m, m, pw, ph, 22);
  c.stroke();
  const y0 = m + ph,
    mid = y0 + (H - y0) / 2,
    S = seasonAt(Math.max(0, placed - 1));
  c.textBaseline = 'alphabetic';
  c.fillStyle = '#14323B';
  c.font = font(800, tall ? 76 : 70);
  c.fillText(islandName(), m + 6, mid + 4);
  c.fillStyle = '#4F6A70';
  c.font = font(500, tall ? 31 : 29);
  c.fillText(
    [cfg().name, mode === 'zen' ? tiles.length + ' Kacheln' : score + ' Punkte · ' + placed + ' Kacheln', dateText()].join('  ·  '),
    m + 8,
    mid + (tall ? 58 : 52)
  );
  /* Stempel und Schriftzug rechts */
  const sx = W - m - 86,
    sy = mid - 6;
  c.save();
  c.translate(sx, sy);
  c.rotate(-0.12);
  hexPath(c, 0, 0, 74);
  c.fillStyle = '#E9C46A';
  c.fill();
  hexPath(c, 0, 0, 62);
  c.strokeStyle = 'rgba(20,50,59,.55)';
  c.lineWidth = 3;
  c.setLineDash([7, 7]);
  c.stroke();
  c.setLineDash([]);
  c.fillStyle = '#14323B';
  c.textAlign = 'center';
  c.font = font(800, 20);
  c.fillText('insularium', 0, -14);
  c.font = font(800, 40);
  c.fillText(S ? S.glyph.replace('\uFE0E', '') : '★', 0, 30);
  c.restore();
  return card;
}
function enterPhoto() {
  if (demo) return;
  photo = true;
  photoDay = null;
  menu.hidden = true;
  document.body.classList.add('photo');
  for (const m of marks) m.visible = false;
  outlines.visible = false;
  controls.autoRotate = false;
  layoutView();
  $('photoBar').hidden = false;
  $('photoDay').textContent = 'Licht: wie jetzt';
  $('photoTake').focus();
}
function exitPhoto() {
  photo = false;
  photoDay = null;
  document.body.classList.remove('photo');
  $('photoBar').hidden = true;
  $('card').hidden = true;
  controls.autoRotate = over ? !RM : settings.spin && !RM;
  refreshFrontier();
  layoutView();
}
let cardBlob = null;
function takePhoto() {
  let cvs = null;
  try {
    cvs = makeCard();
  } catch (e) {}
  if (!cvs) {
    $('say').textContent = 'Die Postkarte konnte nicht erstellt werden.';
    return;
  }
  $('cardImg').src = cvs.toDataURL('image/jpeg', 0.92);
  $('cardNote').textContent = '';
  cardBlob = null;
  try {
    cvs.toBlob(
      b => {
        cardBlob = b;
      },
      'image/jpeg',
      0.92
    );
  } catch (e) {}
  const box = $('card');
  box.hidden = false;
  box.classList.remove('show');
  void box.offsetWidth;
  box.classList.add('show');
  $('cardShare').focus();
  sfxUi('tick');
}
function shareCard() {
  const name =
      'diorama-' +
      islandName()
        .toLowerCase()
        .replace(/[^a-zäöüß]/g, '') +
      '.jpg',
    note = $('cardNote');
  try {
    const file = cardBlob && typeof File === 'function' ? new File([cardBlob], name, { type: 'image/jpeg' }) : null;
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: 'insularium · ' + islandName() }).catch(() => {});
      return;
    }
  } catch (e) {}
  try {
    const a = document.createElement('a');
    a.href = $('cardImg').src;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    note.textContent = 'Gespeichert. Falls nichts passiert: Bild gedrückt halten und sichern.';
  } catch (e) {
    note.textContent = 'Bild gedrückt halten und sichern.';
  }
}
$('photoBack').addEventListener('click', exitPhoto);
$('photoTake').addEventListener('click', takePhoto);
$('photoDay').addEventListener('click', () => {
  photoDay = photoDay === null ? 0 : photoDay === 3 ? null : photoDay + 1;
  $('photoDay').textContent = 'Licht: ' + (photoDay === null ? 'wie jetzt' : ZEN_DAY[photoDay]);
});
$('cardClose').addEventListener('click', () => {
  $('card').hidden = true;
});
$('cardShare').addEventListener('click', shareCard);
$('openPhoto').addEventListener('click', enterPhoto);
$('postcard').addEventListener('click', enterPhoto);
