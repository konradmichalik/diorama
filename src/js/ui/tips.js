/* ---------- Einmalige Tipps, die im passenden Moment erscheinen ---------- */
/* Hinweise, die erst erscheinen, wenn etwas zum ersten Mal passiert */
let tipTimer = 0;
function tipOnce(id, text) {
  if (demo || tut || tutGame || over || !text) return;
  if (!stats.tips) stats.tips = {};
  if (stats.tips[id]) return;
  stats.tips[id] = 1;
  saveStats();
  const box = $('coach');
  $('coachText').textContent = text;
  $('coachStep').textContent = 'Tipp';
  $('coachSkip').textContent = 'Verstanden';
  box.hidden = false;
  box.classList.remove('show');
  void box.offsetWidth;
  box.classList.add('show');
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => {
    if (!tut) box.hidden = true;
  }, 14000);
}
