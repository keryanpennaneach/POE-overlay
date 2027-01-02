// Fiche complète d'une annonce du marché, montrée au survol comme sur le site de trade.
// lire() tourne dans core.js sur l'annonce reçue ; html() et le survol dans la fenêtre. Aucune requête en plus.
(() => {
  const clean = x => String(x && x.description != null ? x.description : x ?? '').replace(/\[(?:[^|\]]*\|)?([^\]]*)\]/g, '$1');
  const COUL = { 1: 'a', 4: 'f', 5: 'c', 6: 'l', 7: 'x' };   // couleur des valeurs sur le site : bonus, feu, froid, foudre, chaos
  const ELS = ['Fire', 'Cold', 'Lightning'];
  // une propriété → [[texte, couleur], ...] ; « {0} » marque la place d'une valeur
  function prop(p) {
    const V = (p.values || []).map(v => [clean(v[0]), COUL[v[1]] || 'b']), n = clean(p.name);
    if (/\{\d\}/.test(n)) return n.split(/(\{\d\})/).filter(Boolean).map(s => { const m = /^\{(\d)\}$/.exec(s); return m ? V[+m[1]] || ['', ''] : [s, '']; });
    if (!V.length) return [[n, '']];
    const vals = V.flatMap((v, i) => i ? [[', ', ''], v] : [v]); if (!n) return vals;
    return p.displayMode === 1 ? [...vals, [' ' + n, '']] : [[n + (p.type === 62 ? ' ' : ': '), ''], ...vals];
  }
  // une ligne de mod → [texte, paliers, genre]
  const mod = (m, k) => [clean(m), [...new Set(((m && m.mods) || []).map(x => x.tier).filter(Boolean))].join('+'), k || (/^(fractured|desecrated|crafted)$/.test((m && m.domain) || '') ? m.domain[0] : '')];
  // total des résistances élémentaires, sans les runes ; rien s'il ne vient que d'une ligne simple
  function totaux(L) {
    const R = { Fire: 0, Cold: 0, Lightning: 0 }, N = { Fire: 0, Cold: 0, Lightning: 0 };
    for (const l of L.flatMap(x => x.split('\n'))) { const m = /^([+-]?\d+)% to (all Elemental|[\w ]+?) Resistances?$/.exec(l); if (m) for (const e of ELS) if (m[2] === 'all Elemental' || m[2].split(' and ').includes(e)) { R[e] += +m[1]; N[e]++; } }
    const sg = v => (v < 0 ? '' : '+') + v, T = ELS.filter(e => N[e] > 1).map(e => `${sg(R[e])}% total to ${e} Resistance`);
    if (ELS.filter(e => N[e]).length > 1) T.push(`${sg(R.Fire + R.Cold + R.Lightning)}% total Elemental Resistance`);
    return T;
  }
  function lire(it) {
    if (!it) return null; const G = (k, c) => (it[k] || []).map(m => mod(m, c)), vu = new Set();
    const own = ['fracturedMods', 'explicitMods', 'craftedMods', 'desecratedMods'].flatMap(k => G(k)).filter(x => !vu.has(x[0]) && vu.add(x[0]));
    const req = (it.requirements || []).map(prop).flatMap((x, i) => i ? [[', ', ''], ...x] : x);
    return {
      n: it.name ? [it.name, it.typeLine || it.baseType] : [it.typeLine || it.baseType], p: (it.properties || []).map(prop), lv: it.ilvl || 0, req,
      m: [[...G('enchantMods', 'e'), ...G('runeMods', 'r')], G('implicitMods', 'i'), [...(it.grantedSkills || []).map(s => [prop(s).map(x => x[0]).join(''), '', '']), ...own]].filter(x => x.length),
      t: totaux([...(it.implicitMods || []), ...(it.enchantMods || [])].map(clean).concat(own.map(x => x[0]))), rn: (it.runeMods || []).some(m => /Resistance/.test(clean(m))) ? 1 : 0,
      f: [it.identified === false && 'Unidentified', it.corrupted && 'Corrupted', (it.mirrored || it.duplicated) && 'Mirrored'].filter(Boolean),
    };
  }
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const attr = c => c.fiche ? ` data-an="${esc(JSON.stringify({ ...c.fiche, r: c.rarity, pr: c.price && c.price.amount != null ? c.price.amount + ' ' + c.price.currency : '' }))}"` : '';
  function html(F) {
    const seg = S => S.map(([t, c]) => c ? `<b class="v-${esc(c)}">${esc(t)}</b>` : esc(t)).join(''), bloc = h => h ? `<div class="anb">${h}</div>` : '';
    const lig = ([t, p, k]) => `<div class="anm${k ? ' k-' + esc(k) : ''}"><i class="${esc(p[0] || '')}">${esc(p)}</i><span>${esc(t).replace(/\n/g, '<br>')}</span></div>`;
    return `<div class="anh ${esc(String(F.r || 'Normal').toLowerCase())}">${F.n.map(x => `<div>${esc(x)}</div>`).join('')}</div>`
      + bloc(F.p.map(x => `<div>${seg(x)}</div>`).join(''))
      + bloc((F.lv ? `<div>Item Level: <b class="v-b">${esc(F.lv)}</b></div>` : '') + (F.req.length ? `<div>Requires: ${seg(F.req)}</div>` : ''))
      + F.m.map(L => bloc(L.map(lig).join(''))).join('')
      + bloc(F.t.map(x => `<div>${esc(x)}${F.rn ? ' (sans les runes)' : ''}</div>`).join(''))
      + bloc(F.f.map(x => `<div class="anf">${esc(x)}</div>`).join(''))
      + (F.pr ? `<div class="anb anp">Prix : ${esc(F.pr)}</div>` : '');
  }
  const API = { lire: it => { try { return lire(it); } catch (e) { return null; } }, html, attr };   // une annonce inattendue perd sa fiche, pas la recherche
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  window.ANNONCE = API;
  let el = null, cur = '';
  const cacher = () => { if (el) el.style.display = 'none'; cur = ''; };
  const survol = e => {
    const o = e.target.closest && e.target.closest('.offer[data-an]'); if (!o) return cacher();
    if (!el) { el = document.createElement('div'); el.id = 'anTip'; document.body.appendChild(el); }
    if (cur !== o.dataset.an) { cur = o.dataset.an; el.innerHTML = html(JSON.parse(cur)); }
    el.style.display = 'block'; const w = el.offsetWidth, h = el.offsetHeight, x = e.clientX + 18;
    el.style.left = Math.max(8, x + w > innerWidth - 8 ? e.clientX - w - 18 : x) + 'px';   // à gauche de la souris s'il n'y a pas la place à droite
    el.style.top = Math.max(8, Math.min(innerHeight - h - 8, e.clientY - 40)) + 'px';
  };
  document.addEventListener('mousemove', survol); document.addEventListener('mouseover', survol);
  document.addEventListener('mouseleave', cacher); document.addEventListener('scroll', cacher, true); window.addEventListener('blur', cacher);
})();
