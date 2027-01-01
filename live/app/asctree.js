// Onglet Ascendance : arbre de la classe (ascdata.js) + ordre des points du build (window.BUILDS[x].asc).
// Les points déjà pris viennent du journal du jeu. Sans build : l'arbre s'affiche sans ordre.
(() => {
  const esc = x => String(x == null ? '' : x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const WHERE = ['Trial of the Sekhemas, acte 2', 'The Trial of Chaos, acte 3', 'Après la campagne, refais un Trial', 'En endgame, dernier Trial'];
  const ORD = i => i ? i + 1 + 'e' : '1re', MAXP = 8;
  const pick = {}, warb = {}; let last = null, prev = '';                 // onglet choisi par classe, option affichée par arbre
  const idOf = k => (/^Ascendancy([A-Za-z]+\d+b?)(?=[A-Z])/.exec(k || '') || [])[1] || '';
  const hidden = (T, n, W) => n.v && (W < 0 ? n.v[1] >= 0 : n.v[1] !== W);

  // ordre des points : chemin le plus court vers chaque nœud du guide, en partant de ce qui est déjà pris
  function plan(T, B, P) {
    const N = {}, G = {}, st = T.nodes.find(n => n.t === 0); T.nodes.forEach(n => { N[n.k] = n; G[n.k] = []; });
    T.edges.forEach(([a, b, d]) => { if (d && !N[a].v && !N[b].v) { G[a].push(b); G[b].push(a); } });
    const have = new Set([st.k, ...T.nodes.filter(n => P.has(n.k)).map(n => n.k)]), pts = [], seen = new Set();
    const free = k => have.has(k) || N[k].f;
    for (const a of B.asc) {
      if (!N[a.k]) continue;
      const D = { [st.k]: 0 }, from = {}, Q = [st.k];
      while (Q.length) { Q.sort((x, y) => D[x] - D[y]); const x = Q.shift(); for (const y of G[x]) { const c = D[x] + (free(y) ? 0 : 1); if (D[y] === undefined || c < D[y]) { D[y] = c; from[y] = x; if (!Q.includes(y)) Q.push(y); } } }
      const way = []; for (let k = a.k; k && k !== st.k; k = from[k]) way.unshift(k);
      for (const k of way) { if (!seen.has(k) && (!N[k].f || k === a.k)) { seen.add(k); const m = k === a.k ? a : null; const r = /option\s*(\d)/i.exec((m && m.ch) || ''); pts.push({ k, n: N[k], g: m, opt: m && N[k].o ? (m.opt != null ? m.opt : r ? r[1] - 1 : -1) : -1, done: P.has(k) }); } have.add(k); }
    }
    return pts;
  }

  // nom des grands nœuds : en dessous, au-dessus ou sur le côté, là où il gêne le moins
  const FS = 14, LH = 16, RAD = [13, 15, 24];
  const wrap = s => { const w = s.split(' '), L = ['']; w.forEach(x => { const c = L[L.length - 1]; if (c && (c + ' ' + x).length > 16) L.push(x); else L[L.length - 1] = c ? c + ' ' + x : x; }); return L; };
  function labels(V) {
    const B = V.map(n => ({ x0: n.x - RAD[n.t] - 2, x1: n.x + RAD[n.t] + 2, y0: n.y - RAD[n.t] - 2, y1: n.y + RAD[n.t] + 2 })), out = {};
    const hit = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
    V.filter(n => n.t === 2).forEach(n => {
      const L = wrap(n.n.replace(/^Weapon Mastery: /, '')), w = Math.max(...L.map(x => x.length)) * FS * 0.56, h = L.length * LH, r = RAD[2] + 5;
      const C = [['middle', n.x, n.y + r, n.x - w / 2], ['middle', n.x, n.y - r - h, n.x - w / 2], ['start', n.x + r, n.y - h / 2, n.x + r], ['end', n.x - r, n.y - h / 2, n.x - r - w],
        ['start', n.x + 14, n.y + r - 3, n.x + 14], ['end', n.x - 14, n.y + r - 3, n.x - 14 - w], ['start', n.x + 14, n.y - r - h + 3, n.x + 14], ['end', n.x - 14, n.y - r - h + 3, n.x - 14 - w], ['middle', n.x, n.y + r + h + 2, n.x - w / 2]]
        .map(([a, x, y, x0], i) => { const b = { x0, x1: x0 + w, y0: y, y1: y + h }; return { a, x, y, b, c: B.reduce((s, o) => s + hit(b, o), 0) + i * 3 }; }).sort((p, q) => p.c - q.c)[0];
      if (C.c > 150) return;                                       // pas de place : le nom reste au survol
      B.push(C.b); out[n.k] = { ...C, L };
    });
    return { out, B };
  }

  function svg(T, P, pts, nx, W, un) {
    const V = T.nodes.filter(n => !hidden(T, n, W)), K = new Set(V.map(n => n.k)), num = {}; pts.forEach((p, i) => num[p.k] = i + 1);
    const st = T.nodes.find(n => n.t === 0).k, on = k => k === st || P.has(k), { out, B } = labels(V);
    const x0 = Math.min(...B.map(b => b.x0)) - 12, x1 = Math.max(...B.map(b => b.x1)) + 12, y0 = Math.min(...B.map(b => b.y0)) - 12, y1 = Math.max(...B.map(b => b.y1)) + 12;
    const way = k => on(k) || num[k], rank = ([a, b]) => on(a) && on(b) ? 2 : way(a) && way(b) ? 1 : 0;
    const E = T.edges.filter(e => e[2] && K.has(e[0]) && K.has(e[1])).sort((a, b) => rank(a) - rank(b)).map(e => `<path class="e${rank(e)}" d="${e[2]}"/>`).join('');
    const nodes = V.map(n => {
      const i = num[n.k], c = n.t === 0 ? 'st' : on(n.k) ? 'ok' : !un && i && i - 1 === nx ? 'nx' : i ? 'pl' : 'of', r = RAD[n.t], l = out[n.k];
      const shape = n.o || n.mc ? `<rect x="${-r * .82}" y="${-r * .82}" width="${r * 1.64}" height="${r * 1.64}" rx="5" transform="rotate(45)"/>` : `<circle r="${r}"/>`;
      const t = n.t === 0 ? '' : on(n.k) ? '✓' : un ? '' : i || '';
      return `<g class="n ${c} t${n.t}" data-asn="${esc(n.k)}" transform="translate(${n.x} ${n.y})">${c === 'nx' ? `<circle class="halo" r="${r + 7}"/>` : ''}${shape}${t ? `<text class="num" text-anchor="middle" dominant-baseline="central">${t}</text>` : ''}${l ? `<text class="lb" text-anchor="${l.a}">${l.L.map((x, j) => `<tspan x="${(l.x - n.x).toFixed(1)}" y="${(l.y - n.y + LH * j + FS - 2).toFixed(1)}">${esc(x)}</tspan>`).join('')}</text>` : ''}</g>`;
    }).join('');
    return `<svg class="asvg" viewBox="${x0.toFixed(0)} ${y0.toFixed(0)} ${(x1 - x0).toFixed(0)} ${(y1 - y0).toFixed(0)}" role="img" aria-label="Arbre d'ascendance ${esc(T.n)}">${E}${nodes}</svg>`;
  }

  function ctx(s, B) {
    const D = window.ASCDATA || {}, P = new Set(s.passives || []), cls = s.charClass || '', mine = [...P].map(idOf).find(i => D[i]);
    const gid = B && B.asc && B.asc.length ? idOf(B.asc[0].k) : '', named = Object.keys(D).find(i => D[i].n === cls);
    let id = named || mine || '', tabs = [];
    if (!id) {
      const c = Object.values(D).some(t => t.c === cls) ? cls : !cls && D[gid] ? D[gid].c : '';
      tabs = Object.keys(D).filter(i => D[i].c === c); id = tabs.includes(pick[c]) ? pick[c] : tabs.includes(gid) ? gid : tabs[0] || '';
    }
    const T = D[id]; if (!T) return null;
    const pts = gid === id ? plan(T, B, P) : [], un = !!(B && B.ascU && pts.length), nx = un ? -1 : pts.findIndex(p => !p.done);
    const taken = T.nodes.filter(n => P.has(n.k)), inPlan = new Set(pts.map(p => p.k)), off = pts.length ? taken.filter(n => !inPlan.has(n.k) && !n.f) : [];
    // groupes à afficher (Warband du Master at Arms) : celui déjà pris, sinon celui choisi à l'écran
    const V = T.nodes.find(n => n.v), host = V && T.nodes.find(n => n.k === V.v[0]), tk = taken.find(n => n.v && n.v[1] >= 0);
    return { D, P, id, T, tabs, gid, pts, un, nx, taken, off, host, W: tk ? tk.v[1] : warb[id] == null ? -1 : warb[id], lockW: !!tk };
  }

  const eff = n => n.s.map(x => `<p>${esc(x)}</p>`).join('');
  const optName = p => p.opt >= 0 && p.n.o[p.opt] ? p.n.o[p.opt][0] : '';
  function side(c, s) {
    const { pts, nx, off, T } = c, tr = i => Math.floor((off.length + i) / 2);
    if (!pts.length) {
      const why = c.gid && c.D[c.gid] ? `Ton build suit ${esc(c.D[c.gid].n)} : pas d'ordre conseillé ici.` : 'Pas d\'ordre conseillé : aucun build choisi.';
      return `<aside><section><h3>${esc(T.n)}</h3><p class="mut">${why}</p><p class="mut">Passe la souris sur un nœud pour voir son effet.</p></section>${c.taken.length ? `<section><h3>Déjà pris</h3><ol class="aol">${c.taken.map(n => `<li class="ok" data-asn="${esc(n.k)}"><em>✓</em><b>${esc(n.n)}</b></li>`).join('')}</ol></section>` : ''}</aside>`;
    }
    if (c.un) {      // build importé : les points sont connus, pas leur ordre
      const L = pts.filter(p => p.n.t === 2 || p.n.o).concat(pts.filter(p => p.n.t !== 2 && !p.n.o)), n = pts.filter(p => p.done).length;
      return `<aside><section><h3>Points de ton build</h3><p class="mut">Le fichier du guide ne dit pas dans quel ordre les prendre.</p><ol class="aol">${L.map(q => `<li class="${q.done ? 'ok' : ''}" data-asn="${esc(q.k)}"><em>${q.done ? '✓' : '·'}</em><b>${esc(q.n.n)}</b>${optName(q) ? `<span>${esc(optName(q))}</span>` : q.n.o ? '<span>option : voir le guide</span>' : ''}</li>`).join('')}</ol><p class="mut">${n} sur ${pts.length} pris.</p>${off.length ? `<p class="awarn">Hors du guide : ${esc(off.map(x => x.n).join(', '))}.</p>` : ''}</section></aside>`;
    }
    const p = pts[nx], G = []; pts.forEach((q, i) => { const t = tr(i); (G[t] = G[t] || []).push([q, i]); });
    const o = p && optName(p), q2 = p && pts[nx + 1] && !pts[nx + 1].done && tr(nx + 1) === tr(nx) ? pts[nx + 1] : null, card = p
      ? `<section class="anx" data-asn="${esc(p.k)}"><small>Prochain point · ${ORD(Math.min(tr(nx), 3))} ascendance</small><h3><em>${nx + 1}</em>${esc(p.n.n)}</h3>${o ? `<div class="ach">Choisis <b>${esc(o)}</b></div>${p.n.o[p.opt][1].map(x => `<p>${esc(x)}</p>`).join('')}` : eff(p.n)}${p.g && p.g.why ? `<p class="mut">${esc(p.g.why)}</p>` : ''}${q2 ? `<p class="athen" data-asn="${esc(q2.k)}"><em>${nx + 2}</em>Puis <b>${esc(q2.n.n)}</b>${optName(q2) ? ` · ${esc(optName(q2))}` : ''}</p>` : ''}<footer>${esc(WHERE[Math.min(tr(nx), 3)])}</footer></section>`
      : '<section class="anx ok"><small>Ascendance terminée</small><h3>Tout est pris</h3></section>';
    const list = G.map((g, t) => g && `<li class="grp">${t < 4 ? ORD(t) + ' ascendance' : 'Plus assez de points'}</li>` + g.map(([q, i]) => `<li class="${q.done ? 'ok' : i === nx ? 'nx' : ''}" data-asn="${esc(q.k)}"><em>${q.done ? '✓' : i + 1}</em><b>${esc(q.n.n)}</b>${optName(q) ? `<span>${esc(optName(q))}</span>` : ''}</li>`).join('')).filter(Boolean).join('');
    const over = off.length + pts.length - MAXP;
    const warn = off.length ? `<p class="awarn">${off.length} point${off.length > 1 ? 's' : ''} hors du guide : ${esc(off.map(n => n.n).join(', '))}.${over > 0 ? ` Il manquera ${over} point${over > 1 ? 's' : ''} pour finir.` : ''}</p>` : '';
    return `<aside>${card}<section><h3>Ordre des points</h3>${warn}<ol class="aol">${list}</ol></section></aside>`;
  }

  function render(s, B) {
    const c = ctx(s, B); last = { s, B };
    if (!c) return `<p class="empty-note">Classe du perso pas encore connue : elle arrive au prochain niveau gagné.</p>`;
    const tabs = c.tabs.length > 1 ? `<nav class="atabs">${c.tabs.map(i => `<button data-astab="${i}" class="${i === c.id ? 'on' : ''}">${esc(c.D[i].n)}${i === c.gid ? ' <i>ton build</i>' : ''}</button>`).join('')}</nav>` : '';
    const wb = c.host && !c.lockW ? `<nav class="atabs wb"><span>${esc(c.host.n)} :</span>${c.host.o.map((o, i) => `<button data-aswb="${i}" class="${i === c.W ? 'on' : ''}">${esc(o[0])}</button>`).join('')}</nav>` : '';
    const html = `<div class="asct" data-asid="${c.id}"><div class="atree">${tabs}${wb}${svg(c.T, c.P, c.pts, c.nx, c.W, c.un)}<div class="aleg"><span class="ok">Pris</span>${c.un ? '<span class="apl">Dans ton build</span>' : c.pts.length ? '<span class="nx">À prendre maintenant</span><span class="apl">Ensuite, dans l\'ordre</span>' : ''}<span class="di">Choix à faire</span></div></div>${side(c, s)}</div>`;
    if (html !== prev) { prev = html; cur = null; hide(); }      // l'écran change : la bulle ouverte n'est plus à jour
    return html;
  }

  // bulle au survol d'un nœud ou d'une ligne de la liste
  let tip = null; const hide = () => { if (tip) tip.hidden = true; document.querySelectorAll('.asct .hv').forEach(x => x.classList.remove('hv')); };
  function show(el, e) {
    const c = last && ctx(last.s, last.B), n = c && c.T.nodes.find(x => x.k === el.dataset.asn); if (!n) return hide();
    hide(); document.querySelectorAll('.asct .n').forEach(x => { if (x.dataset.asn === n.k) x.classList.add('hv'); });
    if (el.matches('.anx')) return;                              // la carte montre déjà l'effet
    const i = c.pts.findIndex(p => p.k === n.k), p = c.pts[i], st = n.t === 0 ? '' : c.P.has(n.k) ? '<small class="ok">Déjà pris</small>' : i >= 0 && c.un ? '<small class="nx">Dans ton build</small>' : i >= 0 ? `<small class="nx">Point ${i + 1}${i === c.nx ? ' · maintenant' : ''}</small>` : c.pts.length ? '<small>Pas dans ton build</small>' : '';
    const ex = n.u ? '<p class="mut">Se débloque avec les nœuds reliés</p>' : n.q ? '<p class="mut">Demande une quête</p>' : n.f && n.t && !n.co ? '<p class="mut">Ne coûte pas de point</p>' : '';
    if (!tip) { tip = document.createElement('div'); tip.id = 'asTip'; document.body.appendChild(tip); }
    tip.innerHTML = `${st}<b>${esc(n.n)}</b>${eff(n)}${(n.o || []).map((o, j) => `<div class="op ${p && p.opt === j ? 'on' : ''}"><b>${esc(o[0])}${p && p.opt === j ? ' <i>à choisir</i>' : ''}</b>${o[1].map(x => `<p>${esc(x)}</p>`).join('')}</div>`).join('')}${ex}`;
    tip.hidden = false; const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(8, e.clientX + 18 + w > innerWidth ? e.clientX - w - 18 : e.clientX + 18) + 'px'; tip.style.top = Math.max(8, Math.min(e.clientY + 14, innerHeight - h - 8)) + 'px';
  }
  let cur = null;
  document.addEventListener('mousemove', e => { const el = e.target.closest && e.target.closest('.asct [data-asn]'); if (el === cur && (!el || el.isConnected)) return; cur = el; el ? show(el, e) : hide(); });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-astab],[data-aswb]'), box = b && b.closest('.asct'); if (!box || !last) return;
    const id = box.dataset.asid; if (b.dataset.astab) pick[window.ASCDATA[b.dataset.astab].c] = b.dataset.astab; else warb[id] = warb[id] === +b.dataset.aswb ? -1 : +b.dataset.aswb;
    cur = null; hide(); box.outerHTML = render(last.s, last.B);
  });
  window.ASCTREE = { render, plan, labels };
})();
