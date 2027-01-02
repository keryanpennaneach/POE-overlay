// « À améliorer » : trouver des objets qui améliorent vraiment CE perso.
// 1) lignes() : tout ce qui peut sortir sur la pièce à ce niveau ; 2) le moteur mesure ce que chacune rapporte au perso ;
// 3) requetes() : recherche classée par ces gains, dans le budget ; 4) mieux() : on ne garde que les annonces meilleures que la pièce portée.
// Aucun appel réseau ici.
const path = require('path');
const PF = require(path.join(__dirname, 'app', 'profil.js')), ECH = require(path.join(__dirname, 'app', 'echange.js')), TC = require(path.join(__dirname, 'tradecheck.js'));
const CLS = { casque: 'Helmet', torse: 'Body Armour', gants: 'Gloves', bottes: 'Boots', amulette: 'Amulet', anneau1: 'Ring', anneau2: 'Ring', ceinture: 'Belt' };
const ONE = { Quarterstaves: 'Quarterstaff', Staves: 'Staff', Foci: 'Focus' };
// sans effet sur les dégâts ni la survie calculés : inutile de les mesurer
const SKIP = /minion|allies|companion|thorns|flask|charm|light radius|requirement|rarity of items|stun|ailment|bleed|poison duration|regenerat|per enemy killed|recoup|leech|gold|experience|presence|chance to (?:gain|not)|^#% increased (?:mana|life) |totem|projectile speed|reload|ammunition/;
const ELR = /^#% to (fire|cold|lightning) resistance$/, LOCAL = /^(?:#% increased (?:armour|evasion|energy shield)|# to (?:armour|evasion rating|maximum energy shield))/;
const tpl = l => l.replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, '#').replace(/\+?-?\d+(?:\.\d+)?/g, '#').replace(/\+#/g, '#').toLowerCase();
const mid = x => x.replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, (m, a, b) => { const v = (+a + +b) / 2; return String(/\./.test(a + b) ? Math.round(v * 10) / 10 : Math.round(v)); });
const val = l => { const n = (l.match(/\d+(?:\.\d+)?/g) || []).map(Number); return n.length > 1 && /^adds # to #/.test(tpl(l)) ? (n[0] + n[1]) / 2 : n[0] || 0; };
const plain = l => l.trim().replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, '').replace(/\s*\((implicit|rune|enchant|crafted|desecrated|fractured|augmented)\)\s*$/i, '');
const clsOf = (slot, P) => { const c = slot === 'arme' ? P.arme : slot === 'carquois' ? P.off : ''; return CLS[slot] || ONE[c] || String(c || '').replace(/s$/, ''); };
const martial = (slot, P) => /^weapon/.test(TC.catOf(slot, P) || '') && !PF.CASTER.test(slot === 'arme' ? P.arme : P.off);
function nom(t) { for (const k in PF.STAT) if (PF.STAT[k][0].split('|')[1] === t) return PF.STAT[k][2]; const m = ELR.exec(t); return m ? 'Résistance ' + { fire: 'feu', cold: 'froid', lightning: 'foudre' }[m[1]] : { '# to dexterity': 'Dextérité', '# to strength': 'Force', '# to intelligence': 'Intelligence', '# to accuracy rating': 'Précision', '# to maximum life': 'Vie', '# to maximum mana': 'Mana', '#% increased critical hit chance': 'Critique', '#% increased critical damage bonus': 'Dégâts critiques', '# to evasion rating': 'Évasion', '#% increased evasion rating': 'Évasion %', '#% to chaos resistance': 'Rés. chaos', '#% to all elemental resistances': 'Toutes résistances', '#% increased movement speed': 'Vitesse de déplacement' }[t] || t.replace(/# to # /, '').replace(/#%? ?(?:to |of |increased )?/, '').replace(/^./, c => c.toUpperCase()); }

// lignes possibles sur cette pièce au niveau du perso : [{ t, line, v, id, name }], et la base qui sert à les mesurer
function lignes(slot, P, lv, DB, map, only) {
  const ally = P.kind === 'm' || P.ally, skip = t => only ? !only.test(t) : ally && /minion|allies|companion/.test(t) ? false : SKIP.test(t);
  const c = clsOf(slot, P), B = (DB.bases || []).filter(b => b.c === c && (b.r || 0) <= lv && !b.tg.some(x => /^genesis_tree/.test(x))); if (!B.length) return null;
  const tags = [...new Set(B.map(b => b.tg.join(' ')))].map(x => x.split(' ')), arm = /^armour\.(?!quiver)/.test(TC.catOf(slot, P) || '');
  const can = m => tags.some(T => { for (const [k, w] of m.w) if (T.includes(k)) return w > 0; return false; }), G = {};
  for (const m of Object.values(DB.mods || {})) { if (m.l > lv || /\n/.test(m.x) || !/\d/.test(m.x) || !can(m)) continue; const t = tpl(m.x); if (skip(t)) continue; (G[t] = G[t] || []).push(m); }
  const S = ECH.SITE, L = [];
  for (const t in G) {
    const T = G[t].sort((a, b) => b.l - a.l), m = T[1] || T[0], line = mid(m.x), r = ELR.exec(t);   // jet moyen du 2e meilleur tier : trouvable
    const id = t === '#% increased movement speed' ? map['pseudo|#% increased movement speed'] : r ? map[S[{ lightning: 'light' }[r[1]] || r[1]]] : t === '# to maximum life' ? map[S.life] : t === '#% to chaos resistance' ? map[S.chaos] : /^# to (strength|dexterity|intelligence)$/.test(t) ? map['pseudo|# total ' + t.slice(2)] : (arm && LOCAL.test(t) && map['explicit|' + t + ' (local)']) || map['explicit|' + t];
    if ((id || only) && !/^#% to all elemental/.test(t)) L.push({ t, line, v: val(line), id, name: nom(t), side: m.t, grp: m.g });
  }
  const b = B.filter(x => !/^Rune(forged|mastered)/.test(x.n)).sort((a, x) => (x.r || 0) - (a.r || 0))[0] || B[0];
  return { L, base: b.n, text: l => `Rarity: Rare\nMesure\n${b.n}\n--------\nItem Level: ${lv}\n--------\n${l || '+1 to Stun Threshold'}\n` };
}
// note d'un calcul du moteur : dégâts (moyenne packs et boss) et survie, en % de la situation actuelle
const pct = (a, c) => c ? ((a || 0) / c - 1) * 100 : 0;
function effet(r, main, boss) {
  const packs = pct(r.new.CombinedDPS, r.base.CombinedDPS), k = boss && boss !== main ? (r.skills || []).find(x => x.n === boss && x.base > 0) : null, b = k ? pct(k.new, k.base) : null;
  const dps = b == null ? packs : (packs + b) / 2, ehp = pct(r.new.TotalEHP, r.base.TotalEHP); return { packs, boss: b, dps, ehp, s: dps + ehp * 0.8 };
}
// R : effets mesurés dans l'ordre de F.L, Z : pièce vide → stats qui rapportent, la meilleure en premier. u = gain par point
function classe(F, R, Z, slot, map) {
  let L = F.L.map((x, i) => { const e = R[i]; if (!e || !x.v) return null; const ms = x.t === '#% increased movement speed' ? x.v * 0.6 : 0, g = e.s - Z.s + ms; return { ...x, g, u: g / x.v, dps: e.dps - Z.dps, ehp: e.ehp - Z.ehp }; }).filter(x => x && x.g > 0.3);
  // les trois résistances rapportent à peu près pareil : une seule stat (le total), pour laisser de la place aux autres
  const E = L.filter(x => ELR.test(x.t)).sort((a, b) => b.g - a.g), tot = map['pseudo|#% total elemental resistance'] || map['pseudo|#% total to elemental resistance'];
  if (E.length > 1 && tot && E[E.length - 1].g > E[0].g * 0.4) { const n = E.length, m = k => E.reduce((a, x) => a + x[k], 0) / n; L = L.filter(x => !E.includes(x)); L.push({ t: 'res', line: '', v: m('v'), id: tot, name: 'Résistances', g: m('g') * 1.5, u: m('u'), dps: m('dps'), ehp: m('ehp') * 1.5 }); }
  else if (E.length > 1) L = L.filter(x => !E.slice(1).includes(x));
  const seen = new Set(); return L.sort((a, b) => b.g - a.g).filter(x => !seen.has(x.id) && seen.add(x.id));
}
// ce que la pièce portée a déjà de chaque stat cherchée (implicites et runes comptés seulement dans les totaux du site)
function porte(text, W) {
  const G = ECH.gives(text), o = {}; for (const w of W) { const r = ELR.exec(w.t);
    o[w.id] = w.t === 'res' ? G.fire + G.cold + G.light : r ? G[{ lightning: 'light' }[r[1]] || r[1]] : w.t === '# to maximum life' ? G.life : w.t === '#% to chaos resistance' ? G.chaos : w.t === '#% increased movement speed' ? G.ms : String(text || '').split(/\r?\n/).filter(l => !/^\s*\{|\((?:implicit|rune)\)\s*$/.test(l)).map(plain).filter(l => tpl(l) === w.t).reduce((a, l) => a + val(l), 0); }
  return o;
}
// C : { slot, P, lv, text, ech, W (classe), max (budget en exalts ou null), slim 0-3, map, cats }
// → { q, mode, used, keep, have } ; slim : plus court quand le site refuse la longueur
function requete(C) {
  const { slot, P, lv, map } = C, cat = TC.catOf(slot, P), slim = C.slim || 0, K = ((C.ech || {}).keep || []).filter(x => map[ECH.SITE[x.k]]), A = (C.ech || {}).after || null;
  const arm = /^armour\.(?!quiver)/.test(cat), mar = martial(slot, P), min = (id, v) => ({ id, value: { min: Math.max(1, Math.floor(v)) } });
  const low = A && (arm || /^weapon/.test(cat)) ? [['S', 'str'], ['D', 'dex'], ['I', 'int']].filter(([k]) => A[k] < 2 * lv + 10).sort((a, b) => A[a[0]] - A[b[0]]).slice(0, mar ? Math.max(1, 3 - slim) : slim > 2 ? 0 : slim ? 1 : 2) : [];
  const req = { lvl: { max: lv } }; for (const [k, n] of low) req[n] = { max: Math.max(0, Math.floor(A[k])) };
  const q = { status: { option: 'securable' }, stats: [], filters: { type_filters: { filters: { category: { option: cat } } }, req_filters: { filters: req } } }, out = { query: q, sort: {} };
  if (C.max > 0) q.filters.trade_filters = { filters: { price: { max: Math.round(C.max * 100) / 100 } } };   // sans currency = « Exalted Orb Equivalent » : toutes les annonces, converties par le site
  const hard = K.filter(x => ECH.isAttr(x.k) || x.k === 'spirit');
  if (mar) { const d = TC.weaponDps(C.text || ''), have = d ? d.all : 0; q.filters.equipment_filters = { filters: { dps: { min: Math.max(1, Math.ceil(have * 1.02)) } } }; const k = hard.concat(K.filter(x => !hard.includes(x))).slice(0, Math.max(0, 2 - slim)); q.stats = [{ type: 'and', filters: k.map(x => min(map[ECH.SITE[x.k]], x.min)) }]; out.sort = { dps: 'desc' }; return { q: out, mode: 'arme', used: [], keep: k, have: Math.round(have) }; }
  const W = C.W || []; if (!W.length) return null;
  if (hard.length) {   // attribut ou Spirit indispensable : des minimums, classés par la stat la plus rentable
    const k = hard.slice(0, 2), ids = new Set(k.map(x => map[ECH.SITE[x.k]])), U = W.filter(w => !ids.has(w.id)).slice(0, slim ? 1 : 2), o = porte(C.text, U); if (!U.length) return null;
    q.stats = [{ type: 'and', filters: [...k.map(x => min(map[ECH.SITE[x.k]], x.min)), ...U.map((w, i) => min(w.id, i ? Math.max(1, o[w.id] * 0.7) : Math.max(1, o[w.id] + 1)))] }]; out.sort = C.plain ? { price: 'desc' } : { ['stat.' + U[0].id]: 'desc' }; return { q: out, mode: 'min', used: U, keep: k, have: 0 }; }
  // que des dégâts en tête alors que la pièce portée protège : la dernière place va à la survie, sinon tout ce qu'on trouve la fait tomber
  let U = W.slice(0, slim ? 2 : 3); const prot = w => w.ehp > w.dps, S = U.some(prot) ? null : (K.some(x => ECH.isRes(x.k)) && W.find(w => w.t === 'res' || ELR.test(w.t))) || (ECH.gives(C.text).life && W.find(w => w.t === '# to maximum life')); if (S) U = [...U.slice(0, -1), S];
  const o = porte(C.text, U), f = 10 / Math.max(...U.map(w => w.u)), wt = w => Math.max(0.01, Math.round(w.u * f * 100) / 100);
  const have = U.reduce((a, w) => a + o[w.id] * wt(w), 0);
  q.stats = [{ type: 'weight', filters: U.map(w => ({ id: w.id, value: { weight: wt(w) } })), value: { min: Math.max(1, Math.ceil(have * 1.05)) } }]; out.sort = { 'statgroup.0': 'desc' };
  return { q: out, mode: 'poids', used: U, keep: [], have: Math.round(have) };
}
// peu de résultats avec la première recherche : une deuxième, sous un autre angle. C et U : voir requete ; total : annonces de la première
// armure : les plus hautes défenses, avec les lignes à garder ; ailleurs : mêmes lignes, minimums plus bas
function autre(C, U, total) {
  const cat = TC.catOf(C.slot, C.P) || '', q = JSON.parse(JSON.stringify(U.q)), map = C.map; q.query.status = { option: 'available' };
  if (/^armour\.(?!quiver)/.test(cat)) {
    const D = (TC.extras(C.text || '').noRune || {}).def || {}, k = t => /energy shield/.test(t) ? 'es' : /evasion/.test(t) ? 'ev' : /armour/.test(t) ? 'ar' : '', w = (C.W || []).find(x => k(x.t)), d = w ? k(w.t) : (Object.entries(D).filter(x => x[1]).sort((a, b) => b[1] - a[1])[0] || [])[0]; if (!d) return null;
    const ms = map['pseudo|#% increased movement speed'], F = ((C.ech || {}).keep || []).filter(x => map[ECH.SITE[x.k]]).slice(0, 2).map(x => ({ id: map[ECH.SITE[x.k]], value: { min: Math.max(1, Math.floor(x.min)) } })); if (C.slot === 'bottes' && ms) F.unshift({ id: ms, value: { min: ECH.gives(C.text).ms || 10 } });
    q.query.stats = [{ type: 'and', filters: F }]; q.query.filters.equipment_filters = { filters: { [d]: { min: Math.max(1, Math.round((D[d] || 0) * 1.05)) } } }; q.sort = { [d]: 'desc' };
    return { q, txt: { es: 'le plus de bouclier d\'énergie', ev: 'le plus d\'évasion', ar: 'le plus d\'armure' }[d] + ', vente en personne comprise' };
  }
  if (total >= 20) return null;
  if (U.mode !== 'arme') for (const g of q.query.stats) { if (g.type === 'weight') g.value.min = Math.max(1, Math.floor(g.value.min * 0.5)); else { const K = new Set(U.keep.map(x => map[ECH.SITE[x.k]])); for (const f of g.filters) if (!K.has(f.id) && f.value && f.value.min) f.value.min = Math.max(1, Math.floor(f.value.min * 0.5)); } }
  return { q, txt: (U.mode === 'arme' ? '' : 'minimums plus bas, ') + 'vente en personne comprise' };
}
// une annonce vaut le coup si elle améliore sans rien abîmer : pas de résistance qui s'effondre, pas d'attribut qui manque, pas plus lent
function mieux(c, slot, text) {
  if (c.dps == null) return false;
  if ((c.ech || []).some(x => x.bad)) return false;
  if (slot === 'bottes' && ECH.gives(c.text).ms < ECH.gives(text).ms) return false;
  return c.dps > -2 && c.ehp > -2 && c.dps + c.ehp * 0.8 >= 2;
}
const note = c => (c.dps || 0) + (c.ehp || 0) * 0.8;
module.exports = { lignes, effet, classe, requete, autre, mieux, note, martial, porte, tpl, val };
