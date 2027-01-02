// Chemins dans l'arbre de passifs (skdata.js) : ce qu'il reste à prendre, et dans quel ordre.
// Sert à l'onglet Skill tree et à la lecture d'un code Path of Building (pobbuild.js).
(() => {
  const SK = window.SKDATA, N = SK.n, ix = new Map(N.map((n, i) => [n[1], i])), adj = N.map(() => []);
  SK.e.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
  const big = i => N[i][3] === 1 || N[i][3] === 2 || N[i][3] === 3;      // notable, keystone, place de joyau
  // classe ou ascendance (« Deadeye ») → nœud de départ
  const startOf = c => { if (SK.start[c] != null) return SK.start[c]; const a = Object.values(window.ASCDATA || {}).find(x => x.n === c); return a && SK.start[a.c] != null ? SK.start[a.c] : -1; };
  const idx = L => [...new Set((L || []).map(k => ix.get(k)).filter(i => i != null && N[i][3] !== 4))];
  // du plus proche au plus loin depuis « from », en ne passant que par « ok » ; s'arrête au premier nœud voulu
  function reach(from, ok, stop) {
    const back = new Map(); let Q = [...from]; Q.forEach(i => back.set(i, -1));
    for (let h = 0; h < Q.length; h++) { const x = Q[h]; if (stop(x) && back.get(x) !== -1) { const w = []; for (let k = x; back.get(k) !== -1; k = back.get(k)) w.unshift(k); return w; }
      for (const y of adj[x]) if (!back.has(y) && N[y][3] !== 4 && ok(y)) { back.set(y, x); Q.push(y); } }
    return null;
  }
  const memo = new Map();
  // la liste du guide suit-elle un chemin ? Sinon (code PoB : aucun ordre), on prend toujours le plus proche
  function ordered(T, st) {
    const k = st + '|' + T.join(); if (memo.has(k)) return memo.get(k); const S = new Set(st >= 0 ? [st] : []); let n = 0;
    T.forEach(i => { if (!S.size || adj[i].some(y => S.has(y))) { n++; S.add(i); } }); const r = T.length > 0 && n / T.length >= 0.85; if (memo.size > 20) memo.clear(); memo.set(k, r); return r;
  }
  // étapes : [{ to, way: [nœuds à prendre], off: nœuds du chemin hors du build }] ; lost : nœuds du build sans chemin
  function steps(have, list, cls, libre) {      // libre : la liste n'a pas d'ordre à elle
    const st = startOf(cls), T = idx(list), W = new Set(T), H = new Set(idx([...have])); if (st >= 0) H.add(st);
    const out = [], lost = new Set(), inOrder = !libre && ordered(T, st), left = () => T.filter(i => !H.has(i) && !lost.has(i)); if (!H.size) return { out, lost: T, inOrder };
    for (let L = left(); L.length; L = left()) {
      const ok = y => W.has(y) || H.has(y), goal = inOrder ? new Set([L[0]]) : new Set(L.some(big) ? L.filter(big) : L);
      let way = reach(H, ok, x => goal.has(x)) || (L.some(x => !goal.has(x)) && !inOrder ? reach(H, ok, x => W.has(x) && !H.has(x)) : null) || reach(H, y => !N[y][8], x => goal.has(x));
      if (!way) { goal.forEach(x => lost.add(x)); continue; }
      way.forEach(x => H.add(x)); const last = out[out.length - 1];
      if (last && !big(last.to)) { last.way.push(...way); last.to = way[way.length - 1]; } else out.push({ to: way[way.length - 1], way });
    }
    out.forEach(s => { s.off = s.way.filter(x => !W.has(x)).length; }); return { out, lost: [...lost], inOrder };
  }
  // tout le build depuis le départ de la classe (clés des nœuds)
  function order(list, cls) { const S = steps([], list, cls), W = new Set(list), R = S.out.flatMap(s => s.way.map(i => N[i][1])).filter(k => W.has(k)); return [...R, ...list.filter(k => !R.includes(k))]; }
  window.SKPATH = { N, ix, adj, big, idx, startOf, steps, order, ordered };
})();
