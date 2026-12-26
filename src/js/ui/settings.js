/* ---------- Einstellungen ---------- */
const openSettings = () => {
  menu.hidden = true;
  $('settings').hidden = false;
};
$('introSettings').addEventListener('click', openSettings);
$('openSettings').addEventListener('click', openSettings);
$('settingsClose').addEventListener('click', () => {
  $('settings').hidden = true;
});
for (const [id, k] of [
  ['setSound', 'sound'],
  ['setMusic', 'music'],
  ['setNumbers', 'numbers'],
  ['setBig', 'big'],
  ['setSpin', 'spin'],
  ['setWeather', 'weather'],
  ['setBlur', 'tilt'],
  ['setCap', 'cap30'],
  ['setFps', 'fps']
])
  $(id).addEventListener('click', () => {
    settings[k] = !settings[k];
    applySettings();
    if (k === 'music' && settings.music) startMusic();
    if (k === 'numbers' && tiles.length) refreshFrontier();
    sfxUi('tick');
  });
for (const q of ['auto', 'ultra', 'high', 'mid', 'low', 'min'])
  $('q-' + q).addEventListener('click', () => {
    settings.quality = q;
    if (q === 'auto') {
      settings.autoLevel = -1;
      appliedQuality = null;
    }
    applySettings();
  });
let resetArmed = 0;
$('resetStats').addEventListener('click', ev => {
  const b = ev.currentTarget;
  if (performance.now() - resetArmed > 3000) {
    resetArmed = performance.now();
    b.textContent = 'Wirklich?';
    setTimeout(() => {
      if (b.textContent === 'Wirklich?') b.textContent = 'Löschen';
    }, 3000);
    return;
  }
  Object.assign(stats, { best: 0, games: 0, quests: 0, dailyDate: '', dailyBest: 0, streak: 0, lastDaily: '', bestBy: {} });
  saveStats();
  try {
    localStorage.removeItem('diorama-best');
  } catch (e) {}
  resetArmed = 0;
  b.textContent = 'Gelöscht';
});

/* Jeder Dialog bekommt oben rechts dasselbe Schließen-Zeichen; es löst den Knopf in der Fußzeile aus, damit beide Wege dasselbe tun */
for (const [box, btn] of [
  ['journal', 'jrClose'],
  ['milesBox', 'milesClose'],
  ['scoreBox', 'scoreClose'],
  ['bagBox', 'bagClose'],
  ['questsBox', 'questsClose'],
  ['modesBox', 'mbClose'],
  ['questInfo', 'qiClose'],
  ['settings', 'settingsClose'],
  ['aboutBox', 'aboutClose'],
  ['bestsBox', 'bestsClose']
]) {
  const x = document.createElement('button');
  x.type = 'button';
  x.className = 'xClose';
  x.setAttribute('aria-label', 'Schließen');
  x.innerHTML =
    '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  x.addEventListener('click', () => $(btn).click());
  $(box).prepend(x);
}
