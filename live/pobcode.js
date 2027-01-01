// ---- code Path of Building copié par la personne : lecture, puis objets au format « Ctrl+C » du jeu ----
// Aucune requête : le code vient du presse-papiers, rien n'est demandé à poe.ninja ni à pathofexile.com.
const zlib = require('zlib');
// un code = une seule suite de caractères base64, zlib (commence par « e »)
const looksLikeCode = t => typeof t === 'string' && t.length > 400 && t.length < 400000 && /^\s*e[A-Za-z0-9_\-+/]{300,}={0,2}\s*$/.test(t);
const looksLikeLink = t => typeof t === 'string' && t.length < 300 && /^\s*(https?:\/\/)?(www\.)?(pobb\.in|poe\.ninja|poe2\.ninja|pastebin\.com|maxroll\.gg)\//i.test(t);
// export « Build Planner » (JSON) : pas de stuff ni de niveaux de gemmes dans ce format
function looksLikePlanner(t) { if (typeof t !== 'string' || t.length > 2e6 || !/^\s*\{/.test(t) || !/"passives"\s*:/.test(t) || !/"(skills|ascendancy)"\s*:/.test(t)) return false; try { const o = JSON.parse(t); return Array.isArray(o.passives) || Array.isArray(o.skills); } catch (e) { return false; } }
// adresse de la page d'un perso sur poe.ninja : ligue, compte, perso
// on garde le début de l'adresse, le nom du perso vient à la fin
function ninjaPage(t) { const m = typeof t === 'string' && t.length < 600 && /^\s*(https:\/\/poe\.ninja\/[\w\-.~%\/]*\/character\/(?:[\w\-.~%]+\/)*)([^\/\s?#]+)\/?(?:[?#]\S*)?\s*$/i.exec(t); return m && /\/poe2\//.test(m[1]) ? { base: m[1], char: m[2] } : null; }
const ninjaUrl = (base, char) => base ? base + encodeURIComponent(char) : 'https://poe.ninja/poe2/builds';
function decode(t) {
  if (!looksLikeCode(t)) return null;
  try { const x = zlib.inflateSync(Buffer.from(t.trim().replace(/-/g, '+').replace(/_/g, '/'), 'base64'), { maxOutputLength: 8e6 }).toString('utf8'); return /<PathOfBuilding2?[\s>]/.test(x) ? x : null; } catch (e) { return null; }
}
const PLUR = { Bow: 'Bows', Crossbow: 'Crossbows', Quiver: 'Quivers', Wand: 'Wands', Sceptre: 'Sceptres', Staff: 'Staves', Quarterstaff: 'Quarterstaves', Spear: 'Spears', Flail: 'Flails', Talisman: 'Talismans', Dagger: 'Daggers', Claw: 'Claws', Focus: 'Foci', Buckler: 'Bucklers', Targe: 'Shields', 'Tower Shield': 'Shields', 'Crest Shield': 'Shields', Shield: 'Shields', Helmet: 'Helmets', 'Body Armour': 'Body Armours', Gloves: 'Gloves', Boots: 'Boots', Ring: 'Rings', Amulet: 'Amulets', Belt: 'Belts' };
const clsOf = t => PLUR[t] || (/^(One|Two) Hand/.test(t || '') ? t + 's' : t || '');
const SLOTS = { 'Weapon 1': 'arme', 'Weapon 2': 'carquois', 'Helmet': 'casque', 'Body Armour': 'torse', 'Gloves': 'gants', 'Boots': 'bottes', 'Amulet': 'amulette', 'Ring 1': 'anneau1', 'Ring 2': 'anneau2', 'Belt': 'ceinture', 'Weapon 1 Swap': 'arme2', 'Weapon 2 Swap': 'carquois2' };
const norm = s => String(s).replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, '#').replace(/-?\d+(?:\.\d+)?/g, '#').replace(/\s+/g, ' ').trim().toLowerCase().replace(/^\+/, '');
// la ligne lue entre-t-elle dans les fourchettes de ce mod ?
function fits(tpl, line) {
  if (norm(tpl) !== norm(line)) return false;
  const R = [...tpl.matchAll(/\((-?[\d.]+)-(-?[\d.]+)\)|-?\d+(?:\.\d+)?/g)].map(m => m[1] != null ? [+m[1], +m[2]] : [+m[0], +m[0]]), V = (line.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
  return R.length === V.length && V.every((v, i) => Math.abs(v) >= Math.min(...R[i].map(Math.abs)) - 0.01 && Math.abs(v) <= Math.max(...R[i].map(Math.abs)) + 0.01);
}
function modsFor(DB, baseName) {
  const b = (DB.bases || []).find(x => x.n === baseName); if (!b) return null;
  const G = {}; for (const [id, m] of Object.entries(DB.mods)) { let w = 0; for (const [k, v] of m.w) if (b.tg.includes(k)) { w = v; break; } if (w) (G[m.t + m.g] = G[m.t + m.g] || []).push({ id, ...m }); }
  const out = {}; for (const L of Object.values(G)) { L.sort((a, c) => c.l - a.l); L.forEach((m, i) => { m.tier = i + 1; out[m.id] = m; }); }
  return out;
}
// affixes d'un objet : ceux donnés par le code, sinon retrouvés d'après le texte
function affixesOf(o, M) {
  const left = (o.explicit || []).map(x => ({ ...x })), out = [], flag = a => a.d ? ' (desecrated)' : a.f ? ' (fractured)' : a.k ? ' (crafted)' : '';
  if ((o.affixes || []).length) {
    for (const a of o.affixes) out.push({ s: a.t, n: a.n, tier: M && M[a.id] ? M[a.id].tier : 0, l: a.l.map(x => x + flag(a)) });
    for (const x of left) if (x.c) out.push({ s: x.s ? 'Suffix' : 'Prefix', n: '', tier: 0, l: [x.l + flag(x)] });
    return out;
  }
  const L = M ? Object.values(M) : [];
  while (left.length) {
    const x = left[0]; let hit = null;
    // mods à deux lignes d'abord (ex. dégâts physiques + précision)
    for (const m of L) { const P = m.x.split(' / '); if (P.length < 2 || !P.some(p => fits(p, x.l))) continue; const idx = P.map(p => left.findIndex(y => fits(p, y.l))); if (idx.every(i => i >= 0) && new Set(idx).size === idx.length) { hit = { m, idx }; break; } }
    if (!hit) { const m = L.find(m => !/ \/ /.test(m.x) && fits(m.x, x.l)); if (m) hit = { m, idx: [0] }; }
    if (!hit) hit = { m: null, idx: [0] };
    const ls = hit.idx.map(i => left[i]); out.push({ s: hit.m ? (hit.m.t === 'P' ? 'Prefix' : 'Suffix') : x.s ? 'Suffix' : 'Prefix', n: hit.m ? hit.m.a : '', tier: hit.m ? hit.m.tier : 0, l: ls.map(y => y.l + flag(y)) });
    for (const y of ls) left.splice(left.indexOf(y), 1);
  }
  return out.sort((a, b) => (a.s === 'Suffix') - (b.s === 'Suffix'));
}
const clean = s => String(s == null ? '' : s).replace(/\^x[0-9A-Fa-f]{6}|\^\d/g, '').replace(/[\r\n]+/g, ' ').trim();
function itemText(o, DB) {
  const rar = { NORMAL: 'Normal', MAGIC: 'Magic', RARE: 'Rare' }[o.rarity] || 'Unique', S = [], H = [`Item Class: ${clsOf(o.type)}`, `Rarity: ${rar}`];
  if (o.title) H.push(clean(o.title), clean(o.base)); else H.push(clean((o.pre || '') + o.base + (o.suf || '')));
  S.push(H);
  const P = [], w = o.weapon, r = (v, d) => (+v).toFixed(d == null ? 0 : d);
  if (o.q) P.push(`Quality: +${o.q}% (augmented)`);
  if (w && w.pmax) P.push(`Physical Damage: ${r(w.pmin)}-${r(w.pmax)}`);
  if (w) for (const [k, n, t] of [['fire', 'Fire', 'fire'], ['cold', 'Cold', 'cold'], ['light', 'Lightning', 'lightning'], ['chaos', 'Chaos', 'chaos']]) if (w[k + 'max']) P.push(`${n} Damage: ${r(w[k + 'min'])}-${r(w[k + 'max'])} (${t})`);
  if (w && w.crit) P.push(`Critical Hit Chance: ${r(w.crit, 2)}%`); if (w && w.aps) P.push(`Attacks per Second: ${r(w.aps, 2)}`);
  const a = o.armour || {}; if (a.ar) P.push(`Armour: ${r(a.ar)}`); if (a.ev) P.push(`Evasion Rating: ${r(a.ev)}`); if (a.es) P.push(`Energy Shield: ${r(a.es)}`);
  if (P.length) S.push(P);
  if (o.lvl) S.push([`Requires: Level ${o.lvl}`]);
  if (o.sockets) S.push(['Sockets: ' + 'S '.repeat(o.sockets)]);
  if (o.il) S.push([`Item Level: ${o.il}`]);
  if ((o.enchant || []).length) S.push(o.enchant.map(x => clean(x.l) + ' (enchant)'));
  if ((o.rune || []).length) S.push(o.rune.map(x => clean(x.l) + ' (rune)'));
  if ((o.implicit || []).length) S.push(['{ Implicit Modifier }', ...o.implicit.map(x => clean(x.l))]);
  const E = rar === 'Unique' ? (o.explicit || []).flatMap(x => ['{ Unique Modifier }', clean(x.l)]) : rar === 'Normal' ? [] : affixesOf(o, DB ? modsFor(DB, o.base) : null).flatMap(x => [`{ ${x.s} Modifier${x.n ? ` "${x.n}"` : ''}${x.tier ? ` (Tier: ${x.tier})` : ''} }`, ...x.l.map(clean)]);
  if (E.length) S.push(E);
  if (o.corrupted) S.push(['Corrupted']); else if (o.mirrored) S.push(['Mirrored']);
  return S.map(x => x.join('\n')).join('\n--------\n') + '\n';
}
// le code parle-t-il du perso en cours ? (le code ne contient pas le nom du perso)
function matches(r, me) {
  const cls = [r.asc, r.class].filter(x => x && x !== 'None').map(x => x.toLowerCase()), mine = (me.cls || '').toLowerCase(), A = new Set(r.passives || []), L = me.passives || [], same = L.filter(p => A.has(p)).length, ov = L.length ? same / L.length : 0;
  const why = []; if (mine && !cls.includes(mine)) why.push('classe'); if (me.lv && (r.level > me.lv || me.lv - r.level > 5)) why.push('niveau'); if (L.length >= 5 && ov < 0.7) why.push('passifs');
  return { ok: !why.length, why, ov };
}
function convert(r, DB, now, lv) {
  const items = {}, gems = {}, setup = {};
  for (const [k, o] of Object.entries(r.items || {})) if (SLOTS[k]) items[SLOTS[k]] = itemText(o, DB);
  for (const g of r.skills || []) { const n = clean(g.n); if (!n || setup[n]) continue; const sup = (g.sup || []).map(clean).filter(Boolean);
    gems[n] = `Item Class: Skill Gems\nRarity: Gem\n${n}\n--------\nLevel: ${g.l || 1}\n`; setup[n] = { sockets: sup.length, at: now, lv, sup };
    for (const s of sup) gems[s] = gems[s] || `Item Class: Support Gems\nRarity: Gem\n${s}\n`; }
  return { items, gems, setup };
}
module.exports = { looksLikeCode, looksLikeLink, looksLikePlanner, ninjaPage, ninjaUrl, decode, itemText, matches, convert };
