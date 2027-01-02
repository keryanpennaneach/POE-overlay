// Recherche de prix : du texte copié d'un objet à une recherche du site trade officiel (aucun appel réseau ici)
const PF = require(require('path').join(__dirname, 'app', 'profil.js'));
const ECH = require(require('path').join(__dirname, 'app', 'echange.js')), BRUT = require(require('path').join(__dirname, 'app', 'brut.js')), ND = require(require('path').join(__dirname, 'app', 'noeuds.js')), MN = require(require('path').join(__dirname, 'app', 'mains.js'));
const CAT = { Talismans: 'weapon.talisman', Bows: 'weapon.bow', Crossbows: 'weapon.crossbow', Spears: 'weapon.spear', Flails: 'weapon.flail', Quarterstaves: 'weapon.warstaff', Staves: 'weapon.staff', Wands: 'weapon.wand', Sceptres: 'weapon.sceptre', Claws: 'weapon.claw', Daggers: 'weapon.dagger',
  'One Hand Swords': 'weapon.onesword', 'Two Hand Swords': 'weapon.twosword', 'One Hand Axes': 'weapon.oneaxe', 'Two Hand Axes': 'weapon.twoaxe', 'One Hand Maces': 'weapon.onemace', 'Two Hand Maces': 'weapon.twomace',
  Quivers: 'armour.quiver', Shields: 'armour.shield', Bucklers: 'armour.buckler', Foci: 'armour.focus', Helmets: 'armour.helmet', 'Body Armours': 'armour.chest', Gloves: 'armour.gloves', Boots: 'armour.boots', Amulets: 'accessory.amulet', Rings: 'accessory.ring', Belts: 'accessory.belt', Jewels: 'jewel' };
const CASTER = /^(Wands|Staves|Sceptres)$/, ARMOUR = /^armour\.(?!quiver)/;
// lignes déjà comptées dans les dégâts par seconde de l'arme, ou dans l'armure / évasion / bouclier de la pièce
const IN_DPS = /^(adds # to # (physical|fire|cold|lightning|chaos) damage|#% increased (physical damage|attack speed|elemental damage with attacks))$/;
const IN_DEF = /^(#% increased (armour|evasion rating|energy shield)( and (armour|evasion rating|energy shield)|, evasion and energy shield)*|# to (armour|evasion rating|maximum energy shield))$/;
// lignes qui pèsent peu sur un prix : présentes dans la recherche, mais pas cochées
const MINOR = /accuracy|attribute|to (strength|dexterity|intelligence)|requirements|light radius|thorns|stun|regenerat|flask|mana per|life per|gain # (life|mana)|recover|freeze|ignite|shock|bleed|poison|charm/;
// lignes qui font le prix : obligatoires dans la recherche, quel que soit le reste. Les paliers fixes (niveaux, vitesse des bottes) ne sont pas baissés.
const KEY = [/^# to level of all .+/, (t, c) => c === 'Boots' && t === '#% increased movement speed', /^(# to|#% increased) spirit$/, /^#% increased rarity of items found$/, (t, c) => (CASTER.test(c) || c === 'Foci') && /^(#% increased (spell|spell physical|elemental|fire|cold|lightning|chaos) damage|gain #% of (elemental )?damage as extra .+)$/.test(t)];
// sans aucune de celles-là : les deux meilleures lignes de dégâts d'un bijou, de gants ou d'un carquois
const KEY2 = [/^adds # to # (physical|fire|cold|lightning|chaos) damage to attacks$/, /^#% increased (attack|cast) speed$/, /^#% increased critical damage bonus$/];
const hit = (x, t, c) => typeof x === 'function' ? x(t, c) : x.test(t), rank = (L, t, c) => L.findIndex(x => hit(x, t, c));
const ELEM = /^#% to (fire|cold|lightning) resistance$/, ALLR = /^#% to all elemental resistances$/;
const num = (t, re) => { const m = re.exec(t); return m ? +m[1].replace(/,/g, '') : 0; };
const lo = v => Math.max(1, Math.floor(v * 0.85));
function weaponDps(text) {
  let phys = 0, elem = 0; const aps = num(text, /^Attacks per Second: ([\d.]+)/m); if (!aps) return null;
  for (const m of text.matchAll(/^(Physical|Elemental|Fire|Cold|Lightning|Chaos) Damage: (.+)$/gm)) for (const r of m[2].matchAll(/([\d,]+)-([\d,]+)/g)) { const v = (+r[1].replace(/,/g, '') + +r[2].replace(/,/g, '')) / 2 * aps; if (m[1] === 'Physical') phys += v; else elem += v; }
  return { phys, elem, all: phys + elem };
}
// ce que l'objet doit à ses sockets (lignes « rune ») et à la forge (mod verrouillé « Fractured »)
const plain = l => l.replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, '').replace(/\s*\((implicit|rune|crafted|desecrated|fractured|augmented)\)\s*$/i, '');
function extras(text) {
  const L = String(text || '').split(/\r?\n/).map(l => l.trim()), runes = [], forge = [], all = []; let k = '';
  for (const l of L) {
    if (/^\{/.test(l)) { k = /Fractured/.test(l) ? 'f' : 'm'; continue; } if (/^-{4,}/.test(l)) { k = ''; continue; }
    if (/\(rune\)$/i.test(l)) { runes.push(plain(l)); all.push(plain(l)); } else if (k === 'f' || /\(fractured\)$/i.test(l)) { if (l) { forge.push(plain(l)); all.push(plain(l)); } } else if (k) all.push(plain(l));
  }
  const S = (/^Sockets: (.+)$/m.exec(text || '') || [])[1] || '', sockets = (S.match(/S/g) || []).length;
  return { runes, forge, all, sockets, dps: weaponDps(text || ''), noRune: without(text || '', runes, all), noForge: without(text || '', forge, all) };
}
// stats affichées de l'objet, une fois certaines lignes retirées : dégâts/s et défenses
function without(text, out, all) {
  const W = weaponDps(text), inc = (ls, re) => ls.reduce((a, l) => { const m = /^([\d.]+)% increased (.+)$/.exec(l); return a + (m && re.test(m[2]) ? +m[1] : 0); }, 0), ratio = re => { const a = inc(all, re), o = inc(out, re); return (100 + a - o) / (100 + a); };
  let R = null;
  if (W) { const aps = num(text, /^Attacks per Second: ([\d.]+)/m), pi = 1 + (inc(all, /^Physical Damage$/) - inc(out, /^Physical Damage$/)) / 100; let p = W.phys * ratio(/^Physical Damage$/), e = W.elem;
    for (const l of out) { const m = /^Adds ([\d.]+) to ([\d.]+) (\w+) Damage$/.exec(l); if (m) { const v = (+m[1] + +m[2]) / 2 * aps; if (m[3] === 'Physical') p -= v * pi; else e -= v; } }
    const s = ratio(/^Attack Speed$/); p = Math.max(0, p * s); e = Math.max(0, e * s); R = { phys: p, elem: e, all: p + e }; }
  const def = {}; for (const [k, nm, re] of [['ar', 'Armour', /^Armour: ([\d,]+)/m], ['ev', 'Evasion', /^Evasion Rating: ([\d,]+)/m], ['es', 'Energy Shield', /^Energy Shield: ([\d,]+)/m]]) { const v = num(text, re); if (!v) continue; const r = ratio(new RegExp(nm)); const fl = out.reduce((a, l) => { const m = /^\+([\d.]+) to (?:maximum )?(.+)$/.exec(l); return a + (m && m[2].startsWith(nm) ? +m[1] : 0); }, 0); def[k] = Math.max(0, v * r - fl); }
  return { dps: R, def };
}
// le texte de l'objet sans ce que donnent ses sockets
const bare = text => String(text || '').split('\n').filter(l => !/\(rune\)\s*$/i.test(l)).join('\n');
// dégâts et défenses demandés, à vérifier en brut sur chaque annonce (le site y ajoute la qualité et les runes)
function need(o) { const e = (((o.query || {}).filters || {}).equipment_filters || {}).filters || {}, r = {}; for (const k of ['dps', 'pdps', 'edps', 'ar', 'ev', 'es']) if (e[k] && e[k].min) r[k] = e[k].min; return Object.keys(r).length ? r : null; }
function fits(text, N) { const t = BRUT.raw(text), D = weaponDps(t) || { phys: 0, elem: 0, all: 0 }, V = { dps: D.all, pdps: D.phys, edps: D.elem, ar: num(t, /^Armour: ([\d,]+)/m), ev: num(t, /^Evasion Rating: ([\d,]+)/m), es: num(t, /^Energy Shield: ([\d,]+)/m) }; return Object.keys(N).every(k => V[k] >= N[k] * 0.995); }
function build(text0, map, cats) {
  const text = BRUT.raw(text0);   // ni qualité ni sockets dans la recherche
  const L = text.split(/\r?\n/).map(l => l.trim()), cls = (L.find(l => /^Item Class:/.test(l)) || '').slice(11).trim(), rar = (text.match(/^Rarity: (\w+)/m) || [])[1] || '';
  const head = []; for (const l of L) { if (/^-{4,}/.test(l)) break; if (l && !/^(Item Class|Rarity):/.test(l)) head.push(l); }
  const name = head[0] || '', base = (rar === 'Magic' ? '' : head[1] || head[0] || '').replace(/^(Superior|Exceptional) /, ''), q = { status: { option: 'securable' }, filters: {} }, out = { query: q, sort: { price: 'asc' } };
  if (/^Unidentified$/m.test(text)) return { err: 'unid' };
  if (/Gems?$/.test(cls) && !/^Uncut/.test(name)) { q.type = name; const l = num(text, /^(\d+) Levels? from Gem/m) || num(text, /^Level: (\d+)/m); if (/Skill/.test(cls) && l) q.filters.misc_filters = { filters: { gem_level: { min: l } } }; q.stats = [{ type: 'and', filters: [] }]; return { q: out, used: 1, lines: [] }; }
  if (rar === 'Unique') { if (head.length < 2) return { err: 'unid' }; q.name = name; q.type = head[1]; q.stats = [{ type: 'and', filters: [] }]; return { q: out, used: 1, lines: [] }; }
  let cat = CAT[cls]; if (cats && cat && !cats.includes(cat)) cat = null;
  if (!CAT[cls] || !/^(Rare|Magic|Normal)$/.test(rar)) return { err: 'nostat' };
  const wp = /^weapon/.test(CAT[cls]), EX = extras(text), dps = wp && !CASTER.test(cls) && EX.dps ? EX.noRune.dps : null;
  if (rar === 'Normal') { q.type = base; const il = num(text, /^Item Level: (\d+)/m); q.filters.type_filters = { filters: { rarity: { option: 'normal' }, ...(il ? { ilvl: { min: il } } : {}) } }; q.stats = [{ type: 'and', filters: [] }]; return { q: out, used: 1, lines: [] }; }
  if (cat) q.filters.type_filters = { filters: { category: { option: cat }, rarity: { option: 'nonunique' } } };
  else if (base) q.type = base; else return { err: 'nostat' };
  const eq = {}, show = [];
  if (dps && dps.all) { const k = dps.phys >= dps.all * 0.75 ? 'pdps' : dps.elem >= dps.all * 0.75 ? 'edps' : 'dps', v = { pdps: dps.phys, edps: dps.elem, dps: dps.all }[k]; eq[k] = { min: Math.floor(v * 0.9) }; show.push(`${Math.round(v)} dégâts/s`); }
  if (ARMOUR.test(CAT[cls])) for (const [k, re] of [['ar', /^Armour: ([\d,]+)/m], ['ev', /^Evasion Rating: ([\d,]+)/m], ['es', /^Energy Shield: ([\d,]+)/m]]) { const v = EX.noRune.def[k]; if (v) eq[k] = { min: lo(v) }; }
  if (Object.keys(eq).length) q.filters.equipment_filters = { filters: eq };
  const on = [], off = [], must = [], keys = [], keys2 = [], forge = {}; let frac = false, kind = null, res = 0, nres = 0; const rl = [];
  const local = wp || ARMOUR.test(CAT[cls]);
  for (const raw of L) {
    if (/^\{/.test(raw)) { frac = /Fractured/.test(raw); kind = /Implicit/.test(raw) ? 'implicit' : /Modifier/.test(raw) ? 'explicit' : null; continue; }
    if (/^-{4,}/.test(raw)) { kind = null; frac = false; continue; }
    if (/\(rune\)$/i.test(raw)) { const t = plain(raw).replace(/\+?-?\d+(?:\.\d+)?/g, '#').toLowerCase(), i = (local && map['rune|' + t + ' (local)']) || map['rune|' + t], n = +((plain(raw).match(/\d+(?:\.\d+)?/) || [])[0] || 0); if (i) off.push({ id: i, value: n ? { min: lo(n) } : {} }); continue; }
    if (!kind || !raw) continue;
    const line = raw.replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, '').replace(/\s*\((implicit|rune|crafted|desecrated|fractured|augmented)\)\s*$/i, ''), ns = (line.match(/-?\d+(?:\.\d+)?/g) || []).map(Number), tpl = line.replace(/\+?-?\d+(?:\.\d+)?/g, '#').toLowerCase();
    const id = (local && map[kind + '|' + tpl + ' (local)']) || map[kind + '|' + tpl] || map['desecrated|' + tpl]; if (!id) continue;
    const v = ns.length > 1 && /# to #/.test(tpl) ? (ns[0] + ns[1]) / 2 : ns[0], f = { id, value: v > 0 ? { min: /^# to level|^#% increased movement speed$/.test(tpl) ? v : lo(v) } : {} }, K = kind === 'explicit' && cls !== 'Jewels' ? rank(KEY, tpl, cls) : -1, K2 = kind === 'explicit' && /^(Rings|Amulets|Gloves|Quivers)$/.test(cls) ? rank(KEY2, tpl, cls) : -1;
    // ligne de forge : le site la range à part (« fractured »), on cherche la même
    const fid = (frac || /\(fractured\)$/i.test(raw)) && ((local && map['fractured|' + tpl + ' (local)']) || map['fractured|' + tpl]); if (fid) { must.push({ ...f, id: fid }); forge[fid] = K >= 0 ? id : ''; if (K >= 0) keys.push({ r: K, line, forge: 1 }); continue; }
    if (kind === 'implicit') { off.push(f); continue; }
    if (K >= 0) { keys.push({ r: K, line, f, v }); continue; }
    if (ELEM.test(tpl) || ALLR.test(tpl)) { res += v * (ALLR.test(tpl) ? 3 : 1); nres++; rl.push(f); continue; }
    const same = (dps && dps.all && (IN_DPS.test(tpl) || /critical hit chance$/.test(tpl))) || (ARMOUR.test(CAT[cls]) && IN_DEF.test(tpl));
    if (!same && K2 >= 0) keys2.push({ r: K2, line, f, v }); (same || MINOR.test(tpl) ? off : on).push(f);
  }
  const PR = map['pseudo|#% total elemental resistance'] || map['pseudo|#% total to elemental resistance'];
  if (nres > 1 && PR) { on.push({ id: PR, value: { min: lo(res) } }); off.push(...rl); } else on.push(...rl);
  // rien d'important : on garde les petites lignes, sinon la recherche ne voudrait rien dire
  if (!on.length && !(dps && dps.all)) on.push(...off.splice(0));
  // lignes principales obligatoires (3 au plus), les autres en « au moins N »
  keys.sort((a, b) => a.r - b.r || b.v - a.v); const M = keys.slice(0, 3); on.push(...keys.slice(3).filter(k => k.f).map(k => k.f));
  if (!M.length && on.length > 2) { M.push(...keys2.sort((a, b) => a.r - b.r || b.v - a.v).slice(0, 2)); for (const k of M) on.splice(on.indexOf(k.f), 1); }
  const main = M.filter(k => k.f).map(k => k.f);
  q.stats = []; if (on.length) q.stats.push({ type: 'count', filters: on, value: { min: on.length > 2 && cls !== 'Jewels' ? on.length - 1 : on.length } });
  q.stats.push({ type: 'and', filters: [...must, ...main] });
  return { q: out, used: on.length + must.length + main.length + Object.keys(eq).length, off, fr: forge, main: M.map(k => k.line), forge: must.length > 0, rune: text !== text0 };
}
// même recherche, un peu plus large, quand rien ne ressemble assez
// fr : lignes de forge (build().fr) ; les lignes principales restent obligatoires à chaque étape. none : aucune annonce trouvée jusqu'ici
function loosen(o, fr, none) {
  const q = JSON.parse(JSON.stringify(o)), A = q.query.stats.find(x => x.type === 'and'), F = (A ? A.filters : []).filter(f => !f.disabled && fr && fr[f.id] != null);
  // d'abord sans la ligne de forge, rare sur le marché
  if (F.length) { F.forEach(f => { if (fr[f.id]) f.id = fr[f.id]; else f.disabled = true; }); return q; }
  const g = q.query.stats.find(x => x.type === 'count'), key = A && A.filters.some(f => !f.disabled), e = ((q.query.filters || {}).equipment_filters || {}).filters || {}; let ok = false;
  // puis la moitié des lignes secondaires, puis, si rien n'est en vente, les lignes principales seules
  const n = g ? g.filters.length : 0, half = g && g.value.min === n && n > 2 ? n - 1 : Math.max(1, Math.floor(n * 0.6));
  if (g && g.value.min > half) { g.value.min = half; ok = true; } else if (g && (key || Object.keys(e).length)) { if (!none) return null; q.query.stats = q.query.stats.filter(x => x !== g); ok = true; } else if (g && g.value.min > 1) { g.value.min = 1; ok = true; }
  for (const k in e) { e[k].min = Math.floor(e[k].min * 0.85); ok = true; }
  const f = q.query.filters.type_filters && q.query.filters.type_filters.filters; if (f && f.ilvl) { delete f.ilvl; ok = true; }
  return ok ? q : null;
}
// adresse du site, recherche déjà remplie ; les petites lignes y sont, décochées. Windows refuse une adresse de plus de 2081 caractères.
function url(league, o, off) {
  const mk = n => { const q = JSON.parse(JSON.stringify(o)), a = q.query.stats.find(x => x.type === 'and'); if (a && n) a.filters.push(...off.slice(0, n).map(f => ({ ...f, disabled: true })));
    return 'https://www.pathofexile.com/trade2/search/poe2/' + encodeURIComponent(league) + '?q=' + encodeURIComponent(JSON.stringify(q)).replace(/%3A/g, ':').replace(/%2C/g, ','); };
  let n = (off || []).length, u = mk(n); while (u.length > 2000 && n > 0) u = mk(--n); return u;
}
// ---- Améliorer une pièce portée : ce que le perso peut porter à son niveau, un peu mieux que ce qu'il a ----
const SCAT = { casque: 'armour.helmet', torse: 'armour.chest', gants: 'armour.gloves', bottes: 'armour.boots', amulette: 'accessory.amulet', anneau1: 'accessory.ring', anneau2: 'accessory.ring', ceinture: 'accessory.belt' };
const STAT = PF.STAT;
// catégorie du site pour un emplacement ; l'arme et la main secondaire viennent du profil du build, jamais supposées
const catOf = (slot0, P, slot = MN.b0(slot0)) => slot === 'arme' ? CAT[(P || {}).arme] : slot === 'carquois' ? CAT[(P || {}).off] : SCAT[slot];
function wornStats(text) {
  const o = {}; for (const raw of String(text || '').split(/\r?\n/)) { const l = plain(raw.trim()); for (const k in STAT) { const m = STAT[k][5].exec(l); if (!m) continue; o[k] = (o[k] || 0) + (STAT[k][0].includes('# to # ') ? (+m[1] + +m[2]) / 2 : k === 'res' ? +m[1] * (m[3] ? 3 : m[4] ? 2 : 1) : +m[1]); }
    const s = /^([\d.]+)% increased Movement Speed$/i.exec(l); if (s) o.ms = (o.ms || 0) + +s[1]; }
  return o;
}
// stats à demander (3 au plus) et leur poids : celles que la pièce a déjà, puis celles du build
function pick(slot, text, C, map, max) {
  const W = wornStats(text), w = k => STAT[k][1] || Math.max(1, Math.min(20, 300 / (C.hit || 60)));
  // une ligne déjà portée compte toujours, même si le build ne la demande pas en premier ; les dégâts d'un autre type de build, non
  const L = PF.want(slot, C.prof).filter(k => map[STAT[k][0]]);
  return { W, w, L: [...L.filter(k => W[k]).sort((a, b) => W[b] * w(b) - W[a] * w(a)), ...L.filter(k => !W[k])].slice(0, max || 3) };
}
// famille de recherche : le site n'accepte pas la même longueur pour toutes
const famOf = (slot, P) => { const c = catOf(slot, P) || ''; return slot === 'bottes' ? 'bottes' : /^weapon/.test(c) ? (PF.CASTER.test(slot === 'arme' ? P.arme : P.off) ? 'sort' : 'arme') : ARMOUR.test(c) ? 'armure' : 'bijou'; };
// C : { lv, attr (valeurs du perso, ou null), ref (bonne arme portable, dégâts/s), prof (profil du build), hit (dégâts moyens d'un coup d'arme) }
// → plusieurs recherches, de la plus exigeante à la plus large ; toutes portables et au-dessus de la pièce portée
// C.slim : 0 à 2, recherche de plus en plus courte quand le site la trouve trop complexe (limite sans compte)
// C.ech (echange.js) : ce que la pièce portée donne et que la nouvelle doit garder
const KMAX = [5, 4, 3];
function upgrade(slot, text, C, map, cats) {
  text = text && BRUT.raw(text);
  const E = C.ech, K = E ? E.keep.filter(x => map[ECH.SITE[x.k]]) : [], min = (id, v) => ({ id, value: { min: Math.ceil(v) } });
  const slim = C.slim || 0;
  slot = MN.b0(slot); const P = C.prof || {}, cls = slot === 'arme' ? P.arme : slot === 'carquois' ? P.off : '', SLC = catOf(slot, P); if (!SLC) return { err: cls === 'none' ? 'rien' : 'choix' };
  const weap = /^weapon/.test(SLC), cast = weap && PF.CASTER.test(cls), lv = Math.max(1, C.lv || 1), EX = text ? extras(text) : null, req = { lvl: { max: lv } };
  // attributs : seulement là où les bases en demandent, et les plus bas du perso, les seuls qui bloquent vraiment
  const armour = ARMOUR.test(SLC), low = C.attr ? [['S', 'str'], ['D', 'dex'], ['I', 'int']].filter(([k]) => C.attr[k] != null && C.attr[k] < 2 * lv + 10).sort((a, b) => C.attr[a[0]] - C.attr[b[0]]) : [];
  for (const [k, n] of cast ? low.filter(x => x[0] === 'I').slice(0, 1 - slim) : weap ? low : armour ? low.slice(0, 2 - slim) : []) req[n] = { max: Math.max(0, Math.floor(C.attr[k])) };
  const mk = (eq, stats) => { const q = { status: { option: 'securable' }, filters: { req_filters: { filters: JSON.parse(JSON.stringify(req)) } }, stats }; if (!cats || cats.includes(SLC)) q.filters.type_filters = { filters: { category: { option: SLC }, ...(slim < 1 && !armour && !(cast && req.int) ? { rarity: { option: 'nonunique' } } : {}) } }; if (Object.keys(eq).length) q.filters.equipment_filters = { filters: eq }; return { query: q, sort: { price: 'asc' } }; };
  const none = [{ type: 'and', filters: [] }];
  if (cats && !cats.includes(SLC)) return { err: 'nostat' };
  if (weap && !cast) {
    const have = Math.max(EX && EX.dps ? EX.dps.all : 0, (weaponDps(text || '') || { all: 0 }).all), a = Math.ceil(Math.max(have * 1.1, (C.ref || 0) * 0.6)), b = Math.ceil(have * 1.03);
    const V = [...new Set([a, Math.ceil((a + b) / 2), b])].filter(v => v > 0);
    const kept = K.slice(0, [3, 2, 1][slim]), st = kept.length ? [{ type: 'and', filters: kept.map(x => min(map[ECH.SITE[x.k]], x.min)) }] : none;
    return { lv, have, keep: kept, drop: K.slice(kept.length), qs: (V.length ? V : [0]).map(v => ({ q: mk(v ? { dps: { min: v } } : {}, st), txt: v ? 'dès ' + v + ' dégâts/s' : '' })) };
  }
  const { W, w, L } = pick(slot, text, C, map, armour || slim > 1 ? 2 : 3); if (!L.length) return { err: 'nostat' };
  const have = L.reduce((a, k) => a + (W[k] || 0) * w(k), 0), base = (lv + 0.8 * (8 + 0.4 * lv)) * 0.9, V = [Math.max(have * 1.15, base), Math.max(have * 1.08, base * 0.6), have * 1.03 || 1];
  const def = {}; if (EX && armour && slim > 1) { const d = Object.entries(EX.noRune.def).sort((a, b) => b[1] - a[1])[0]; if (d) def[d[0]] = { min: Math.floor(d[1] * 0.7) }; }
  // la pièce portée donne une résistance, un attribut ou du Spirit dont le perso a besoin : des minimums, pour ne rien faire tomber,
  // plus la résistance la plus basse APRÈS l'échange (ou le total si elles se valent)
  const lag = E && E.low && Math.min(...ECH.EL.filter(k => k !== E.low).map(k => E.after[k])) - E.after[E.low] >= 10;
  if (K.length || (lag && !weap && !/^(carquois|amulette)$/.test(slot))) {
    const ms = slot === 'bottes' && map['pseudo|#% increased movement speed'], n = KMAX[slim] - (ms ? 1 : 0), dk = L.find(k => W[k] && !['life', 'es', 'res', 'chaos', 'spirit', 'mana'].includes(k));
    const kept = K.slice(0, Math.max(1, n - 1 - (dk && n > 3 ? 1 : 0))), of = k => (kept.find(x => x.k === k) || { min: 0 }).min, sum = ECH.EL.reduce((a, k) => a + Math.max(0, E.G[k]), 0);
    const lo = E.low, two = lag, up = 8 + 0.3 * lv, lf = ND.isDead(P.N, 'life') ? 'es' : 'life', lk = map[STAT[lf][0]], tot = map[STAT.res[0]], lid = lo && map[ECH.SITE[lo]];
    const ask = (f, one) => { const M = {}, N = n + (ms ? 1 : 0), put = (id, v) => { if (id && (M[id] != null || Object.keys(M).length < N)) M[id] = Math.max(M[id] || 0, v); };
      if (ms) put(ms, W.ms || 10); for (const x of kept) put(map[ECH.SITE[x.k]], x.min);
      // ce qui rend la pièce meilleure : la résistance qui manque, sinon de la vie ; puis la vie et la ligne de dégâts qu'elle avait
      if (lo) one && lid ? put(lid, of(lo) + up * f) : put(tot, sum + up * f); else put(lk, Math.max((W[lf] || 0) + 1, f * lv * 0.5));
      if (slot === 'amulette' && !dk && f >= 1 && /^(proj|melee|slvl|mlvl)$/.test(L[0])) put(map[STAT[L[0]][0]], 1);
      if (dk) put(map[STAT[dk][0]], W[dk] * (f >= 1 ? 1 : 0.7)); if (W[lf]) put(lk, W[lf] * (f >= 1 ? 1 : 0.8));
      return Object.entries(M).map(([id, v]) => min(id, v)); };
    return { lv, have, keep: kept, drop: K.slice(kept.length), qs: [[1, two], [0.4, two], [0.1, false]].map(([f, one]) => ({ q: mk({}, [{ type: 'and', filters: ask(f, one) }]), txt: lo ? 'avec plus de ' + (one ? 'résistance ' + ECH.FR[lo].toLowerCase() : 'résistances') : lf === 'es' ? 'avec plus de bouclier d\'énergie' : 'avec plus de vie' })) };
  }
  // bottes : jamais plus lentes que les tiennes, avec plus de vie et de résistances (des minimums simples, moins chers pour le site)
  if (slot === 'bottes') {
    const lf = ND.isDead(P.N, 'life') ? 'es' : 'life';
    const ids = { ms: map['pseudo|#% increased movement speed'], life: map[STAT[lf][0]], res: map[STAT.res[0]] }, M = [{ ms: W.ms || 10, life: Math.max((W[lf] || 0) * 1.1, lv * 0.5), res: Math.max((W.res || 0) * 1.1, 8 + lv * 0.3) }, { ms: W.ms || 10, life: (W[lf] || 0) + 1, res: (W.res || 0) + 1 }];
    return { lv, have, qs: M.map(m => ({ q: mk({}, [{ type: 'and', filters: Object.keys(m).filter(k => ids[k]).map(k => ({ id: ids[k], value: { min: Math.ceil(m[k]) } })) }]), txt: '' })) };
  }
  const rid = E && E.low && ECH.EL.some(k => E.after[k] >= ECH.CAP) && map[ECH.SITE[E.low]];
  return { lv, have, keep: [], drop: [], qs: V.map((v, i) => ({ q: mk(i ? {} : def, [{ type: 'weight', filters: L.map(k => ({ id: k === 'res' && rid || map[STAT[k][0]], value: { weight: Math.round(w(k) * 10) / 10 } })), value: { min: Math.ceil(v) } }]), txt: 'avec ' + L.map(k => STAT[k][2].toLowerCase()).join(', ') })) };
}
// objets dont s'occupe ce fichier ; tous les autres passent par marche.js
const known = text => { const c = ((/^Item Class: (.+)$/m.exec(text) || [])[1] || '').trim(), r = (/^Rarity: (\w+)/m.exec(text) || [])[1] || ''; return r === 'Unique' || !!CAT[c] || /Gems?$/.test(c) && !/Uncut/.test(text); };
module.exports = { known, extras, bare, need, fits, build, loosen, url, weaponDps, upgrade, pick, catOf, famOf };
