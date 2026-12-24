/* ---------- Spielstand sichern: der Fortschritt liegt nur im Browser, also lässt er sich als Datei mitnehmen ---------- */
const BACKUP_KEYS = ['diorama-stats', 'diorama-settings'];
const saveNote = text => {
  $('saveNote').textContent = text;
};
// Der Browser darf lokale Daten sonst nach einiger Zeit verwerfen; gefragt wird erst, wenn es etwas zu verlieren gibt.
async function keepStorage() {
  try {
    if (!navigator.storage || !navigator.storage.persist) return false;
    return (await navigator.storage.persisted()) || (await navigator.storage.persist());
  } catch (e) {
    return false;
  }
}
async function storageNote() {
  if (textBackup()) $('saveOut').textContent = 'Als Text sichern';
  const safe = await keepStorage();
  const home = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  saveNote(
    safe || home
      ? 'Reise, Entdeckungen und Inseln liegen in diesem Browser. Eine Datei schützt sie beim Gerätewechsel.'
      : 'Reise, Entdeckungen und Inseln liegen nur in diesem Browser und können nach längerer Pause verloren gehen. Sichere sie als Datei oder leg das Spiel auf den Home-Bildschirm.'
  );
}
// In der eingebetteten Ansicht (ohne Versionskennung) sind Dateien gesperrt; dort geht der Spielstand als Text hin und her
const textBackup = () => VERSION === 'dev';
function backupData(lean) {
  const data = { app: 'insularium', format: 1, saved: new Date().toISOString(), store: {} };
  for (const k of BACKUP_KEYS) {
    try {
      const v = localStorage.getItem(k);
      if (v) data.store[k] = JSON.parse(v);
      // Bilder der eigenen Inseln sind für einen Text zu groß
      if (lean && data.store[k] && data.store[k].gallery) data.store[k].gallery = [];
    } catch (e) {}
  }
  return data;
}
function readBackup(text) {
  let data = null;
  try {
    data = JSON.parse(text);
  } catch (e) {}
  const s = data && (data.app === 'insularium' || data.app === 'diorama') && data.store && data.store['diorama-stats'];
  return s && typeof s === 'object' && !Array.isArray(s) ? data : null;
}
$('saveOut').addEventListener('click', async () => {
  if (textBackup()) {
    const box = $('saveText');
    box.value = JSON.stringify(backupData(true));
    box.hidden = false;
    box.select();
    let copied = false;
    try {
      await navigator.clipboard.writeText(box.value);
      copied = true;
    } catch (e) {}
    saveNote(
      (copied ? 'Text kopiert. ' : 'Markiere den Text und kopiere ihn. ') + 'Bewahre ihn auf, die Bilder der Inseln sind nicht enthalten.'
    );
    return;
  }
  const name = `insularium-spielstand-${today()}.json`;
  const blob = new Blob([JSON.stringify(backupData())], { type: 'application/json' });
  try {
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'insularium Spielstand' });
      saveNote('Spielstand geteilt. Leg die Datei an einem sicheren Ort ab.');
      return;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  saveNote(`Gesichert als ${name}.`);
});
let pendingBackup = null;
$('saveIn').addEventListener('click', () => {
  if (pendingBackup) {
    // zweiter Tipp: der gelesene Stand ersetzt den jetzigen
    try {
      for (const k of BACKUP_KEYS) if (pendingBackup.store[k]) localStorage.setItem(k, JSON.stringify(pendingBackup.store[k]));
      localStorage.removeItem('diorama-resume');
    } catch (e) {
      saveNote('Der Spielstand ließ sich nicht speichern.');
      return;
    }
    location.reload();
    return;
  }
  if (textBackup()) {
    const box = $('saveText');
    if (box.hidden || !box.value.trim()) {
      box.value = '';
      box.hidden = false;
      box.focus();
      $('saveIn').textContent = 'Einlesen';
      saveNote('Füge den gesicherten Text ein und tippe auf Einlesen.');
      return;
    }
    offerBackup(readBackup(box.value));
    return;
  }
  $('saveFile').click();
});
$('saveFile').addEventListener('change', async ev => {
  const file = ev.target.files && ev.target.files[0];
  ev.target.value = '';
  if (!file) return;
  offerBackup(readBackup(await file.text()));
});
// zeigt, was gefunden wurde; der nächste Tipp auf den Knopf ersetzt den Spielstand
function offerBackup(data) {
  if (!data) {
    saveNote('Das ist keine insularium-Sicherung.');
    return;
  }
  const s = data.store['diorama-stats'];
  pendingBackup = data;
  $('saveIn').textContent = 'Jetzt ersetzen';
  saveNote(
    `Gefunden: ${Object.keys(s.found || {}).length} Entdeckungen, ${s.games || 0} Inseln, gesichert am ${String(data.saved || '').slice(0, 10)}. Der jetzige Spielstand wird ersetzt.`
  );
  setTimeout(() => {
    pendingBackup = null;
    $('saveIn').textContent = 'Wiederherstellen';
  }, 8000);
}
$('openSettings').addEventListener('click', storageNote);
$('introSettings').addEventListener('click', storageNote);
// nach der ersten fertigen Insel gibt es etwas zu verlieren
on('finished', () => {
  keepStorage();
});
