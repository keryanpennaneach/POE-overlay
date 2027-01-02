// Pose tout seul ce que le build demande dans le dossier du jeu : le fichier Build Planner et un filtre de loot.
// Règle : on n'écrit que NOS fichiers. Un fichier de la personne, ou un des nôtres qu'elle a modifié, n'est jamais remplacé.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { lint, style, act } = require('./filtre.js');
const VER = 2, MAXF = 3e6, sha = t => crypto.createHash('sha1').update(t).digest('hex');
const GEAR = ['Amulets', 'Belts', 'Body Armours', 'Boots', 'Bows', 'Bucklers', 'Crest Shields', 'Crossbows', 'Daggers', 'Foci', 'Gloves', 'Helmets', 'One Hand Maces', 'One Hand Swords', 'Quarterstaves', 'Quivers', 'Rings', 'Sceptres', 'Spears', 'Staves', 'Talismans', 'Targes', 'Tower Shields', 'Traps', 'Two Hand Maces', 'Two Hand Swords', 'Wands'];
const ascii = t => String(t || '').normalize('NFD').replace(/[^\x20-\x7e]/g, '').trim();
const fileName = t => ascii(t).replace(/[<>:"/\\|?*]/g, ' ').replace(/\s+/g, ' ').replace(/[. ]+$/, '').slice(0, 70).trim() || 'Build';
function readText(f) {
  const s = fs.statSync(f); if (!s.isFile() || s.size > MAXF) return ''; const b = fs.readFileSync(f);
  return (b[0] === 0xff && b[1] === 0xfe ? b.toString('utf16le') : b.toString('utf8')).replace(/^\uFEFF/, '');
}
const names = l => (l.match(/"([^"]*)"/g) || []).map(x => x.slice(1, -1));
// noms connus du filtre NeverSink : un nom que le jeu ne connaît pas empêche tout le filtre de se charger
function known(base) { const c = new Set(), b = new Set(); for (const l of base.split(/\r?\n/)) { const m = /^\s*(Class|BaseType)\s*==\s*(.+)$/.exec(l); if (m) for (const n of names(m[2])) (m[1] === 'Class' ? c : b).add(n); } return { c, b }; }

const q = L => L.map(x => `"${x}"`).join(' ');
const DEF = { Armour: 'BaseArmour', Evasion: 'BaseEvasion', 'Energy Shield': 'BaseEnergyShield' };
const defCond = t => { const T = t.split('/'); return Object.keys(DEF).map(k => `${DEF[k]} ${T.includes(k) ? '> 0' : '0'}`); };

// Paliers : le filtre ne connaît pas ton niveau, seulement celui de la zone. Un palier du guide « niveaux a à z » devient
// « zones a-3 à z+2 » : la nouvelle arme s'allume un peu avant de pouvoir la porter, l'ancienne s'éteint un peu après.
const MAPS = 68, zone = (a, z) => a > 64 ? null : [Math.max(1, a - 3), z >= MAPS ? 64 : z + 2];
const REQ = [0, 3, 6, 10, 14, 18, 22, 26, 31, 36, 41, 46, 52, 58, 64, 66, 72, 78, 84, 90];   // niveau requis par niveau de gemme (PoB2)
// F = { w: [[classe, a, z]], b: [[base, a, z]], d: [[défense, classe, a, z]], u: [uniques], lin: [supports], keep: [noms cités] } ; V = couleurs et prix (filtre.js)
function rules(F, K, UB, bases, V) {
  const out = [], lost = [], L = V.L, ck = x => K.c.has(x) || (lost.push(x), false), put = (note, cond, k) => out.push(`Show # OVERLAY ${ascii(note)}`, ...cond.filter(Boolean).map(x => '\t' + x), ...L[k].map(x => '\t' + x), '');
  const EN = 'AreaLevel >= 65', R = 'Rarity Rare', M = 'Rarity Magic', ar = r => [r[0] > 1 ? `AreaLevel >= ${r[0]}` : '', `AreaLevel <= ${r[1]}`];
  // mêmes zones : un seul bloc
  const camp = (T, f) => { const G = new Map(); for (const x of T) { const r = zone(...x.slice(-2)); if (!r) continue; const k = r.join('-'), g = G.get(k) || { r, n: [] }; G.set(k, g); if (!g.n.includes(x[0])) g.n.push(x[0]); } for (const g of [...G.values()].sort((a, b) => a.r[0] - b.r[0] || a.r[1] - b.r[1])) f(g.n, g.r, `zones ${g.r[0]}-${g.r[1]}`); };
  const end = T => [...new Set(T.filter(x => x[x.length - 1] >= MAPS).map(x => x[0]))];
  // uniques du guide : le jeu ne dit que la base, pas lequel c'est
  const ub = [...new Set((F.u || []).map(n => UB[n]).filter(b => K.b.has(b)))]; (F.u || []).forEach(n => { if (!K.b.has(UB[n])) lost.push(n); });
  if (ub.length) put('unique du guide (base)', ['Rarity Unique', 'BaseType == ' + q(ub)], 'bt');
  const lin = (F.lin || []).filter(n => K.b.has(n)); if (lin.length) put('supports de lignee du guide', ['Class == "Skill Gems" "Support Gems"', 'BaseType == ' + q(lin)], 'bt');
  if (V.top) out.push(V.top);
  const kp = (F.keep || []).filter(n => K.b.has(n)); if (kp.length) put('cite par le guide', ['BaseType == ' + q(kp)], 'bm');
  const B = (F.b || []).filter(x => K.b.has(x[0])), W = (F.w || []).filter(x => ck(x[0])), D = (F.d || []).filter(x => ck(x[1]));
  camp(B, (n, r, z) => put('base du guide ' + z, ['Rarity Normal Magic Rare', 'BaseType == ' + q(n), ...ar(r)], 'bm'));
  const eb = end(B); if (eb.length) { put('base du guide rare, maps', [R, 'BaseType == ' + q(eb), EN], 'bt'); put('base du guide a crafter, maps', ['Rarity Normal Magic', 'BaseType == ' + q(eb), 'ItemLevel >= 80', EN], 'bl'); }
  // armes et main secondaire, campagne : bleues et blanches tant que la base n'est pas dépassée
  const sing = c => ({ Staves: 'Staff', Quarterstaves: 'Quarterstaff', Foci: 'Focus' }[c] || c.replace(/s$/, ''));
  camp(W, (n, r, z) => {
    for (const c of n) { const lv = [...new Set((bases || []).filter(b => b.c === sing(c) && !/^Rune/.test(b.n)).map(b => b.r))].sort((a, b) => a - b);
      for (let a = 10; a <= 60; a += 10) { const A = Math.max(a, r[0]), Z = Math.min(a + 9, r[1], 64), ok = lv.filter(x => x <= a), th = Math.min(a - 5, ok[ok.length - 2] || 0); if (th > 0 && A <= Z) out.push(`Hide # OVERLAY ${c} base depassee zones ${A}-${Z}`, '\tRarity Normal Magic', '\tQuality 0', '\tSockets 0', `\tClass == "${c}"`, `\tAreaLevel >= ${A}`, `\tAreaLevel <= ${Z}`, `\tDropLevel < ${th}`, ''); } }
    put('arme du build rare ' + z, [R, 'Class == ' + q(n), ...ar(r)], 'bt'); put('arme du build bleue ' + z, [M, 'Class == ' + q(n), ...ar(r)], 'bm'); put('arme du build blanche ' + z, ['Rarity Normal', 'Class == ' + q(n), ...ar(r)], 'bl');
  });
  const we = end(W);
  if (we.length) {
    const hi = [...new Set((bases || []).filter(b => we.some(c => sing(c) === b.c) && b.r >= 65 && K.b.has(b.n)).map(b => b.n))];
    if (hi.length) put('arme du build, meilleures bases', [R, 'BaseType == ' + q(hi), EN], 'bt');
    put('arme du build, bons mods', [R, 'Class == ' + q(we), 'UnidentifiedItemTier >= 3', EN], 'bm');
  }
  for (const t of new Set(D.map(x => x[0]))) { const T = D.filter(x => x[0] === t).map(x => x.slice(1));
    camp(T, (n, r, z) => { put(`armure ${t} rare ${z}`, [R, 'Class == ' + q(n), ...defCond(t), ...ar(r)], 'bm'); put(`armure ${t} bleue ${z}`, [M, 'Class == ' + q(n), ...defCond(t), ...ar(r)], 'bl'); });
    const c = end(T); if (c.length) put(`armure ${t}, bons mods`, [R, 'Class == ' + q(c), ...defCond(t), 'ItemLevel >= 75', 'UnidentifiedItemTier >= 3', EN], 'bm'); }
  put('bijoux rares, campagne', [R, 'Class == "Amulets" "Rings" "Belts"', 'AreaLevel <= 64'], 'bm'); put('bijoux rares, bons mods', [R, 'Class == "Amulets" "Rings" "Belts"', 'UnidentifiedItemTier >= 3', EN], 'bt');
  // gemmes brutes : allumées tant qu'une gemme plus haute de deux niveaux n'est pas encore utilisable dans la zone
  const SG = 'BaseType "Uncut Skill Gem" "Uncut Spirit Gem"', NSZ = { 14: 65, 15: 69, 16: 73, 17: 77, 18: 79 };
  put('gemmes 19 et plus', ['GemLevel >= 19', SG], 'gm'); for (let n = 18; n >= 1; n--) put('gemmes niveau ' + n, ['GemLevel ' + n, SG, `AreaLevel <= ${NSZ[n] || REQ[n + 1] + 1}`], 'gm');
  put('gemmes de support, campagne', ['BaseType "Uncut Support Gem"', 'AreaLevel <= 64'], 'gm'); put('emplacements de support, campagne', [`BaseType == "Lesser Jeweller's Orb"`, 'AreaLevel <= 64'], 'bm'); put('emplacements de support', [`BaseType == "Greater Jeweller's Orb"`], 'bm');
  if (V.rest) out.push(V.rest);
  return { text: out.join('\n'), lost: [...new Set(lost)] };
}
// filtre de départ de la personne : on enlève les règles d'équipement d'un AUTRE build, posées avant la partie NeverSink ; le reste est gardé tel quel
function baseOf(t, allBases) {
  const at = t.search(/^# \[\[0100\]\] Gold\s*\r?\n#=/m); if (at < 0) return t;
  const keep = b => {
    if (!/^(Show|Hide)\b/.test(b)) return true; const c = names((/^\s*Class\b.*$/m.exec(b) || [''])[0]), n = names((/^\s*BaseType\b.*$/m.exec(b) || [''])[0]);
    if (c.length && c.length < 20 && c.every(x => GEAR.includes(x))) return false;
    return !(!c.length && n.length && n.length <= 3 && n.every(x => allBases.has(x)) && /^\s*Rarity\b(?!.*Unique)/m.test(b));
  };
  return t.slice(0, at).split(/^(?=(?:Show|Hide)\b)/m).filter(keep).join('') + t.slice(at);
}
function filterText(D, base, baseName, K, UB, bases, V) {
  let R = rules(D.filt, K, UB, bases, V), bad = lint(R.text, K); const all = new Set((bases || []).map(b => b.n));
  // une ligne douteuse : on retire d'abord la partie prix, et si ça ne suffit pas on n'écrit rien
  if (bad.length && (V.top || V.rest)) { const b2 = lint((R = rules(D.filt, K, UB, bases, { ...V, top: '', rest: '' })).text, K); if (!b2.length) { V.bad = bad[0]; bad = []; } }
  if (bad.length) throw new Error('règle refusée au contrôle : ' + bad[0]);
  return { lost: R.lost, text: ['#' + '='.repeat(100), `# Filtre cree par l'overlay pour : ${ascii(D.name)}`, `# Base : ${ascii(baseName)} (le fichier d'origine n'a pas ete modifie)`, '# NeverSink Item Filter : Copyright (c) 2026 NeverSink, licence MIT, https://github.com/NeverSinkDev/NeverSink-Filter-for-PoE2', '# Couleurs : la legende est dans l\'overlay, page Filtre.', '# Ne modifie pas ce fichier : copie-le sous un autre nom, sinon l\'overlay en cree un second.', '#' + '='.repeat(100), '', R.text, baseOf(base, all)].join('\n').replace(/\r?\n/g, '\r\n') };
}

class Poser {
  // dir = Documents\My Games\Path of Exile 2 ; mem = ce qu'on a écrit (dans config.json) ; bases() = bases du jeu
  constructor(o) { Object.assign(this, o); this.ns = null; }
  base() { if (!this.ns) { const t = fs.readFileSync(path.join(this.live, 'filtre', 'base-neversink.filter'), 'utf8'); this.ns = { t, K: known(t), UB: JSON.parse(fs.readFileSync(path.join(this.live, 'filtre', 'uniques.json'), 'utf8')) }; } return this.ns; }
  // filtre que la personne utilise en jeu, d'après les réglages du jeu ; '' si c'est le nôtre, aucun, ou un filtre en ligne
  active() { try { const n = (/^item_filter=(.+)$/m.exec(readText(path.join(this.dir, 'poe2_production_Config.ini'))) || [])[1]; const f = n && path.basename(n.trim()); return f && /\.filter$/i.test(f) && !this.ours(f) && !/^Overlay - /.test(f) && fs.existsSync(path.join(this.dir, f)) ? f : ''; } catch (e) { return ''; } }
  // filtre de départ : celui déjà retenu pour ce build, sinon celui du jeu, sinon le dernier qui a servi
  mine(old) { const has = f => f && fs.existsSync(path.join(this.dir, f)) ? f : ''; if (old && old.filt && old.filt.mode !== 'ns') return has(old.filt.b); const M = this.mem(); return this.active() || has(Object.values(M).filter(x => x.filt && x.filt.b).sort((a, b) => b.at - a.at).map(x => x.filt.b)[0]); }
  ours(f) { const M = this.mem(); return Object.keys(M).some(k => ['plan', 'filt'].some(x => M[k][x] && M[k][x].f === f)); }
  put(dir, stem, ext, text, old) {
    const h = sha(text), file = n => path.join(dir, n), cur = n => { try { return sha(fs.readFileSync(file(n))); } catch (e) { return ''; } };
    let f = ''; const o = old && old.f && path.extname(old.f) === ext && old.f.startsWith(stem) ? old : null;
    if (o) { const c = cur(o.f); if (!c || c === o.h || c === h) f = o.f; }
    for (let i = 1; !f && i < 30; i++) { const n = stem + (i > 1 ? ` (${i})` : '') + ext, c = cur(n); if (!c && !fs.existsSync(file(n)) || c === h) f = n; }
    if (!f) throw new Error('trop de fichiers du même nom');
    if (cur(f) !== h) { const tmp = file('.overlay-' + process.pid + '.tmp'); fs.writeFileSync(tmp, text); fs.renameSync(tmp, file(f)); }
    return { f, h };
  }
  // même build déjà présent dans le dossier (téléchargé directement là) : pas de doublon
  same(dir, B, my) { const k = b => sha(JSON.stringify([b.skills, b.passives, b.inventory_slots])), w = k(B); for (const f of fs.readdirSync(dir).filter(x => /\.build$/i.test(x)).slice(0, 200)) { if (f === my || this.ours(f)) continue; try { if (k(JSON.parse(readText(path.join(dir, f)))) === w) return f; } catch (e) {} } return ''; }
  // view(K, UB) = couleurs et prix du moment (filtre.js). Sans guide importé (id « x-… »), seul le filtre est écrit.
  apply(D, mode, view) {
    const M = this.mem(), id = String(D && D.id || ''); if (!/^[gx]-[a-z0-9.-]+$/.test(id) || !D.plan && id[0] === 'g' || !D.filt) return false;
    const old = M[id] || {}, use = mode === 'ns' ? '' : this.mine(old); let t = '', b = '', K = null, V = null;
    try { const B = this.base(); t = B.t; K = B.K; if (use) try { const x = readText(path.join(this.dir, use)); if (/^\s*Show\b/m.test(x) && !x.includes('\ufffd')) { t = x; b = use; const k = known(x); K = { c: new Set([...K.c, ...k.c]), b: new Set([...K.b, ...k.b]) }; } } catch (e) {} V = view ? view(K, B.UB) : null; } catch (e) { this.dbg('filtre de départ illisible : ' + e.message); }
    V = V || { L: Object.fromEntries(Object.entries(style()).map(([k, s]) => [k, act(s)])), map: {}, top: '', rest: '' }; this.lastMap = V.map;
    const key = sha(JSON.stringify([VER, D, use, V.L, V.top, V.rest, sha(t)]));
    if (old.key === key && !old.err) return false;
    const N = M[id] = { key, at: Date.now() };
    if (!fs.existsSync(this.dir)) { N.err = 'nodir'; return true; }
    if (D.plan) try { const dir = path.join(this.dir, 'BuildPlanner'); fs.mkdirSync(dir, { recursive: true }); const s = this.same(dir, D.plan, old.plan && !old.plan.own ? old.plan.f : ''); N.plan = s ? { f: s, own: 1 } : this.put(dir, fileName(D.plan.name || D.name), '.build', JSON.stringify(D.plan, null, 1), old.plan); } catch (e) { N.err = 'plan'; this.dbg('fichier Build Planner non écrit : ' + e.message); }
    try {
      if (!K) throw new Error('filtre NeverSink absent'); const of = old.filt || {}, R = filterText(D, t, b || 'NeverSink 1.0.3b', K, this.base().UB, this.bases(), V), w = this.put(this.dir, 'Overlay - ' + fileName(D.name), '.filter', R.text, old.filt);
      N.filt = { ...w, b, mode: mode || '', lost: R.lost.slice(0, 12), at: of.h === w.h && of.at || Date.now(), lu: of.f === w.f ? of.lu : undefined, why: of.why || '', ask: of.ask || 0, ch: of.ch || [] }; if (V.bad) this.dbg('filtre écrit sans les prix, ligne refusée au contrôle : ' + V.bad);
    } catch (e) { N.err = N.err || 'filt'; if (old.filt) N.filt = old.filt; this.dbg('filtre non écrit : ' + e.message); }
    this.dbg('build posé : ' + id + ' → ' + [N.plan && N.plan.f, N.filt && N.filt.f, N.err].filter(Boolean).join(' ; ')); return true;
  }
  // état pour l'écran : un fichier effacé depuis est signalé
  view() { const M = this.mem(), o = {}; for (const k in M) { const x = M[k], ex = (d, y) => y && fs.existsSync(path.join(this.dir, d, y.f)); o[k] = { err: x.err || '', plan: x.plan ? { f: x.plan.f, own: !!x.plan.own, ok: !!ex('BuildPlanner', x.plan) } : null, filt: x.filt ? { f: x.filt.f, b: x.filt.b, lost: x.filt.lost, ok: !!ex('', x.filt) } : null }; } return o; }
}
module.exports = { Poser, rules, known, baseOf, filterText, fileName, GEAR };
