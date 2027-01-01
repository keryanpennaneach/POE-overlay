// Prix du marché pour tout ce qui n'est ni arme, ni armure, ni bijou : coins de l'Assassin, tablets, maps, flasques, charmes, reliques…
// (aucun appel réseau ici). Rend des recherches de la plus proche à la plus large ; jamais « n'importe quel objet du même type ».
const num = (t, re) => { const m = re.exec(t); return m ? +m[1].replace(/,/g, '') : null; };
const clean = l => l.replace(/(\d)\((-?[\d.]+)-(-?[\d.]+)\)/g, '$1').replace(/\s*\((implicit|crafted|desecrated|fractured|augmented|enchant|rune)\)\s*$/i, '').replace(/ — Unscalable Value$/i, '').trim();
const norm = s => s.toLowerCase().replace(/\s*\n\s*/g, '\n').trim();
const lo = v => v >= 10 ? Math.floor(v * 0.85) : v >= 1 ? Math.max(1, Math.floor(v * 0.9)) : v;
// lignes de service du jeu, qui ne sont pas des stats
const NOISE = /^(Item Level|Requires|Requirements|Level|Sockets|Stack Size|Quality|Corrupted|Unidentified|Mirrored|Limited to|Radius|Rarity|Item Class|Note|Area Level|Waystone Tier|Monster Level|Number of|Currently has|Consumes|Recovers)\b/;
// une ligne du jeu → l'identifiant du site. Certains chiffres font partie du texte (« once every 6 seconds ») : on essaie toutes les combinaisons.
function findStat(line, kinds, idx) {
  for (const [txt, sign] of [[line, 1], ...(/\breduced\b/.test(line) ? [[line.replace(/\breduced\b/, 'increased'), -1]] : []), ...(/\bless\b/.test(line) ? [[line.replace(/\bless\b/, 'more'), -1]] : [])]) {
    const N = [...txt.matchAll(/[+-]?\d+(?:\.\d+)?/g)]; if (N.length > 6) continue;
    for (let m = (1 << N.length) - 1; m >= 0; m--) {
      let s = '', p = 0; const v = []; N.forEach((x, i) => { s += txt.slice(p, x.index); if (m >> i & 1) { s += '#'; v.push(+x[0]); } else s += x[0]; p = x.index + x[0].length; }); s = norm(s + txt.slice(p));
      const S = [s, s.replace(/\badditional (\w+)\b/, 'additional $1s'), s.replace(/# (\w+?)\b/, '# $1s')];
      for (const k of kinds) for (const c of S) { const id = idx[k + '|' + c]; if (id) { const a = v.length > 1 && /# to #/.test(s) ? (v[0] + v[1]) / 2 : v[0]; return { id, v: a == null ? null : a * sign }; } }
    }
  }
  // le site écrit parfois autrement : « an additional Shrine » pour « 2 additional Shrines », « area » pour « map », singulier pour pluriel
  for (const [txt, one] of [[line, 0], ['100% chance to ' + line, 1]]) { const c = canon(txt); for (const k of kinds) { const e = idx[CAN][k + '|' + c]; if (!e) continue; const m = /[+-]?\d+(?:\.\d+)?/.exec(txt); return { id: e.id, v: e.num && m && !one ? (e.neg ? Math.abs(+m[0]) : +m[0]) : null }; } }
  return null;
}
const CAN = Symbol('canon'), canon = s => norm(s).replace(/\s*\((?:gold piles|global|local)\)$/, '').replace(/[+-]?(?:\d+(?:\.\d+)?|#)|\b(?:an?|one)\b/g, '#').replace(/\barea\b/g, 'map').replace(/([a-z]{2,})s\b/g, '$1');
const indexes = new WeakMap();
const index = map => { let o = indexes.get(map); if (!o) { o = {}; for (const k in map) { const n = k.replace(/\|([\s\S]*)$/, (_, t) => '|' + norm(t)); if (!o[n]) o[n] = map[k]; } const C = o[CAN] = {}; for (const k in o) { const i = k.indexOf('|'), c = k.slice(0, i + 1) + canon(k.slice(i + 1)); if (!C[c]) C[c] = { id: o[k], num: k.includes('#'), neg: k.includes('-#') }; } indexes.set(map, o); } return o; };
function mods(text) {
  const out = [], braces = /^\{ .*Modifier/m.test(text), S = text.split(/\r?\n/).map(l => l.trim()); let cur = null, sec = 0;
  for (const l of S) {
    if (/^-{4,}/.test(l)) { cur = null; sec++; continue; } if (!l) continue;
    if (/^\{/.test(l)) { cur = { kind: /Implicit/.test(l) ? 'implicit' : /Enchant/.test(l) ? 'enchant' : 'explicit', suf: /Suffix/.test(l), name: (/"([^"]+)"/.exec(l) || [])[1] || '', lines: [] }; out.push(cur); continue; }
    if (cur) cur.lines.push(l); else if (!braces && sec > 0 && !NOISE.test(l) && /\d|^(Gain|Your|You|Map|Adds)/.test(l)) out.push({ kind: /\(implicit\)$/.test(l) ? 'implicit' : 'explicit', suf: false, name: '', lines: [l] });
  }
  return out;
}
// recherches sans doublon, chacune avec ce qu'elle compare, en clair
// prix en exalted, chaos ou divine d'abord : le site classe mal les autres monnaies (« 5 orb of chance », soit 150 ex, passait avant 50 ex)
const PAY = q => { const c = JSON.parse(JSON.stringify(q)); c.query.filters.trade_filters = { filters: { price: { option: 'exalted_chaos_divine' } } }; return c; };
function done(R, A0) { const A = A0.flatMap(([q, n], i) => i ? [[PAY(q), n]] : [[PAY(q), n], [q, [n, 'payé dans une autre monnaie'].filter(Boolean).join(', ')]]), seen = new Set(), a = A.filter(([q]) => { const k = JSON.stringify(q); return !seen.has(k) && seen.add(k); }); return { ...R, q: a[0][0], alts: a.map(x => x[0]), notes: a.map(x => x[1]) }; }
function build(text, map, types) {
  const L = text.split(/\r?\n/).map(l => l.trim()), cls = (L.find(l => /^Item Class:/.test(l)) || '').slice(11).trim(), rar = (/^Rarity: (\w+)/m.exec(text) || [])[1] || '';
  const head = []; for (const l of L) { if (/^-{4,}/.test(l)) break; if (l && !/^(Item Class|Rarity):/.test(l)) head.push(l.replace(/^(Superior|Exceptional) /, '')); }
  const unid = /^Unidentified$/m.test(text), T = new Set(types || []), full = head[head.length - 1] || '';
  let type = T.has(full) ? full : '';
  // objet magique : la base est au milieu du nom, on garde la plus longue connue du site
  if (!type) for (const t of T) if (t.length > type.length) { const i = full.indexOf(t); if (i >= 0 && !/\w/.test(full[i - 1] || ' ') && !/\w/.test(full[i + t.length] || ' ')) type = t; }
  if (!type) return { err: 'nostat' };
  const idx = index(map), mk = (stats, map_, soft) => {
    const q = { status: { option: 'securable' }, type, filters: {}, stats: stats.length ? stats : [{ type: 'and', filters: [] }] }, misc = {};
    if (/^(Normal|Magic|Rare)$/.test(rar)) q.filters.type_filters = { filters: { rarity: { option: unid || rar === 'Normal' && /^Waystone/.test(type) ? rar.toLowerCase() : 'nonunique' } } };
    if (unid) misc.identified = { option: 'false' };
    const al = num(text, /^Area Level: (\d+)/m); if (al) misc.area_level = { min: soft ? al - 3 : al };
    if (Object.keys(misc).length) q.filters.misc_filters = { filters: misc };
    if (map_ && Object.keys(map_).length) q.filters.map_filters = { filters: map_ };
    return { query: q, sort: { price: 'asc' } };
  };
  if (unid || !/^(Magic|Rare|Normal)$/.test(rar)) return done({ type, unid, off: [], miss: [], used: 1 }, [[mk([], null), unid ? 'non identifié' : ''], ...(/^Area Level/m.test(text) ? [[mk([], null, 1), 'niveau de zone proche']] : [])]);
  const F = [], off = [], miss = []; let lost = false;
  for (const M of mods(text)) {
    const ls = M.lines.map(clean).filter(l => l && !/^\(.*\)$/.test(l)), kinds = M.kind === 'explicit' ? ['explicit', 'desecrated', 'sanctum'] : [M.kind];
    // utilisations restantes d'une tablet : comptées à part
    const body = ls.filter(l => !/uses? remaining$/.test(l)); if (!body.length) continue;
    const whole = body.length > 1 && findStat(body.join('\n'), kinds, idx);
    for (const [l, f] of whole ? [[body.join(' '), whole]] : body.map(l => [l, findStat(l, kinds, idx)])) { if (M.kind !== 'explicit') { if (f) off.push({ id: f.id, value: {} }); continue; } if (f) F.push({ ...f, suf: M.suf, l }); else { miss.push(l); if (M.suf) lost = true; } }
  }
  const val = (f, k) => f.v == null || !k ? {} : f.v < 0 ? { max: Math.ceil(f.v * k) } : { min: k === 1 ? f.v : f.v >= 10 && k < 0.8 ? Math.floor(f.v * k) : lo(f.v) };
  const fl = (A, k) => A.map(f => ({ id: f.id, value: val(f, k) })), and = f => ({ type: 'and', filters: f });
  const R = { type, off, miss, used: F.length || 1 };
  // coin de l'Assassin : le suffixe (le passif d'une autre classe) fait le prix, il n'est jamais lâché ; le préfixe l'est en dernier
  if (/Coin/.test(type)) {
    const s = F.filter(f => f.suf), p = F.filter(f => !f.suf); if (lost && !s.length) return { err: 'ligne', type, miss, q: mk([]) };
    if (!s.length) return F.length ? done(R, [[mk([and(fl(F, 0.85))]), 'mêmes lignes'], [mk([and(fl(F, 0))]), 'mêmes lignes, valeurs différentes']]) : { err: 'ligne', type, miss, q: mk([]) };
    return done(R, [[mk([and(fl([...s, ...p], 0.85))]), 'mêmes lignes'], [mk([and([...fl(s, 0.85), ...fl(p, 0)])]), 'mêmes lignes, valeurs un peu différentes'], [mk([and(fl(s, 0.85))]), 'même passif, autre préfixe'], [mk([and(fl(s, 0))]), 'même passif, autre valeur']]);
  }
  // map : tier (dans le type) et bonus affichés, qui font le prix ; les lignes dangereuses restent sur le site, décochées
  if (/^Waystone/.test(type)) {
    const B = {}; for (const [k, re] of [['map_iir', /^Item Rarity: \+?([\d.]+)%/m], ['map_packsize', /^(?:Monster )?Pack Size: \+?([\d.]+)%/m], ['map_rare_monsters', /^Monster Rarity: \+?([\d.]+)%/m], ['map_magic_monsters', /^Monster Effectiveness: \+?([\d.]+)%/m], ['map_bonus', /^Waystone Drop Chance: \+?([\d.]+)%/m]]) { const v = num(text, re); if (v) B[k] = v; }
    const g = k => Object.fromEntries(Object.entries(B).map(([n, v]) => [n, { min: Math.floor(v * k) }]));
    off.push(...fl(F, 0)); R.used = Object.keys(B).length || 1;
    return done({ ...R, miss: [] }, Object.keys(B).length ? [[mk([], g(0.85)), 'même tier, bonus proches'], [mk([], g(0.7)), 'même tier, bonus un peu plus bas'], [mk([], g(0.5)), 'même tier, bonus plus bas']] : [[mk([]), 'même tier, sans bonus']]);
  }
  // tablets : les lignes et les utilisations restantes ; le reste (flasques, charmes, reliques…) : les lignes
  const us = num(text, /(\d+) uses? remaining/m), U = idx['pseudo|# uses remaining (tablets)'] || idx['pseudo|# uses remaining'], u = k => us && U ? [{ id: U, value: { min: Math.max(1, Math.floor(us * k)) } }] : [], ut = us && U ? k => `, ${Math.max(1, Math.floor(us * k))} utilisations ou plus` : () => '';
  if (!F.length && miss.length) return { err: 'ligne', type, miss, q: mk([]) };
  const A = [[mk([and([...fl(F, 0.85), ...u(1)])]), (F.length ? 'mêmes lignes' : 'même objet') + ut(1)]];
  if (F.length || u(1).length) A.push([mk([and([...fl(F, 0.6), ...u(0.8)])]), (F.length ? 'mêmes lignes, valeurs plus basses' : 'même objet') + ut(0.8)]);
  if (F.length > 2) A.push([mk([{ type: 'count', filters: fl(F, 0.6), value: { min: F.length - 1 } }, and(u(0.8))]), 'une ligne de moins' + ut(0.8)]);
  return done(R, A);
}
module.exports = { build, findStat, index };
