// Un code Path of Building (ou « Copy PoB code » de poe.ninja) devient un build à suivre, au même format qu'un fichier .build :
// tout le reste (objectifs, gemmes, filtre, Build Planner, note) marche alors comme avec un guide. Aucune requête.
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const cut = (t, n) => String(t == null ? '' : t).replace(/\s+/g, ' ').trim().slice(0, n);
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const dec = t => t.replace(/&(?:#(\d+)|#x([0-9a-f]+)|(\w+));/gi, (m, d, h, n) => { const c = d ? +d : h ? parseInt(h, 16) : 0; return c ? (c < 0x110000 ? String.fromCodePoint(c) : '') : ENT[n] || m; });
function xml(t) {
  const root = { e: '', a: {}, c: [], t: '' }, S = [root], re = /<(\/?)([\w:]+)((?:\s+[\w:]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;
  for (let m; (m = re.exec(t));) {
    const top = S[S.length - 1]; if (m[5] != null) { top.t += m[5]; continue; }
    if (m[1]) { if (S.length > 1) S.pop(); continue; }
    const a = {}; for (const x of m[3].matchAll(/([\w:]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) a[x[1]] = dec(x[2] != null ? x[2] : x[3]);
    const o = { e: m[2], a, c: [], t: '' }; top.c.push(o); if (!m[4]) S.push(o);
  }
  return root;
}
const kids = (x, e) => x ? x.c.filter(y => y.e === e) : [], kid = (x, e) => kids(x, e)[0];
// données de l'interface, lues une fois au premier code
let DATA = null;
function data(live) {
  if (DATA) return DATA; const w = {}, ctx = vm.createContext({ window: w });
  for (const f of ['ascdata.js', 'skdata.js', 'skpath.js', 'buildids.js', 'gemsup.js', 'gemfit.js']) vm.runInContext(fs.readFileSync(path.join(live, 'app', f), 'utf8'), ctx, { filename: f });
  const name = {}; for (const [k, g] of Object.entries(w.BUILDIDS.gems)) if (!name[g[0].toLowerCase()]) name[g[0].toLowerCase()] = k;
  const num = {}; w.SKDATA.n.forEach(n => { if (n[3] !== 4) num[n[0]] = n[1]; });
  return DATA = { P: w.SKPATH, gems: w.BUILDIDS.gems, name, fit: w.GEMFIT, num, ak: w.SKDATA.a, asc: w.ASCDATA };
}
const title = t => cut(String(t || '').replace(/\^x[0-9a-f]{6}|\^\d/gi, '').replace(/\{[\w,]+\}/g, ''), 60), key = t => title(t).toLowerCase().replace(/[^a-z0-9]/g, '');
const link = t => (/\{([\w,]+)\}/.exec(t || '') || [])[1] || '';        // « Act 1 {1} » : PoB relie ainsi arbre, sorts et stuff
// groupe (sorts, stuff) qui va avec cet arbre : même repère, sinon même nom, sinon le seul qui existe (règle de PoB)
const mate = (L, spec) => L.find(x => link(spec) && link(x.a.title).split(',').some(y => link(spec).split(',').includes(y))) || L.find(x => key(spec) && key(x.a.title) === key(spec)) || (L.length === 1 ? L[0] : null);
function gemId(g, D) { const k = String(g.a.gemId || '').split('/').pop(); if (D.gems[k]) return k; const n = String(g.a.nameSpec || '').toLowerCase(); return D.name[n] || (/^Support/i.test(g.a.skillId || '') ? '' : D.name[n.replace(/^support: /, '')]) || ''; }
function skills(set, D) {
  const out = [], id = k => 'Metadata/Items/Gems/' + k;
  for (const s of kids(set, 'Skill')) {
    if (s.a.enabled === 'false' || s.a.removed || s.a.source) continue;
    const G = kids(s, 'Gem').filter(g => g.a.enabled !== 'false').map(g => gemId(g, D)).filter(Boolean), A = G.filter(k => D.gems[k][1] !== 'S'), U = G.filter(k => D.gems[k][1] === 'S'); if (!A.length) continue;
    // une deuxième compétence dans la même gemme : rangée dedans si cette gemme l'accepte, sinon à part
    const host = A[0], put = A.slice(1).filter(k => D.fit.holds(D.gems[host][0], D.gems[k][0]));
    out.push({ n: s, id: id(host), support_skills: [...put, ...U].map(k => ({ id: id(k) })) });
    for (const k of A.slice(1)) if (!put.includes(k)) out.push({ n: s, id: id(k), support_skills: U.filter(u => D.fit.fits(D.gems[u][0], D.gems[k][0], U.map(x => D.gems[x][0]))).map(u => ({ id: id(u) })) });
  }
  return out;
}
const INV = { 'Weapon 1': 'Weapon1', 'Weapon 2': 'Offhand1', 'Weapon 1 Swap': 'Weapon2', 'Weapon 2 Swap': 'Offhand2', Helmet: 'Helm1', 'Body Armour': 'BodyArmour1', Gloves: 'Gloves1', Boots: 'Boots1', Amulet: 'Amulet1', Belt: 'Belt1', 'Ring 1': 'Ring1', 'Ring 2': 'Ring2' };
function gear(items, set, from) {
  const by = Object.fromEntries(kids(items, 'Item').map(i => [i.a.id, dec(i.t)])), out = [];
  for (const s of kids(set, 'Slot')) {
    const inv = INV[s.a.name], t = by[s.a.itemId]; if (!inv || !t) continue;
    const L = t.split(/\r?\n/).map(x => x.trim()).filter(Boolean), r = L.findIndex(x => /^Rarity:/i.test(x)), rar = (/^Rarity:\s*(\w+)/i.exec(L[r] || '') || [])[1] || ''; if (r < 0) continue;
    const named = /^(RARE|UNIQUE|RELIC)$/i.test(rar), nm = L[r + 1] || '', base = named ? L[r + 2] || '' : nm, im = L.findIndex(x => /^Implicits:/i.test(x)), n = im < 0 ? 0 : +(/\d+/.exec(L[im]) || [0])[0];
    const mods = im < 0 ? [] : L.slice(im + 1 + n).filter(x => !/\{[^}]*(rune|enchant|disabled)[^}]*\}/i.test(x)).map(x => x.replace(/\{[^}]*\}/g, '').trim()).filter(x => /[a-z]{3}/i.test(x) && !/^(Corrupted|Mirrored|Sanctified)$/i.test(x));
    const o = { inventory_id: inv, additional_text: [cut(base, 60), ...mods.slice(0, 10).map((x, i) => `${i + 1}. ${cut(x, 120)}`)].join('\n') };
    if (/^(UNIQUE|RELIC)$/i.test(rar)) o.unique_name = cut(nm, 60); if (from > 1) o.level_interval = [from, 100]; out.push(o);
  }
  return out;
}
// → { E: build au format de buildfile.js, main: sort principal, cls, lv } ou null
function read(text, live) {
  const X = kid(xml(text), 'PathOfBuilding2') || kid(xml(text), 'PathOfBuilding'), B = kid(X, 'Build'); if (!B) return null;
  const D = data(live), lv = Math.max(1, Math.min(100, +B.a.level || 1)), T = kid(X, 'Tree'), I = kid(X, 'Items'), SS = kid(X, 'Skills');
  const specs = kids(T, 'Spec'), ss = kids(SS, 'SkillSet'), is = kids(I, 'ItemSet'), cls = cut(B.a.className, 30), asc = /^(None)?$/.test(B.a.ascendClassName || '') ? '' : cut(B.a.ascendClassName, 30);
  const actS = ss.find(x => x.a.id === SS.a.activeSkillSet) || ss[0] || SS, actI = is.find(x => x.a.id === I.a.activeItemSet) || is[0] || I, actT = specs[(+(T && T.a.activeSpec) || 1) - 1] || specs[0];
  const steps = specs.map(sp => ({ sp, t: title(sp.a.title), s: mate(ss, sp.a.title), i: mate(is, sp.a.title) })), many = specs.length > 1 && steps.every(x => x.t) && new Set(steps.map(x => x.t)).size === steps.length;
  const use = many ? steps.slice(0, 30) : [{ sp: actT, t: '', s: actS, i: actI }], name = `${asc || cls || 'Build'} niveau ${lv}`;
  const files = use.map(u => {
    const nodes = a => String(a || '').split(',').filter(x => /^\d+$/.test(x)), W = {}; kids(u.sp, 'WeaponSet1').forEach(w => nodes(w.a.nodes).forEach(k => { W[k] = 1; })); kids(u.sp, 'WeaponSet2').forEach(w => nodes(w.a.nodes).forEach(k => { W[k] = 2; }));
    const ai = (u.sp && u.sp.a.ascendancyInternalId) || (Object.keys(D.asc).find(k => D.asc[k].n === asc) || ''), ids = nodes(u.sp && u.sp.a.nodes), tr = ids.map(k => D.num[k]).filter(Boolean), set = {}; ids.forEach(k => { if (D.num[k] && W[k]) set[D.num[k]] = W[k]; });
    const order = D.P.order(tr, cls), an = ids.map(k => D.ak[k]).filter(Boolean);
    const sk = u.s ? skills(u.s, D) : [];
    return { n: u.t || name, main: sk, b: { name: u.t || name, author: '', link: '', ascendancy: ai, passives: [...order, ...an].map(k => set[k] ? { id: k, weapon_set: set[k] } : { id: k }), skills: sk.map(({ n, ...x }) => x), inventory_slots: u.i ? gear(I, u.i, many && is.length > 1 ? 1 : Math.min(65, lv)) : [] } };
  }).filter(f => f.b.passives.length || f.b.skills.length);
  if (!files.length) return null;
  const mg = kids(actS, 'Skill')[(+B.a.mainSocketGroup || 1) - 1], m = mg && files.flatMap(f => f.main).find(x => x.n === mg), id = 'g-pob-' + crypto.createHash('sha1').update(JSON.stringify(files.map(f => f.b))).digest('hex').slice(0, 10);
  files.forEach(f => { delete f.main; });
  return { E: { id, title: name + ' (code PoB)', link: '', author: 'code Path of Building', pob: 1, files }, main: m ? D.gems[m.id.split('/').pop()][0] : '', cls: asc || cls, lv, steps: many ? files.length : 1 };
}
module.exports = { read, xml };
