// Pose tout seul ce que le build demande dans le dossier du jeu : le fichier Build Planner et un filtre de loot.
// Règle : on n'écrit que NOS fichiers. Un fichier de la personne, ou un des nôtres qu'elle a modifié, n'est jamais remplacé.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const VER = 1, MAXF = 3e6, sha = t => crypto.createHash('sha1').update(t).digest('hex');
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

// ---- couleurs : rose fluo = pour ton build, comme dans les filtres déjà faits pour la personne ----
const LOOK = {
  top: ['SetFontSize 45', 'SetTextColor 255 255 255 255', 'SetBorderColor 255 255 255 255', 'SetBackgroundColor 255 0 200 255', 'PlayAlertSound 5 300', 'PlayEffect Pink', 'MinimapIcon 0 Pink Star'],
  mid: ['SetFontSize 42', 'SetTextColor 255 255 255 255', 'SetBorderColor 255 255 255 255', 'SetBackgroundColor 220 0 180 255', 'PlayAlertSound 5 200', 'PlayEffect Pink Temp', 'MinimapIcon 1 Pink Star'],
  low: ['SetFontSize 38', 'SetTextColor 255 255 255 255', 'SetBorderColor 255 0 200 255', 'SetBackgroundColor 150 0 120 255', 'MinimapIcon 2 Pink Diamond'],
};
const q = L => L.map(x => `"${x}"`).join(' ');
const DEF = { Armour: 'BaseArmour', Evasion: 'BaseEvasion', 'Energy Shield': 'BaseEnergyShield' };
const defCond = t => { const T = t.split('/'); return Object.keys(DEF).map(k => `${DEF[k]} ${T.includes(k) ? '> 0' : '0'}`); };

// F = { camp: { w, b, u, d }, end: { … }, lin } ; w = classes, b = bases du guide, u = uniques du guide, d = { type de défense: [classes] }
function rules(F, K, UB, bases) {
  const out = [], lost = [], C = L => [...new Set(L || [])].filter(x => K.c.has(x) || (lost.push(x), false)), put = (note, cond, look) => out.push(`Show # OVERLAY ${ascii(note)}`, ...cond.map(x => '\t' + x), ...LOOK[look].map(x => '\t' + x), '');
  const CA = 'AreaLevel <= 64', EN = 'AreaLevel >= 65', R = 'Rarity Rare', M = 'Rarity Magic', camp = F.camp || {}, end = F.end || {};
  // uniques du guide : le jeu ne dit que la base, pas lequel c'est
  const un = [...new Set([...(camp.u || []), ...(end.u || [])])], ub = [...new Set(un.map(n => UB[n]).filter(b => K.b.has(b)))]; un.forEach(n => { if (!K.b.has(UB[n])) lost.push(n); });
  if (ub.length) put('unique du guide (base)', ['Rarity Unique', 'BaseType == ' + q(ub)], 'top');
  const lin = (F.lin || []).filter(n => K.b.has(n)); if (lin.length) put('supports de lignee du guide', ['Class == "Skill Gems" "Support Gems"', 'BaseType == ' + q(lin)], 'top');
  // armes et main secondaire, campagne : bleues et blanches tant que la base n'est pas dépassée
  const wc = C(camp.w), we = C(end.w);
  const sing = c => ({ Staves: 'Staff', Quarterstaves: 'Quarterstaff', Foci: 'Focus' }[c] || c.replace(/s$/, ''));
  for (const c of wc) {
    const r = [...new Set((bases || []).filter(b => b.c === sing(c) && !/^Rune/.test(b.n)).map(b => b.r))].sort((a, b) => a - b); let last = '';
    for (let a = 10; a <= 60; a += 10) { const ok = r.filter(x => x <= a), th = Math.min(a - 5, ok[ok.length - 2] || 0); if (th > 0) out.push(`Hide # OVERLAY ${c} base depassee zone ${a}+`, '\tRarity Normal Magic', '\tQuality 0', '\tSockets 0', `\tClass == "${c}"`, `\tAreaLevel >= ${a}`, `\tAreaLevel <= ${a === 60 ? 64 : a + 9}`, `\tDropLevel < ${th}`, ''); last = th; }
  }
  if (wc.length) { put('arme du build rare', [R, 'Class == ' + q(wc), CA], 'top'); put('arme du build bleue', [M, 'Class == ' + q(wc), CA], 'mid'); put('arme du build blanche', ['Rarity Normal', 'Class == ' + q(wc), CA], 'low'); }
  const gb = L => [...new Set(L || [])].filter(n => K.b.has(n)), eb = gb(end.b), cb = gb(camp.b).filter(n => !eb.includes(n));
  if (cb.length) put('base du guide, campagne', ['Rarity Normal Magic Rare', 'BaseType == ' + q(cb), CA], 'mid');
  if (eb.length) { put('base du guide rare', [R, 'BaseType == ' + q(eb), EN], 'top'); put('base du guide a crafter', ['Rarity Normal Magic', 'BaseType == ' + q(eb), 'ItemLevel >= 80', EN], 'low'); }
  if (we.length) {
    const hi = [...new Set((bases || []).filter(b => we.some(c => sing(c) === b.c) && b.r >= 65 && K.b.has(b.n)).map(b => b.n))];
    if (hi.length) put('arme du build, meilleures bases', [R, 'BaseType == ' + q(hi), EN], 'top');
    put('arme du build, bons mods', [R, 'Class == ' + q(we), 'UnidentifiedItemTier >= 3', EN], 'mid');
  }
  for (const t in camp.d || {}) { const c = C(camp.d[t]); if (!c.length) continue; put(`armure ${t} rare`, [R, 'Class == ' + q(c), ...defCond(t), CA], 'mid'); put(`armure ${t} bleue`, [M, 'Class == ' + q(c), ...defCond(t), CA], 'low'); }
  for (const t in end.d || {}) { const c = C(end.d[t]); if (c.length) put(`armure ${t}, bons mods`, [R, 'Class == ' + q(c), ...defCond(t), 'ItemLevel >= 75', 'UnidentifiedItemTier >= 3', EN], 'mid'); }
  put('bijoux rares, campagne', [R, 'Class == "Amulets" "Rings" "Belts"', CA], 'mid'); put('bijoux rares, bons mods', [R, 'Class == "Amulets" "Rings" "Belts"', 'UnidentifiedItemTier >= 3', EN], 'top');
  const G = 'BaseType == "Uncut Skill Gem" "Uncut Spirit Gem" "Uncut Support Gem"';
  put('gemmes 18-19', ['GemLevel >= 18', 'GemLevel <= 19', G], 'top'); put('gemmes, campagne', ['GemLevel <= 17', G, CA], 'mid'); put('emplacements de support', [`BaseType == "Lesser Jeweller's Orb" "Greater Jeweller's Orb"`], 'mid');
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
function filterText(D, base, baseName, K, UB, bases) {
  const R = rules(D.filt, K, UB, bases), all = new Set((bases || []).map(b => b.n));
  return { lost: R.lost, text: ['#' + '='.repeat(100), `# Filtre cree par l'overlay pour : ${ascii(D.name)}`, `# Base : ${ascii(baseName)} (le fichier d'origine n'a pas ete modifie)`, '# NeverSink Item Filter : Copyright (c) 2026 NeverSink, licence MIT, https://github.com/NeverSinkDev/NeverSink-Filter-for-PoE2', '# ROSE FLUO = utile pour ton build. Le reste suit le filtre de base.', '# Ne modifie pas ce fichier : copie-le sous un autre nom, sinon l\'overlay en cree un second.', '#' + '='.repeat(100), '', R.text, baseOf(base, all)].join('\n').replace(/\r?\n/g, '\r\n') };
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
  same(dir, B) { const k = b => sha(JSON.stringify([b.skills, b.passives, b.inventory_slots])), w = k(B); for (const f of fs.readdirSync(dir).filter(x => /\.build$/i.test(x)).slice(0, 200)) { if (this.ours(f)) continue; try { if (k(JSON.parse(readText(path.join(dir, f)))) === w) return f; } catch (e) {} } return ''; }
  apply(D, mode) {
    const M = this.mem(), id = String(D && D.id || ''); if (!/^g-[a-z0-9.-]+$/.test(id) || !D.plan || !D.filt) return false;
    const old = M[id] || {}, use = mode === 'ns' ? '' : this.mine(old), key = sha(JSON.stringify([VER, D, use]));
    if (old.key === key && !old.err) return false;
    const N = M[id] = { key, at: Date.now() };
    if (!fs.existsSync(this.dir)) { N.err = 'nodir'; return true; }
    try { const dir = path.join(this.dir, 'BuildPlanner'); fs.mkdirSync(dir, { recursive: true }); const s = this.same(dir, D.plan); N.plan = s ? { f: s, own: 1 } : this.put(dir, fileName(D.plan.name || D.name), '.build', JSON.stringify(D.plan, null, 1), old.plan); } catch (e) { N.err = 'plan'; this.dbg('fichier Build Planner non écrit : ' + e.message); }
    try {
      const B = this.base(); let t = B.t, b = '', f = use; if (f) try { const x = readText(path.join(this.dir, f)); if (/^\s*Show\b/m.test(x) && !x.includes('\ufffd')) { t = x; b = f; } } catch (e) {}
      const R = filterText(D, t, b || 'NeverSink 1.0.3b', B.K, B.UB, this.bases()); N.filt = { ...this.put(this.dir, 'Overlay - ' + fileName(D.name), '.filter', R.text, old.filt), b, mode: mode || '', lost: R.lost.slice(0, 12) };
    } catch (e) { N.err = N.err || 'filt'; this.dbg('filtre non écrit : ' + e.message); }
    this.dbg('build posé : ' + id + ' → ' + [N.plan && N.plan.f, N.filt && N.filt.f, N.err].filter(Boolean).join(' ; ')); return true;
  }
  // état pour l'écran : un fichier effacé depuis est signalé
  view() { const M = this.mem(), o = {}; for (const k in M) { const x = M[k], ex = (d, y) => y && fs.existsSync(path.join(this.dir, d, y.f)); o[k] = { err: x.err || '', plan: x.plan ? { f: x.plan.f, own: !!x.plan.own, ok: !!ex('BuildPlanner', x.plan) } : null, filt: x.filt ? { f: x.filt.f, b: x.filt.b, lost: x.filt.lost, ok: !!ex('', x.filt) } : null }; } return o; }
}
module.exports = { Poser, rules, known, baseOf, filterText, fileName, GEAR };
