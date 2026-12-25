/* ---------- Karte der neuen Entdeckungen am Ende einer Insel ---------- */
function showFinds(list) {
  // eine einzige Karte, auch wenn eine Insel viele Entdeckungen gebracht hat
  const box = $('find'),
    one = list.length === 1 ? list[0] : null;
  if (!list.length) {
    box.hidden = true;
    return;
  }
  $('findKicker').textContent = one ? 'Neue Entdeckung · ' + recipe(one) : 'Auf dieser Insel entdeckt';
  $('findTitle').textContent = one ? one.name : `${list.length} neue Entdeckungen`;
  $('findText').textContent = one
    ? one.text + (one.gift ? ' Schenkt einmal je Insel eine Kachel.' : '')
    : 'Wie sie entstanden sind und was noch fehlt, steht auf der Reisekarte bei der jeweiligen Insel.';
  $('findPics').classList.toggle('many', !one);
  $('findPics').replaceChildren(
    ...list.map(R => {
      const fig = document.createElement('figure'),
        img = document.createElement('img'),
        src = findImg(R.type, R.v);
      img.alt = '';
      if (src) img.src = src;
      else img.hidden = true;
      fig.append(img);
      if (!one) {
        const cap = document.createElement('figcaption');
        cap.textContent = R.name;
        fig.append(cap);
      }
      return fig;
    })
  );
  box.hidden = false;
  box.classList.remove('show');
  void box.offsetWidth;
  box.classList.add('show');
  $('findNext').focus();
  sfxEnd();
}
function nextFind() {
  $('find').hidden = true;
}
$('findBook').addEventListener('click', () => {
  $('find').hidden = true;
  openJournal();
});
$('findNext').addEventListener('click', nextFind);
