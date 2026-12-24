/* ---------- Meine Inseln: Bilder der vollendeten Inseln ---------- */
/* Meine Inseln: die Galerie der vollendeten Inseln, eigener Schirm */
$('openGallery').addEventListener('click', () => {
  menu.hidden = true;
  renderGallery();
  $('galleryBox').hidden = false;
  $('galClose').focus();
});
$('galClose').addEventListener('click', () => {
  $('galleryBox').hidden = true;
});
/* Jede vollendete Insel wandert als kleines Bild ins Reisetagebuch */
function keepIsland() {
  if (!over || demo || photo) return;
  try {
    const img = grab(480, 360).toDataURL('image/jpeg', 0.72);
    if (typeof img !== 'string' || img.length < 500) return;
    stats.gallery = [
      { name: islandName(), mode: cfg().name, score, placed, date: dateText(), code: mode === 'zen' ? '' : islandCode(), img }
    ]
      .concat(Array.isArray(stats.gallery) ? stats.gallery : [])
      .slice(0, 12);
    saveStats();
  } catch (e) {}
}
function renderGallery() {
  const list = Array.isArray(stats.gallery) ? stats.gallery : [],
    box = $('jrIsles');
  $('jrIslesEmpty').hidden = list.length > 0;
  box.replaceChildren(
    ...list.map(it => {
      const fig = document.createElement('figure'),
        img = document.createElement('img'),
        cap = document.createElement('figcaption'),
        b = document.createElement('b'),
        sm = document.createElement('small');
      img.src = it.img;
      img.alt = 'Insel ' + it.name;
      img.loading = 'lazy';
      b.textContent = it.name;
      sm.textContent = `${it.score} Punkte · ${it.mode} · ${it.date}`;
      cap.append(b, sm);
      fig.append(img, cap);
      if (it.code && parseCode(it.code)) {
        const again = document.createElement('button');
        again.type = 'button';
        again.textContent = 'Noch einmal bauen';
        again.addEventListener('click', () => {
          const pc = parseCode(it.code);
          $('journal').hidden = true;
          if (demo) {
            demo = false;
            clearInterval(demoTimer);
            $('intro').hidden = true;
            document.body.classList.remove('intro-on');
          }
          newGame(pc.mode, pc.base);
          startMusic();
        });
        fig.append(again);
      }
      return fig;
    })
  );
}
