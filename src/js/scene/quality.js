/* ---------- Grafikstufen ---------- */
const TIERS = [
  {
    key: 'min',
    name: 'Minimal',
    lod: 0,
    ratio: 1,
    shadow: 0,
    soft: false,
    live: false,
    extras: false,
    info: 'Ohne Schatten, ohne Wolkenmeer und Schwebeteilchen, einfache Auflösung.'
  },
  {
    key: 'low',
    name: 'Niedrig',
    lod: 0,
    ratio: 1,
    shadow: 1024,
    soft: false,
    live: false,
    extras: true,
    info: 'Einfache, feste Schatten in einfacher Auflösung. Wolken werfen keine Schatten.'
  },
  {
    key: 'mid',
    name: 'Mittel',
    lod: 1,
    ratio: 1.5,
    shadow: 2048,
    soft: true,
    live: false,
    extras: true,
    info: 'Weiche, feste Schatten und schärferes Bild. Wolken werfen keine Schatten.'
  },
  {
    key: 'high',
    name: 'Hoch',
    lod: 1,
    ratio: 2,
    shadow: 4096,
    soft: true,
    live: true,
    extras: true,
    info: 'Volle Auflösung, feine Schatten, Wolkenschatten wandern flüssig mit.'
  },
  {
    // nur von Hand wählbar: Auto geht nie über „Hoch“ hinaus
    key: 'ultra',
    name: 'Ultra',
    lod: 2,
    ratio: 2.5,
    shadow: 4096,
    soft: true,
    live: true,
    extras: true,
    dof: true,
    lush: true,
    info: 'Für starke Geräte: echte Tiefenunschärfe, rundere Formen, dichteres Gras und Blumen. Die Auflösung regelt sich nach, wenn es ruckelt.'
  }
];
/* Detailstufen der häufigsten Formen: Baumkronen und Büsche, Nadelbäume, Steine. Die Geometrie wird getauscht, die Kacheln bleiben, wie sie sind. */
const LOD_GEO = {
  blob: [jitter(new THREE.SphereGeometry(1, 6, 4), 0.12, 4), G_.blob, jitter(new THREE.SphereGeometry(1, 12, 8), 0.12, 4)],
  cone: [new THREE.ConeGeometry(1, 1, 5, 1), G_.cone, new THREE.ConeGeometry(1, 1, 12, 1)],
  rock: [jitter(new THREE.IcosahedronGeometry(0.1, 0), 0.035, 5), G_.rock, G_.rock]
};
function setLod(k) {
  for (const key in LOD_GEO) MAIN.L[key].im.geometry = LOD_GEO[key][k];
}
const quality = { lush: false, ratio: 1, level: -1, buf: [], skip: 0, live: false, locked: false, trial: null };
function setShadow(size) {
  if (sun.shadow.mapSize.x === size && sun.shadow.map) return;
  sun.shadow.mapSize.set(size, size);
  if (sun.shadow.map) {
    sun.shadow.map.dispose();
    sun.shadow.map = null;
  }
}
function setLevel(l) {
  if (l === quality.level) {
    showTier();
    return;
  } // ein umgelegter Schalter in den Einstellungen baut nicht die ganze Grafik neu auf
  const t = TIERS[l],
    type = t.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  let recompile = false;
  quality.level = l;
  quality.ratio = t.ratio;
  quality.live = t.live;
  setLod(t.lod);
  const lushNow = !!t.lush;
  if (lushNow !== quality.lush) {
    quality.lush = lushNow;
    if (tiles.length) rebuildAll(); // dichteres Gras und Blumen gehören zur Kachel: einmal neu aufbauen
  }
  dofSet(!!t.dof);
  quality.skip = 60;
  quality.buf.length = 0;
  if (sun.castShadow !== t.shadow > 0) {
    sun.castShadow = t.shadow > 0;
    recompile = true;
  }
  if (renderer.shadowMap.type !== type) {
    renderer.shadowMap.type = type;
    recompile = true;
  }
  if (t.shadow) setShadow(small ? Math.min(2048, t.shadow) : t.shadow);
  for (const c of clouds) c.g.castShadow = t.live;
  if (fillLight.visible !== t.extras) {
    fillLight.visible = t.extras;
    recompile = true;
  }
  sea.visible = t.extras;
  motes.visible = t.extras;
  if (recompile)
    scene.traverse(o => {
      if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true;
    });
  renderer.shadowMap.needsUpdate = true;
  resize();
  showTier();
  dbgEvent('Stufe ' + tierLabel() + (quality.trial ? ', Probelauf' : ''));
}
function showTier() {
  const t = TIERS[quality.level];
  if (!t) return;
  $('tierInfo').textContent = (settings.quality === 'auto' ? `Auto, aktuell ${t.name}. ` : '') + t.info;
}
/* Auto stuft nur herunter, wenn es wirklich hilft: bringt eine Stufe keinen Gewinn, bremst etwas anderes und sie wird zurückgenommen. Die gefundene Stufe wird gemerkt. */
/* Ultra regelt nur die Auflösung nach: hält das Gerät die Bildrate nicht, wird das Bild in zwei Schritten gröber gerechnet, alles andere bleibt */
function watchUltra(dt) {
  if (!document.hasFocus() || document.hidden || quality.skip-- > 0) {
    quality.buf.length = 0;
    return;
  }
  quality.buf.push(dt);
  if (quality.buf.length < 120) return;
  const avg = quality.buf.sort((a, b) => a - b)[60];
  quality.buf.length = 0;
  if (avg > (settings.cap30 ? 0.04 : 0.021) && quality.ratio > 1.5) {
    quality.ratio -= 0.5;
    quality.skip = 60;
    resize();
    dbgEvent('Ultra: Auflösung auf ' + quality.ratio);
  }
}
function watchQuality(dt) {
  if (settings.quality === 'ultra' && !demo) return watchUltra(dt);
  if (settings.quality !== 'auto' || quality.locked || demo) return;
  if (!document.hasFocus() || document.hidden) {
    quality.buf.length = 0;
    return;
  } // gedrosselte Fenster sagen nichts über das Gerät
  if (quality.skip > 0) {
    quality.skip--;
    return;
  } // nach einem Stufenwechsel übersetzt die Grafikkarte neu: diese Hänger nicht mitmessen
  quality.buf.push(dt);
  if (quality.buf.length < 120) return;
  /* Der Median zählt: einzelne Hänger behebt keine niedrigere Stufe */
  const avg = quality.buf.sort((a, b) => a - b)[60],
    limit = settings.cap30 ? 0.04 : 0.021;
  quality.buf.length = 0;
  if (quality.trial) {
    if (avg > quality.trial.avg * 0.85) {
      setLevel(quality.trial.level);
      quality.locked = true;
    }
    quality.trial = null;
    rememberAuto();
    return;
  }
  if (avg > limit && quality.level > 0) {
    quality.trial = { level: quality.level, avg };
    setLevel(quality.level - 1);
  }
}
let lastDraw = 0;
function rememberAuto() {
  settings.autoLevel = quality.level;
  try {
    localStorage.setItem('diorama-settings', JSON.stringify(settings));
  } catch (e) {}
}
let appliedQuality = null;
function applySettings() {
  if (settings.music) {
    if (ac) startMusic();
  } else stopMusic();
  document.body.classList.toggle('no-numbers', !settings.numbers);
  document.body.classList.toggle('tilt', !!settings.tilt);
  document.body.classList.toggle('big', !!settings.big);
  if (!demo && !over) controls.autoRotate = settings.spin && !RM;
  if (settings.quality !== appliedQuality) {
    // nur wenn die Grafikstufe selbst gewählt wurde, nicht bei jedem anderen Schalter
    appliedQuality = settings.quality;
    quality.locked = false;
    quality.trial = null;
    const fixed = TIERS.findIndex(t => t.key === settings.quality),
      remembered = settings.autoLevel >= 0 && settings.autoLevel <= 3 ? Math.min(small ? 2 : 3, settings.autoLevel + 1) : small ? 2 : 3; // jede Sitzung probiert eine Stufe höher
    setLevel(fixed >= 0 ? fixed : remembered);
  }
  $('dbg').hidden = !settings.fps;
  if (!settings.fps) $('dbgOut').hidden = true;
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
    $(id).setAttribute('aria-checked', String(!!settings[k]));
  for (const q of ['auto', 'ultra', 'high', 'mid', 'low', 'min']) $('q-' + q).setAttribute('aria-pressed', String(settings.quality === q));
  try {
    localStorage.setItem('diorama-settings', JSON.stringify(settings));
  } catch (e) {}
}
