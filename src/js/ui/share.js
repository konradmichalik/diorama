/* ---------- insularium teilen: Bild aus der laufenden Szene, Link und QR-Code ---------- */
// die Adresse, unter der das Spiel gerade läuft; außerhalb von GitHub Pages (Artifact, lokale Datei) die veröffentlichte
const GAME_URL =
    typeof location !== 'undefined' && /\.github\.io$/.test(location.hostname)
      ? location.origin + location.pathname.replace(/[^/]*$/, '')
      : 'https://konradmichalik.github.io/diorama/',
  SHARE_TEXT =
    'Probier mal insularium aus: ein ruhiges Legespiel, bei dem du Kachel für Kachel eine schwebende Insel baust und die Landschaft auf ihre Nachbarn reagiert. Läuft direkt im Browser, ohne Installation.';
const QR =
  '11111110011100101111001111111/10000010010001011100101000001/10111010100110001011001011101/10111010101011100101001011101/10111010101100001011101011101/10000010110100011100101000001/11111110101010101010101111111/00000000100100110000000000000/10111110000111100101001111100/01010001101111001111111110001/11001010100000110010010000000/01010101100100111000100011010/10010110110011110101000101100/10110100000000001001111110001/10101110001110011000100001100/00010000000100101010010100010/11011110010101000100000001100/11000001101101000111111110101/10100111010111111010001100100/10110000110010101010000100010/10011011110000000101111110111/00000000101101001000100011111/11111110011101111001101011100/10000010110001010001100010000/10111010111000100100111110111/10111010110101001011100001111/10111010101100110110011111110/10000010000100001010111101010/11111110110011100111000000100'.split(
    '/'
  );
let shareBlob = null;
/* Das Einladungsbild zeigt immer dieselbe kleine Musterinsel, nicht die laufende Partie: geteilt wird das Spiel, nicht ein Spielstand */
let inviteArt = null;
const renderInvite = plainly(function renderInvite(S) {
  if (inviteArt) return inviteArt;
  if (!pv || !thumbWorld) return null;
  const cv = pv.r.domElement,
    keepPR = pv.r.getPixelRatio(),
    keepSize = pv.r.getSize(new THREE.Vector2()),
    keepPos = pv.cam.position.clone(),
    keepAspect = pv.cam.aspect;
  const out = document.createElement('canvas');
  out.width = out.height = S;
  try {
    clearWorld(thumbWorld);
    [
      [0, 0, 'dorf', 'home', 96],
      [1, 0, 'feld', 'mill', 2301],
      [0, 1, 'wasser', 'boat', 771],
      [-1, 1, 'dorf', '#3', 4711],
      [-1, 0, 'wald', '#2', 5108],
      [0, -1, 'berg', '#3', 918],
      [1, -1, 'wiese', '#2', 1234]
    ].forEach(([q, r, type, opt, seed]) => {
      const [x, z] = pos(q, r);
      buildTile(thumbWorld, { type, opt, seed }, x, z);
    });
    flush(thumbWorld);
    pv.w.root.visible = false;
    thumbWorld.root.visible = true;
    pv.r.setPixelRatio(1);
    pv.r.setSize(S, S, false);
    pv.cam.aspect = 1;
    pv.cam.updateProjectionMatrix();
    pv.cam.position.set(7.4, 8.2, 10.6).multiplyScalar(1.22);
    pv.cam.lookAt(0, -0.55, 0);
    pv.cam.updateMatrixWorld();
    if (envMain) {
      waterMat.envMap = pv.env;
      winMat.envMap = pv.env;
    }
    pv.r.render(pv.s, pv.cam);
    out.getContext('2d').drawImage(cv, 0, 0, S, S);
    inviteArt = out;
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
  return inviteArt;
});
function makeShareImage() {
  const W = 1200,
    H = 630,
    shot = document.createElement('canvas'),
    c = shot.getContext('2d'),
    font = (wt, px) => `${wt} ${px}px "Bricolage Grotesque","Avenir Next","Segoe UI",sans-serif`;
  shot.width = W;
  shot.height = H;
  const sky = c.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#5FAFD9');
  sky.addColorStop(0.7, '#CDE7F0');
  sky.addColorStop(1, '#F1F7F3');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,.82)'; // ein paar Haufenwolken unter der Insel
  for (const [x, y, r] of [
    [640, 560, 90],
    [760, 590, 120],
    [900, 570, 105],
    [1040, 600, 130],
    [1160, 560, 95],
    [560, 620, 110],
    [1210, 640, 120],
    [820, 650, 160],
    [1000, 520, 60],
    [700, 525, 55]
  ]) {
    c.beginPath();
    c.ellipse(x, y, r, r * 0.6, 0, 0, TAU);
    c.fill();
  }
  const art = renderInvite(900);
  if (art) c.drawImage(art, W - 730, H - 705, 760, 760);
  const g = c.createLinearGradient(0, 0, W * 0.6, 0);
  g.addColorStop(0, 'rgba(12,34,41,.92)');
  g.addColorStop(0.66, 'rgba(12,34,41,.62)');
  g.addColorStop(1, 'rgba(12,34,41,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  c.fillStyle = '#E9C46A';
  hexPath(c, 96, 150, 26);
  c.fill();
  c.fillStyle = '#F3EFE2';
  c.textBaseline = 'alphabetic';
  c.font = font(800, 104);
  // der Schriftzug wie im Spiel: statt der i-Punkte je eine goldene Kachel
  const word = 'ınsularıum';
  c.fillText(word, 62, 300);
  c.fillStyle = '#E9C46A';
  for (let k = 0; k < word.length; k++) {
    if (word[k] !== 'ı') continue;
    hexPath(c, 62 + c.measureText(word.slice(0, k)).width + c.measureText('ı').width / 2, 300 - 76, 15);
    c.fill();
  }
  c.fillStyle = '#D7E4E2';
  c.font = font(500, 34);
  c.fillText('Leg Kachel für Kachel', 66, 362);
  c.fillText('eine schwebende Insel.', 66, 406);
  c.fillStyle = '#E9C46A';
  c.font = font(600, 26);
  c.fillText('Jetzt im Browser spielen', 66, 506);
  c.fillStyle = '#F3EFE2';
  c.font = font(500, 24);
  c.fillText(GAME_URL.replace(/^https:\/\//, '').replace(/\/$/, ''), 66, 546);
  return shot;
}
function openShare() {
  menu.hidden = true;
  $('settings').hidden = true;
  let cvs = null;
  try {
    cvs = makeShareImage();
  } catch (e) {}
  const img = $('shareImg');
  img.hidden = !cvs;
  shareBlob = null;
  if (cvs) {
    img.src = cvs.toDataURL('image/jpeg', 0.9);
    try {
      cvs.toBlob(
        b => {
          shareBlob = b;
        },
        'image/jpeg',
        0.9
      );
    } catch (e) {}
  }
  $('shareMsg').textContent = '';
  $('shareUrl').textContent = GAME_URL.replace('https://', '');
  const box = $('shareBox');
  box.hidden = false;
  box.classList.remove('show');
  void box.offsetWidth;
  box.classList.add('show');
  $('shareGo').focus();
}
{
  /* QR-Code als SVG, einmal beim Start gezeichnet */
  const n = QR.length,
    ns = 'http://www.w3.org/2000/svg',
    svg = document.createElementNS ? document.createElementNS(ns, 'svg') : null;
  if (svg && n > 10) {
    let d = '';
    QR.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) if (row[x] === '1') d += `M${x} ${y}h1v1h-1z`;
    });
    svg.setAttribute('viewBox', `-2 -2 ${n + 4} ${n + 4}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'QR-Code zum Spiel');
    const bg = document.createElementNS(ns, 'rect'),
      p = document.createElementNS(ns, 'path');
    bg.setAttribute('x', -2);
    bg.setAttribute('y', -2);
    bg.setAttribute('width', n + 4);
    bg.setAttribute('height', n + 4);
    bg.setAttribute('rx', 2);
    bg.setAttribute('fill', '#F3EFE2');
    p.setAttribute('d', d);
    p.setAttribute('fill', '#14323B');
    svg.append(bg, p);
    $('shareQr').append(svg);
  }
}
$('shareGo').addEventListener('click', () => {
  const msg = $('shareMsg'),
    data = { title: 'insularium', text: SHARE_TEXT, url: GAME_URL };
  try {
    const file = shareBlob && typeof File === 'function' ? new File([shareBlob], 'insularium.jpg', { type: 'image/jpeg' }) : null;
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) data.files = [file];
    if (navigator.share) {
      navigator.share(data).catch(() => {});
      return;
    }
  } catch (e) {}
  try {
    navigator.clipboard.writeText(SHARE_TEXT + ' ' + GAME_URL).then(
      () => {
        msg.textContent = 'Text und Link sind kopiert.';
      },
      () => {
        msg.textContent = 'Kopieren nicht möglich. Der Link steht oben.';
      }
    );
  } catch (e) {
    msg.textContent = 'Kopieren nicht möglich. Der Link steht oben.';
  }
});
$('shareCopy').addEventListener('click', () => {
  const msg = $('shareMsg');
  try {
    navigator.clipboard.writeText(GAME_URL).then(
      () => {
        msg.textContent = 'Link kopiert.';
      },
      () => {
        msg.textContent = 'Kopieren nicht möglich. Der Link steht oben.';
      }
    );
  } catch (e) {
    msg.textContent = 'Kopieren nicht möglich. Der Link steht oben.';
  }
});
$('shareClose').addEventListener('click', () => {
  $('shareBox').hidden = true;
});
$('openShare').addEventListener('click', openShare);
$('introShare').addEventListener('click', openShare);
