// Onglet Skill tree : l'arbre de passifs (skdata.js), ce qui est pris, ce que le build demande, et les prochains points.
// Points pris : journal du jeu et code « Copy PoB code ». Build : guide, ou code Path of Building. Chemins : skpath.js.
(() => {
  const P = window.SKPATH, SK = window.SKDATA, N = SK.n, T = SK.s, esc = x => String(x == null ? '' : x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const RAD = [3.4, 6.2, 9.5, 6, 11, 3.4], PL = (n, a, b) => `${n} ${n > 1 ? b : a}`, pts = n => PL(n, 'point', 'points');
  const base = c => { const a = Object.values(window.ASCDATA || {}).find(x => x.n === c); return a ? a.c : c; };
  // texte d'un nœud, selon la classe quand il change
  const txt = (i, cls) => { const n = N[i], v = n[7] && n[7].find(x => x[0] === cls || x[0] === base(cls)); return v ? { n: T[v[1]], s: v[2].map(j => T[j]) } : { n: n[3] === 5 ? 'Attribut au choix' : n[3] === 3 ? 'Place de joyau' : T[n[2]], s: n[6].map(j => T[j]) }; };

  // ce que le build demande : l'étape en cours s'il est découpé, sinon tout l'arbre
  function target(B) {
    if (!B || !B.data) return { list: [], set: {} };
    const set = {}; let list = null;
    if (B.stages && B.stageTree) { const L = B.stageTree(B.stage || 0) || []; list = L.map(x => x.id); L.forEach(x => { if (x.set) set[x.id] = x.set; }); }
    else for (const p of B.parts || []) for (const x of p.b.passives || []) if (x && x.weapon_set) set[x.id] = +x.weapon_set;
    return { list: (list || window.CAMPAIGN.GUIDE_TREE || []).filter(k => P.ix.has(k)), set };
  }
  let memo = { k: '' };
  function ctx(s, B) {
    const t = target(B), k = [s.charName, s.charClass, (s.passives || []).join(), t.list.join(), B && B.name].join('|'); if (memo.k === k) return memo;
    const cls = s.charClass || (B && (B.ascN || B.cls)) || '', have = new Set(P.idx(s.passives)), want = new Set(P.idx(t.list)), st = P.startOf(cls);
    const same = !B || !B.cls || !s.charClass || base(s.charClass) === B.cls, R = want.size && same ? P.steps((s.passives || []), t.list, cls, /^g-pob-/.test(B.own || '')) : { out: [], lost: [], inOrder: false };
    const big = [...want].filter(P.big), off = want.size ? [...have].filter(i => !want.has(i)) : [];
    return memo = { k, cls, have, want, st, R, set: t.set, same, big, off, orc: cls === 'Oracle', done: [...want].filter(i => have.has(i)).length };
  }

  // ---- dessin ----
  const V = {}; let box = null, cv = null, cur = null, hov = -1, hiN = new Set(), size = [0, 0], raf = 0;
  const seg = ([a, b, r, w]) => { const p = N[a], q = N[b]; return `M${p[4]} ${p[5]}` + (r ? `A${r} ${r} 0 0 ${w} ${q[4]} ${q[5]}` : `L${q[4]} ${q[5]}`); };
  const shown = (i, c) => !N[i][8] || (N[i][8] === c.cls || c.have.has(i) || c.want.has(i));
  let paths = { k: '' };
  function build(c) {
    if (paths.k === c.k) return paths; const E = ['', '', ''], D = {}, next = c.R.out[0] ? new Set(c.R.out[0].way) : new Set(), plan = new Set(c.R.out.flatMap(x => x.way));
    const on = i => i === c.st || c.have.has(i), way = i => on(i) || c.want.has(i) || plan.has(i);
    for (const e of SK.e) { if (!shown(e[0], c) || !shown(e[1], c)) continue; E[on(e[0]) && on(e[1]) ? 2 : way(e[0]) && way(e[1]) ? 1 : 0] += seg(e); }
    N.forEach((n, i) => { if (!shown(i, c)) return; const k = n[3] === 4 ? (i === c.st ? 'st' : 'of') : c.have.has(i) ? (c.want.size && !c.want.has(i) ? 'ho' : 'ok') : next.has(i) ? 'nx' : c.want.has(i) || plan.has(i) ? 'pl' : 'of', r = RAD[n[3]]; D[k] = (D[k] || '') + `M${n[4] + r} ${n[5]}A${r} ${r} 0 1 1 ${n[4] - r} ${n[5]}A${r} ${r} 0 1 1 ${n[4] + r} ${n[5]}Z`; });
    return paths = { k: c.k, E: E.map(d => new Path2D(d)), D: Object.fromEntries(Object.entries(D).map(([k, d]) => [k, new Path2D(d)])), next };
  }
  const COL = { of: ['#1b1b20', '#3a3a42'], pl: ['#3a3020', '#c9a05a'], nx: ['#e7c27d', '#fff2d6'], ok: ['#2f9d70', '#7ff0c0'], ho: ['#7a5230', '#ffb35c'], st: ['#4fd69c', '#eafff5'] };
  const view = c => V[c.v] || fit(c, 'all');
  // cadre : mes points, ou l'ensemble du build
  function fit(c, what) {
    const L = (what === 'next' && c.R.out[0] ? [...c.R.out[0].way] : what === 'mine' ? [...c.have] : [...c.have, ...c.want]), I = L.length ? L : [], S = c.st >= 0 && (what !== 'next' || !L.length) ? [...I, c.st] : I;
    const X = (S.length ? S : N.map((_, i) => i)).map(i => N[i][4]), Y = (S.length ? S : N.map((_, i) => i)).map(i => N[i][5]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
    return V[c.v] = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: Math.max(0.12, Math.min(2.2, size[0] / (x1 - x0 + 160), size[1] / (y1 - y0 + 160))) };
  }
  function draw() {
    raf = 0; if (!cv || !cv.isConnected || !cur || !size[0]) return; const c = cur, p = build(c), v = view(c), d = window.devicePixelRatio || 1, g = cv.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(d * v.z, 0, 0, d * v.z, d * (size[0] / 2 - v.x * v.z), d * (size[1] / 2 - v.y * v.z));
    const px = 1 / v.z; [['#2c2c33', 1], ['#a58a59', 2], ['#4fd69c', 2.6]].forEach(([col, w], i) => { g.strokeStyle = col; g.lineWidth = Math.max(w * 0.8, w * px * 0.7); g.stroke(p.E[i]); });
    for (const k of ['of', 'pl', 'ho', 'ok', 'st', 'nx']) if (p.D[k]) { g.fillStyle = COL[k][0]; g.fill(p.D[k]); g.strokeStyle = COL[k][1]; g.lineWidth = Math.max(0.9, px * (k === 'of' ? 0.5 : 1.1)); g.stroke(p.D[k]); }
    const ringAt = (i, col) => { g.strokeStyle = col; g.lineWidth = 2.2 * px; g.beginPath(); g.arc(N[i][4], N[i][5], RAD[N[i][3]] + 5 * px, 0, 7); g.stroke(); };
    hiN.forEach(i => ringAt(i, '#fff')); if (hov >= 0) ringAt(hov, '#fff'); if (c.R.out[0]) ringAt(c.R.out[0].to, '#e7c27d');
    // noms : les prochains objectifs toujours, les autres grands nœuds du build quand on est assez près
    const L = [], put = (i, col, t) => { const w = t.length * 6.4, x = size[0] / 2 + (N[i][4] - v.x) * v.z, y = size[1] / 2 + (N[i][5] - v.y) * v.z + RAD[N[i][3]] * v.z + 15; if (x < -60 || y < 0 || x > size[0] + 60 || y > size[1] + 20 || L.some(o => Math.abs(o[0] - x) < (o[2] + w) / 2 + 4 && Math.abs(o[1] - y) < 15)) return; L.push([x, y, w]); g.fillStyle = col; g.strokeText(t, x, y); g.fillText(t, x, y); };
    g.setTransform(d, 0, 0, d, 0, 0); g.font = '600 12px Inter, "Segoe UI", sans-serif'; g.textAlign = 'center'; g.strokeStyle = 'rgba(10,10,12,.9)'; g.lineWidth = 3.5; g.lineJoin = 'round';
    c.R.out.slice(0, 6).forEach((s, i) => put(s.to, i ? '#e9d3a6' : '#ffdf9e', `${i + 1}. ${txt(s.to, c.cls).n}`));
    if (v.z > 0.55) for (const i of c.big) put(i, c.have.has(i) ? '#8fe9c3' : '#c9b58c', txt(i, c.cls).n);
    if (v.z > 1.1) N.forEach((n, i) => { if ((n[3] === 1 || n[3] === 2) && shown(i, c)) put(i, '#8c8b92', txt(i, c.cls).n); });
  }
  const again = () => { if (!raf) raf = requestAnimationFrame(draw); };
  let last = null;
  function mount(el) {
    box = el.querySelector('.sktw'); if (!box || !last) { cv = null; return; }
    cv = box.querySelector('canvas'); cur = last; hov = -1; hiN = new Set(); hide(); size = [0, 0]; fitBox();
  }
  function fitBox() { if (!box || !cv || !box.isConnected) return; const w = box.clientWidth, h = box.clientHeight, d = window.devicePixelRatio || 1; if (!w || !h) return; if (size[0] !== w || size[1] !== h || cv.width !== Math.round(w * d)) { size = [w, h]; cv.width = Math.round(w * d); cv.height = Math.round(h * d); } draw(); }
  addEventListener('resize', fitBox);

  // ---- colonne de droite ----
  const li = (s, i, c) => { const x = txt(s.to, c.cls); return `<li class="${i ? '' : 'nx'}" data-skn="${s.way.join()}"><em>${i + 1}</em><div><b>${esc(x.n)}</b><span>${pts(s.way.length)}${s.off ? `, dont ${s.off} hors du build` : ''}</span></div></li>`; };
  // points que le perso devrait avoir : niveaux gagnés + récompenses vues dans le journal
  function gap(s, c) { const q = (s.pts || []).reduce((a, x) => a + x.n, 0), due = Math.max(0, (s.charLevel || 1) - 1) + q, n = c.have.size; return due - n >= 4 ? due - n : 0; }
  function mineCard(s, c) {
    const g = s.viewing ? 0 : gap(s, c), when = s.syncLv ? `Code Path of Building lu au niveau ${s.syncLv}, puis journal du jeu.` : "Lus tout seuls dans le journal du jeu, point par point.";
    return `<section class="skm ${g ? 'w' : ''}"><h3>Ton tree<b>${c.have.size}</b></h3><p>${g ? `Il manque environ ${pts(g)}, pas vus ou pas encore dépensés. Si tu les as déjà dépensés, donne ton tree avec ton code.` : when}</p>${s.viewing ? '' : `<button data-sync="go">${g ? 'Donner mon tree' : 'Relire mon tree'}</button><details><summary>Comment faire ?</summary><ol><li>Ce bouton ouvre ta page poe.ninja.</li><li>Clique sur « Copy PoB code ».</li><li>L'overlay lit ton tree dès que le code est copié.</li></ol><p>Perso absent de poe.ninja ? Importe-le dans Path of Building 2, puis copie son code dans « Import/Export Build ». Un lien ne suffit pas : il faut le code.</p></details>`}</section>`;
  }
  function planCard(s, B, c) {
    const btn = `<div class="skb"><button data-bf="pob">Suivre un code PoB</button><button data-bf="show">Changer de build</button></div>`;
    if (!c.want.size) return `<section><h3>Build à suivre</h3><p>${B && B.name && window.BUILD_CUR !== 'none' ? `« ${esc(B.name)} » ne donne pas d'arbre.` : 'Aucun build choisi pour ce perso.'} Copie le code d'un build (« Copy PoB code » sur poe.ninja, ou Path of Building) : l'overlay te montre le chemin à prendre.</p>${s.viewing ? '' : btn}</section>`;
    const stg = B.stages && B.stages[B.stage || 0], head = `<section><h3>Build à suivre<b>${c.done}<small>/${c.want.size}</small></b></h3><p class="skn">${esc(B.name)}${stg ? `<br>Étape : ${esc(stg.label || stg.t || '')}` : ''}</p><div class="skp"><i style="width:${Math.round(c.done / c.want.size * 100)}%"></i></div>${s.viewing ? '' : btn}</section>`;
    if (!c.same) return head + `<section class="skm w"><p>Ce build est pour ${esc(B.cls)}, ton perso est ${esc(s.charClass)} : pas de chemin conseillé.</p></section>`;
    const L = c.R.out, n = L.slice(0, 5), x = n[0] && txt(n[0].to, c.cls);
    return head + (n.length ? `<section class="sknx"><h3>Prochains points</h3>${x ? `<div class="skc" data-skn="${n[0].way.join()}"><b>${esc(x.n)}</b><small>${pts(n[0].way.length)}</small>${x.s.map(y => `<p>${esc(y)}</p>`).join('')}</div>` : ''}<ol class="skli">${n.slice(1).map((y, i) => li(y, i + 1, c)).join('')}</ol><p class="mut">${c.R.inOrder ? 'Ordre du guide.' : "Le build ne donne pas d'ordre : l'overlay prend le plus proche d'abord."}${L.length > 5 ? ` Encore ${PL(L.length - 5, 'étape', 'étapes')} ensuite.` : ''}</p></section>` : `<section class="skm ok"><h3>Tout est pris</h3><p>${stg && (B.stage || 0) < B.stages.length - 1 ? 'Tu peux passer à l\'étape suivante du build.' : 'Ton tree contient tous les points du build.'}</p></section>`)
      + (c.off.length ? `<section class="skm"><p data-skn="${c.off.join()}"><b>${pts(c.off.length)} hors du build</b>, en orange sur l'arbre.</p></section>` : '');
  }
  function render(s, B) {
    const c = last = ctx(s, B), lg = (k, t) => `<span><i style="background:${COL[k][0]};border-color:${COL[k][1]}"></i>${t}</span>`; c.v = (s.charName || '') + '|' + (B ? B.id || B.name : '');
    return `<div class="skt" data-sk="${esc([c.have.size, c.done, c.want.size, c.k.length, hash(c.k)].join('.'))}"><div class="sktw"><canvas></canvas><div class="skz"><button data-skz="1.35" title="Zoomer">+</button><button data-skz="0.74" title="Dézoomer">−</button><button data-skf="all">Tout</button>${c.have.size ? '<button data-skf="mine">Mes points</button>' : ''}${c.R.out.length ? '<button data-skf="next">Prochain</button>' : ''}</div><div class="skg">${lg('ok', 'Pris')}${c.R.out.length ? lg('nx', 'À prendre maintenant') : ''}${c.want.size ? lg('pl', 'Dans le build') : ''}${c.off.length ? lg('ho', 'Hors du build') : ''}</div></div><aside>${planCard(s, B, c)}${mineCard(s, c)}</aside></div>`;
  }
  const hash = t => { let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return h; };
  // prochain passif du build, pour la page du jeu ; null si aucun build ne donne d'arbre
  function next(s, B) { const c = ctx(s, B), x = c.R.out[0]; return x ? { n: txt(x.to, c.cls).n, p: x.way.length } : null; }

  // ---- souris ----
  let tip = null, drag = null; const hide = () => { if (tip) tip.hidden = true; };
  const at = e => { const r = cv.getBoundingClientRect(), v = view(cur), x = v.x + (e.clientX - r.left - size[0] / 2) / v.z, y = v.y + (e.clientY - r.top - size[1] / 2) / v.z; return [x, y, v]; };
  function pick(e) { const [x, y, v] = at(e), m = 7 / v.z; let b = -1, d = 1e9; N.forEach((n, i) => { const q = Math.hypot(n[4] - x, n[5] - y); if (q < d && q < RAD[n[3]] + m && shown(i, cur)) { d = q; b = i; } }); return b; }
  function show(i, e) {
    const c = cur, x = txt(i, c.cls), k = c.R.out.findIndex(s => s.way.includes(i)), ws = c.set[N[i][1]];
    const st = N[i][3] === 4 ? '' : c.have.has(i) ? `<small class="ok">Déjà pris${c.want.size && !c.want.has(i) ? ', hors du build' : ''}</small>` : k >= 0 ? `<small class="nx">${k ? `Étape ${k + 1}` : 'À prendre maintenant'}</small>` : c.want.size ? `<small>${c.want.has(i) ? 'Dans le build' : 'Pas dans le build'}</small>` : '';
    if (!tip) { tip = document.createElement('div'); tip.id = 'skTip'; document.body.appendChild(tip); }
    tip.innerHTML = `${st}<b>${esc(x.n)}</b>${x.s.map(y => `<p>${esc(y)}</p>`).join('')}${ws ? `<p class="mut">Seulement pour le set d'armes ${ws}</p>` : ''}`; tip.hidden = false;
    const w = tip.offsetWidth, h = tip.offsetHeight; tip.style.left = Math.max(8, e.clientX + 18 + w > innerWidth ? e.clientX - w - 18 : e.clientX + 18) + 'px'; tip.style.top = Math.max(8, Math.min(e.clientY + 14, innerHeight - h - 8)) + 'px';
  }
  const live = () => cv && cv.isConnected && cur;
  document.addEventListener('mousedown', e => { if (!live() || e.target !== cv || e.button) return; drag = { x: e.clientX, y: e.clientY, v: { ...view(cur) } }; hide(); });
  addEventListener('mouseup', () => { drag = null; });
  document.addEventListener('mousemove', e => {
    if (!live()) { drag = null; return hide(); }
    if (drag) { V[cur.v] = { ...drag.v, x: drag.v.x - (e.clientX - drag.x) / drag.v.z, y: drag.v.y - (e.clientY - drag.y) / drag.v.z }; return again(); }
    const row = e.target.closest && e.target.closest('.skt [data-skn]'), H = new Set(row ? row.dataset.skn.split(',').map(Number) : []); if ([...H].join() !== [...hiN].join()) { hiN = H; again(); }
    if (e.target !== cv) { if (hov >= 0) { hov = -1; again(); } return hide(); }
    const i = pick(e); if (i !== hov) { hov = i; again(); } i < 0 ? hide() : show(i, e);
  });
  document.addEventListener('wheel', e => { if (!live() || e.target !== cv) return; e.preventDefault(); zoom(e.deltaY < 0 ? 1.18 : 0.85, e); }, { passive: false });
  function zoom(f, e) { const v = view(cur), z = Math.max(0.1, Math.min(3, v.z * f)), [x, y] = e ? at(e) : [v.x, v.y], k = v.z / z; V[cur.v] = { x: x + (v.x - x) * k, y: y + (v.y - y) * k, z }; hide(); again(); }
  document.addEventListener('click', e => {
    const b = live() && e.target.closest && e.target.closest('[data-skz],[data-skf],.skt [data-skn]'); if (!b) return; if (b.dataset.skz) return zoom(+b.dataset.skz);
    if (b.dataset.skf) { fit(cur, b.dataset.skf); return again(); }
    const I = b.dataset.skn.split(',').map(Number), v = view(cur), m = k => I.reduce((a, i) => a + N[i][k], 0) / I.length; V[cur.v] = { x: m(4), y: m(5), z: Math.max(v.z, 0.8) }; again();
  });
  window.SKTREE = { render, mount, next };
})();
