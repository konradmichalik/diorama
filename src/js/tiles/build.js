/* ---------- buildTile: setzt eine Kachel aus Sockel, Variante und Drehung zusammen ---------- */
for (const R of RARES) {
  R.v = RV[R.key];
  R.rare = true;
  REACTIONS.push(R);
}
{
  const order = ['wald', 'wiese', 'feld', 'dorf', 'berg', 'wasser', 'fluss', 'wueste'];
  REACTIONS.sort(
    (a, b) => order.indexOf(a.type) - order.indexOf(b.type) || (a.special ? 2 : a.rare ? 1 : 0) - (b.special ? 2 : b.rare ? 1 : 0)
  );
} // je Landschaft erst die einfachen, dann die seltenen, zuletzt die besonderen
const RBY = {};
for (const R of REACTIONS) {
  R.id = R.type + R.v;
  R.isle = R.type === 'fluss' ? 'wasser' : R.type; // auf welcher Insel der Reise die Entdeckung gesammelt wird
  RBY[R.id] = R;
}
/* Die ersten sechs Verwandlungen, eine je Landschaft, gibt es von Anfang an; alles Weitere öffnet die Reise (siehe can) */
{
  const first = new Set(['wald2', 'wiese1', 'feld4', 'dorf3', 'berg1', 'wasser2']);
  for (const R of REACTIONS) R.lv = first.has(R.id) ? 1 : 2;
}
for (const type in VARIANTS)
  BUILD[type] = (g, P, cx, cz, rand, opt) => {
    if (opt && opt[0] === '#') return (VARIANTS[type][+opt.slice(1)] || VARIANTS[type][0])[1](g, P, cx, cz, rand);
    if (opt === 'home') return buildHome(g, P, cx, cz, rand, W.main ? moodKey() : null);
    if (opt) return BASE[type](g, P, cx, cz, rand, opt);
    return VARIANTS[type][0][1](g, P, cx, cz, rand, opt);
  };

const pos = (q, r) => [1.732 * R * (q + r / 2), 1.5 * R * r];
const TURN = new THREE.Matrix4(),
  TMP = new THREE.Matrix4();
/* Bündeln: die vielen Einzelteile einer Kachel (Balken, Heuballen, Wege, Mauern) werden je Material zu einem Mesh verschmolzen.
   Das spart Zeichenaufrufe, im Bild und noch einmal im Schattenlauf. Bewegte Teile (Windräder, Boote, Lichter) bleiben einzeln. */
let fuseOn = true; // für Vergleichsmessungen abschaltbar
const FUSE_M = new THREE.Matrix4(),
  FUSE_I = new THREE.Matrix4();
function fuse(g, live) {
  const sets = new Map(),
    moving = o => {
      for (let p = o; p && p !== g; p = p.parent) if (live.has(p)) return true;
      return false;
    };
  g.updateMatrixWorld(true);
  FUSE_I.copy(g.matrixWorld).invert();
  g.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || o.children.length || !o.visible || moving(o)) return;
    if (o.matrixWorld.determinant() < 0) return; // gespiegelte Teile bleiben, wie sie sind
    const key =
      o.material.uuid + (o.castShadow ? 's' : '') + (o.receiveShadow ? 'r' : '') + (o.geometry.attributes.color ? 'c' : '') + o.renderOrder;
    if (!sets.has(key)) sets.set(key, []);
    sets.get(key).push(o);
  });
  for (const list of sets.values()) {
    if (list.length < 2) continue;
    const parts = list.map(o => {
        const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        geo.applyMatrix4(FUSE_M.multiplyMatrices(FUSE_I, o.matrixWorld));
        if (!geo.attributes.normal) geo.computeVertexNormals();
        return geo;
      }),
      total = parts.reduce((n, p) => n + p.attributes.position.count, 0),
      out = new THREE.BufferGeometry(),
      names = ['position', 'normal', 'uv'].concat(parts[0].attributes.color ? ['color'] : []);
    for (const name of names) {
      const size = name === 'uv' ? 2 : 3,
        arr = new Float32Array(total * size);
      let at = 0;
      for (const p of parts) {
        const src = p.attributes[name];
        if (src && src.itemSize === size) arr.set(src.array.subarray(0, src.count * size), at);
        at += p.attributes.position.count * size;
      }
      out.setAttribute(name, new THREE.BufferAttribute(arr, size));
    }
    const first = list[0],
      mesh = new THREE.Mesh(out, first.material);
    mesh.castShadow = first.castShadow;
    mesh.receiveShadow = first.receiveShadow;
    mesh.renderOrder = first.renderOrder;
    g.add(mesh);
    for (let i = 0; i < list.length; i++) {
      list[i].parent.remove(list[i]);
      list[i].geometry.dispose();
      parts[i].dispose();
    }
  }
}
const cur0 = () => (CUR.movers ? CUR.movers.length : 0);
function buildTile(w, t, cx, cz) {
  useWorld(w);
  const starts = w.pools.map(p => p.im.count),
    rand = rng(t.seed);
  DCX = cx;
  DCZ = cz;
  const g0 = w.main ? glow.n : 0,
    g = baseTile(t.type, cx, cz, rand);
  CUR.movers = w.main ? [] : null;
  const live0 = [animated.blades.length, animated.boats.length, animated.lights.length, animated.homes.length];
  BUILD[t.type](g, m4(cx, 0, cz, 1, 1, 1), cx, cz, rand, t.opt);
  if (t.type === 'dorf' && w.main) {
    // ein Spaziergänger am Dorfrand
    const a = rand() * TAU,
      [x, z] = [Math.cos(a) * 0.66, Math.sin(a) * 0.66];
    const walk = { kind: 'walk', dx: -Math.sin(a), dz: Math.cos(a), amp: 0.2 },
      n0 = cur0();
    moving(walk, () => figure(cx, cz, x, 0, z, ['#C8402F', '#2F6B9A', '#4E8F45', '#E9C46A'][Math.floor(rand() * 4)], rand));
    if (cur0() > n0) {
      // dazu gehören ein Schirm, der nur bei Regen zu sehen ist, und der Schein einer Laterne für die Nacht
      const me = CUR.movers[CUR.movers.length - 1],
        gi = glow.n;
      addGlow(new THREE.Vector3(cx + x, 0.1, cz + z));
      if (glow.n > gi) me.glowI = gi;
      moving(Object.assign({ rainOnly: true }, walk), () => {
        L.mstem.push({ m: m4(cx + x + 0.012, 0.118 - 30, cz + z, 0.5, 4.2, 0.5) });
        L.mcap.push({
          m: m4(cx + x + 0.012, 0.15 - 30, cz + z, 2.7, 1.5, 2.7),
          c: col(['#D9573F', '#EBC24F', '#4FA6D8'][Math.floor(rand() * 3)])
        });
      });
      CUR.movers[CUR.movers.length - 1].ph = me.ph; // Schirm und Träger gehen im Gleichschritt
    }
  }
  if (w.main && fuseOn)
    fuse(
      g,
      new Set([
        ...animated.blades.slice(live0[0]),
        ...animated.boats.slice(live0[1]),
        ...animated.lights.slice(live0[2]),
        ...animated.homes.slice(live0[3]).map(h => h.b)
      ])
    );
  const cur = CUR,
    turns = t.type === 'fluss' ? 0 : (t.seed >>> 4) % 6; // der Fluss zeigt auf seine Nachbarn und darf sich nicht drehen
  if (turns) {
    // dieselbe Landschaft liegt nie zweimal gleich: jede Kachel ist um ein Vielfaches von 60° gedreht, das Sechseck bleibt deckungsgleich
    TURN.makeRotationY((turns * Math.PI) / 3);
    TURN.elements[12] = cx - (TURN.elements[0] * cx + TURN.elements[8] * cz);
    TURN.elements[14] = cz - (TURN.elements[2] * cx + TURN.elements[10] * cz);
    w.pools.forEach((p, i) => {
      const arr = p.im.instanceMatrix.array;
      for (let k = starts[i]; k < p.im.count; k++) {
        TMP.fromArray(arr, k * 16)
          .premultiply(TURN)
          .toArray(arr, k * 16);
      }
    });
    cur.g.rotation.y = (turns * Math.PI) / 3;
    cur.wg.position.set(TURN.elements[12], 0, TURN.elements[14]);
    cur.wg.rotation.y = (turns * Math.PI) / 3;
    for (const e of cur.emitters) e.applyMatrix4(TURN);
    if (w.main) {
      const at = glow.p.geometry.attributes.position,
        v = new THREE.Vector3();
      for (let k = g0; k < glow.n; k++) {
        v.fromBufferAttribute(at, k).applyMatrix4(TURN);
        at.setXYZ(k, v.x, v.y, v.z);
      }
      at.needsUpdate = true;
    }
  }
  // Übergänge zu den Nachbarn und Zeichen großer Gebiete liegen in Weltlage: sie kommen nach der Drehung dazu
  if (w.main && t.src) {
    seams(t.src, cx, cz);
    if (t.src.big) grand(t.src, cx, cz);
    if (quality.lush && !t.src.opt) lush(t.src, cx, cz);
  }
  if (w.main) cur.emitters.forEach(addSmoke);
  const ranges = [];
  w.pools.forEach((p, i) => {
    const s = starts[i],
      e = p.im.count;
    if (e > s) ranges.push({ p, s, base: p.im.instanceMatrix.array.slice(s * 16, e * 16) });
  });
  // Ruhelage der bewegten Kleinteile, nach der Drehung der Kachel
  for (const mv of cur.movers || [])
    for (const rg of mv.ranges) rg.base = rg.p.im.instanceMatrix.array.slice(rg.s * 16, (rg.s + rg.n) * 16);
  return { g: cur.g, wg: cur.wg, ranges, movers: cur.movers || [] };
}
const MAIN = makeWorld(scene, 1, true);
renderer.shadowMap.autoUpdate = false;
