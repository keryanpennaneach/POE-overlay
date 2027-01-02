// Recherches au marché : budget converti au taux du jour, élargissement quand il y a peu de résultats,
// et comparaison du Currency Exchange avec les offres des joueurs. Aucun appel réseau ici.
const cp = o => JSON.parse(JSON.stringify(o));
// monnaies du site : identifiant → nom du jeu (en minuscules, comme les prix de poe.ninja)
const CUR = { exalted: 'exalted orb', divine: 'divine orb', chaos: 'chaos orb', regal: 'regal orb', alch: 'orb of alchemy', annul: 'orb of annulment', vaal: 'vaal orb', mirror: 'mirror of kalandra', chance: 'orb of chance', transmute: 'orb of transmutation', aug: 'orb of augmentation', bauble: "glassblower's bauble", scrap: "armourer's scrap", whetstone: "blacksmith's whetstone", etcher: "arcanist's etcher", gcp: "gemcutter's prism", artificers: "artificer's orb" };
const PAYE = new Set(['aug', 'transmute', 'exalted', 'regal', 'chaos', 'vaal', 'alch', 'divine', 'annul', 'mirror']);   // celles que le filtre de prix du site accepte
const nom = id => CUR[id] || String(id || '').replace(/-/g, ' ');
// un prix du site en exalts, au taux de poe.ninja ; null si cette monnaie n'a pas de taux
function enEx(p, P) { if (!p || !(p.amount >= 0) || p.amount == null) return null; if (p.currency === 'exalted') return +p.amount; const d = P && P.byName[nom(p.currency)]; return d != null && P.exalted > 0 ? p.amount * d * P.exalted : null; }

// ---- Budget ----
// Le site convertit avec ses propres taux, pas toujours ceux du jour : on lui demande un peu plus large,
// puis on ne garde que les annonces dont le prix, converti au taux de poe.ninja, tient dans le budget.
const MARGE = 1.25, r2 = v => Math.round(v * 100) / 100;
// taux absents (poe.ninja injoignable) : rien à convertir, le tri du site reste le seul
const sansTaux = P => !(P && P.exalted > 0 && P.byName['divine orb'] != null && P.byName['chaos orb'] != null);
const dans = (ex, lim, P) => !lim || ex == null && sansTaux(P) || ex != null && (lim.max == null || ex <= lim.max * 1.005) && (lim.min == null || ex >= lim.min * 0.995);
// prix tapé dans une seule monnaie (« 30 chaos ») : limite convertie en exalts, et filtre du site ouvert à toutes les monnaies
// → { q, lim: {min,max} en exalts ou null, sans: nom de la monnaie sans taux connu }
function prixOuvert(q0, P) {
  const q = cp(q0), T = ((q.query.filters || {}).trade_filters || {}).filters, p = T && T.price; if (!p || p.min == null && p.max == null) return { q, lim: null };
  const one = p.option && !/_/.test(p.option), k = one ? enEx({ amount: 1, currency: p.option }, P) : 1; if (k == null) return { q, lim: null, sans: nom(p.option) };
  const lim = {}, M = sansTaux(P) ? 1 : MARGE, sans = sansTaux(P) ? '*' : undefined; if (p.min != null) lim.min = p.min * k; if (p.max != null) lim.max = p.max * k;
  T.price = { ...(one || !p.option ? {} : { option: p.option }), ...(lim.min != null ? { min: r2(lim.min / M) } : {}), ...(lim.max != null ? { max: r2(lim.max * M) } : {}) };
  return { q, lim, sans };
}

// ---- Élargir ----
// q → recherches de plus en plus larges, avec ce qui change, en clair. Le prix, le type d'objet, le niveau et les attributs demandés ne bougent jamais.
const VENTE = 'vente en personne comprise', bas = (v, k) => v > 0 && v <= 5 ? v : v > 0 ? Math.floor(v * k) : v;   // « +3 niveaux » n'est jamais baissé
function etapes(q0) {
  const Q = q0.query, A = (Q.stats || []).filter(g => g.type === 'and' && g.filters.some(f => !f.disabled)), one = A.length === 1 && !(Q.stats || []).some(g => g.type === 'count'), n = one ? A[0].filters.length : 0, eq = Object.keys(((Q.filters || {}).equipment_filters || {}).filters || {}).length;
  const mins = (Q.stats || []).some(g => /^(and|count|weight)$/.test(g.type) && (g.filters.some(f => f.value && f.value.min > 5) || g.type === 'weight' && g.value && g.value.min > 1)) || eq > 0, vente = Q.status && Q.status.option === 'securable';
  const mk = (k, lose) => {
    const q = cp(q0); if (vente) q.query.status = { option: 'available' };
    const E = ((q.query.filters || {}).equipment_filters || {}).filters || {}; for (const e in E) if (E[e].min) E[e].min = r2(E[e].min * k);
    for (const g of q.query.stats || []) { if (!/^(and|count|weight)$/.test(g.type)) continue; if (g.type === 'weight') { if (g.value && g.value.min) g.value.min = Math.max(1, Math.floor(g.value.min * k)); continue; }
      for (const f of g.filters) if (f.value && f.value.min) f.value.min = bas(f.value.min, k);
      if (lose && g.type === 'and' && g.filters.length > 1) { g.type = 'count'; g.value = { min: Math.max(1, g.filters.length - lose) }; } }
    return q;
  };
  const S = []; if (mins || vente) S.push([mk(mins ? 0.8 : 1, 0), [mins ? 'valeurs jusqu\'à 20 % plus basses' : '', vente ? VENTE : '']]);
  if (n > 1) S.push([mk(mins ? 0.8 : 1, 1), ['une stat en moins', mins ? 'valeurs plus basses' : '', vente ? VENTE : '']]);
  if (n > 3) S.push([mk(mins ? 0.65 : 1, Math.floor(n / 2)), ['la moitié des stats suffit', mins ? 'valeurs plus basses' : '', vente ? VENTE : '']]);
  return S.map(([q, t]) => ({ q, txt: t.filter(Boolean).join(', ') }));
}

// ---- Currency Exchange et offres des joueurs ----
const demande = (id, have) => ({ engine: 'new', query: { status: { option: 'online' }, have: (have || ['exalted', 'chaos', 'divine']).filter(x => x !== id), want: [id] }, sort: { have: 'asc' } });
// offres lues → prix d'une unité en exalts, de la moins chère à la plus chère. Une première offre isolée est souvent un leurre : on compare avec la 3e.
function offres(j, P) {
  const L = []; for (const r of Object.values((j && j.result) || {})) for (const o of ((r && r.listing) || {}).offers || []) { const x = o.exchange, i = o.item; if (!x || !i || !(i.amount > 0) || i.stock === 0) continue; const e = enEx({ amount: x.amount, currency: x.currency }, P); if (e != null && e > 0) L.push({ ex: e / i.amount, p: { amount: x.amount / i.amount, currency: x.currency } }); }
  return resume(L, (j && j.total) || L.length);
}
// annonces d'une pile entière dans un onglet de vente : prix divisé par la taille de la pile
function piles(R, P) {
  const L = []; for (const r of R || []) { const p = r && r.listing && r.listing.price, n = (r && r.item && r.item.stackSize) || 1, e = enEx(p, P); if (e != null && e > 0) L.push({ ex: e / n, p: { amount: p.amount / n, currency: p.currency } }); }
  return resume(L, L.length);
}
function resume(L, total) { if (!L.length) return null; L.sort((a, b) => a.ex - b.ex); return { n: L.length, total, first: L[0].ex, ex: L[Math.min(2, L.length - 1)].ex }; }
// trade : prix entre joueurs, ce : Currency Exchange, en exalts pour une unité
function verdict(ce, trade) {
  if (!(ce > 0) || !(trade > 0)) return null; const d = (trade / ce - 1) * 100;
  return { pct: Math.round(Math.abs(d)), side: Math.abs(d) < 5 ? 'egal' : d > 0 ? 'ce' : 'trade' };   // side : là où c'est le moins cher
}
module.exports = { PAYE, nom, enEx, MARGE, sansTaux, dans, prixOuvert, etapes, demande, offres, piles, verdict };
