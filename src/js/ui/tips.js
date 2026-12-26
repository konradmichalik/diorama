/* ---------- Einmalige Tipps, die im passenden Moment erscheinen ---------- */
/* Hinweise, die erst erscheinen, wenn etwas zum ersten Mal passiert */
let tipTimer = 0,
  tipAt = -9, // Zug, bei dem zuletzt ein Tipp erschien
  tipCount = 0; // Tipps auf dieser Insel
on('newGame', () => {
  tipAt = -9;
  tipCount = 0;
});
function tipOnce(id, text) {
  if (demo || tut || tutGame || over || !text) return;
  // zwischen zwei Tipps liegen mindestens drei Züge; was jetzt nicht passt, kommt beim nächsten Anlass
  if (placed < tipAt + 5 || tipCount >= 2) return; // höchstens zwei je Insel, mit Abstand
  if (!stats.tips) stats.tips = {};
  if (stats.tips[id]) return;
  stats.tips[id] = 1;
  tipAt = placed;
  tipCount++;
  saveStats();
  const box = $('coach');
  $('coachText').textContent = text;
  $('coachStep').textContent = 'Tipp';
  $('coachSkip').textContent = 'Verstanden';
  box.hidden = false;
  box.classList.add('tip');
  box.classList.remove('show');
  void box.offsetWidth;
  box.classList.add('show');
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => {
    if (!tut) box.hidden = true;
  }, 9000);
}
