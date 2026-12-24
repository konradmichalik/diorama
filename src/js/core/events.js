/* ---------- Ereignisse: Spielteile melden, was geschehen ist, andere hören zu ---------- */
// 'newGame' vor dem Aufbau einer Insel, 'placed' nach jedem gelegten Feld mit dem Stand davor,
// 'finished' am Ende einer Insel, bevor der Fortschritt gespeichert wird
const listeners = {};
const on = (name, fn) => (listeners[name] = listeners[name] || []).push(fn);
const emit = (name, detail) => {
  for (const fn of listeners[name] || []) fn(detail);
};
