// Filtre de loot : couleurs choisies par la personne, prix poe.ninja classés par valeur, légende, et rappel « recharge le filtre ».
// poser.js écrit le fichier ; ici on calcule ce qu'on y met. Syntaxe : https://www.pathofexile.com/item-filter/about
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const sha = t => crypto.createHash('sha1').update(t).digest('hex');
const COL = ['Red', 'Green', 'Blue', 'Brown', 'White', 'Yellow', 'Cyan', 'Grey', 'Orange', 'Pink', 'Purple'];
// catégorie : taille, texte, bord, fond (+ opacité), faisceau et icône, son, [n° du son, volume, taille d'icône, forme, faisceau bref]
const CAT = {
  bt: [45, '#ffffff', '#ffffff', '#ff00c8', 'Pink', 1, [5, 300, 0, 'Star', 0]],
  bm: [42, '#ffffff', '#ffffff', '#dc00b4', 'Pink', 1, [5, 200, 1, 'Star', 1]],
  bl: [38, '#ffffff', '#ff00c8', '#960078', 'Pink', 0, [5, 100, 2, 'Diamond', 1]],
  gm: [42, '#14f0f0', '#14f0f0', '#06003c', 'Cyan', 1, [2, 300, 1, 'Triangle', 0]],
  div: [45, '#ff0000', '#ff0000', '#ffffff', 'Red', 1, [6, 300, 0, 'Star', 0]],
  ch: [45, '#ffffff', '#ffffff', '#f5695a', 'Orange', 1, [1, 300, 0, 'Circle', 0]],
  ex: [42, '#00ff5a', '#00ff5a', '#000000', 'Green', 1, [2, 250, 1, 'Circle', 0]],
  mn: [38, '#f0cf84', '#f0cf84', '#14140f', 'White', 0, [2, 100, 2, 'Circle', 1]],
  un: [45, '#ffffff', '#ffffff', '#bc6025', 'Yellow', 1, [1, 300, 0, 'Star', 0]],
  uv: [45, '#000000', '#ffd24a', '#bc6025', 'Blue', 1, [1, 300, 0, 'Star', 0]],
  lo: [20, '#9a9a9a', '#3a3a3a', '#141414', '', 0, [2, 50, 2, 'Circle', 1]],
};
const HEX = /^#[0-9a-f]{6}$/i, rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(' ');
// réglages relus avec méfiance : une valeur étrange dans le filtre empêcherait le jeu de le charger
function style(u) {
  const o = {};
  for (const k in CAT) { const [z, t, b, f, e, s, x] = CAT[k], m = (u && u[k]) || {}; o[k] = { z, t: HEX.test(m.t) ? m.t.toLowerCase() : t, b: HEX.test(m.b) ? m.b.toLowerCase() : b, f: HEX.test(m.f) ? m.f.toLowerCase() : f, e: m.e === '' || COL.includes(m.e) ? m.e : e, s: m.s === 0 || m.s === 1 ? m.s : s, x }; }
  return o;
}
const act = s => [`SetFontSize ${s.z}`, `SetTextColor ${rgb(s.t)} 255`, `SetBorderColor ${rgb(s.b)} 255`, `SetBackgroundColor ${rgb(s.f)} 255`, ...(s.s ? [`PlayAlertSound ${s.x[0]} ${s.x[1]}`] : []), ...(s.e ? [`PlayEffect ${s.e}${s.x[4] ? ' Temp' : ''}`, `MinimapIcon ${s.x[2]} ${s.e} ${s.x[3]}`] : [])];

// ---- prix : chaque objet connu de poe.ninja va dans une catégorie de valeur ----
// raw = { type: [[genre, nom, base, niveau ou rareté, prix en Divine, échanges ou annonces]] } ; genre c = monnaie, g = gemme brute, t = tablette, u = unique
// réponse de poe.ninja → liste courte
function rawOf(t, j) {
  const nm = {}; (j.items || []).forEach(i => nm[i.id] = i.name);
  return (j.lines || []).map(l => {
    if (nm[l.id]) { const n = nm[l.id], g = /^(Uncut \w+ Gem) \(Level (\d+)\)$/.exec(n); return g ? ['g', n, g[1], +g[2], l.primaryValue, l.volumePrimaryValue || 0] : ['c', n, n, '', l.primaryValue, l.volumePrimaryValue || 0]; }
    if (/^Unique/.test(t)) return ['u', l.name, l.baseType || '', '', l.primaryValue, l.listingCount || 0];
    return /^(Normal|Magic|Rare)$/.test(l.variant) ? ['t', l.name, l.baseType || l.name, l.variant, l.primaryValue, l.listingCount || 0] : null;
  }).filter(x => x && x[1] && x[4] > 0);
}
const CUR = { div: 'Divine Orb', ch: 'Chaos Orb', ex: 'Exalted Orb' }, STK = [1, 2, 3, 5, 10, 20];
function unitsOf(r) { return [['div', r.exalted], ['ch', r.exalted / r.chaos], ['ex', 1]].filter(x => isFinite(x[1]) && x[1] > 0).sort((a, b) => b[1] - a[1]); }
function classify(raw, rates, O, K, UB, last) {
  const U = unitsOf(rates), S = O.n * ((U.find(x => x[0] === O.cur) || [0, 1])[1]), keep = {}, map = {}, rows = [], unk = [];
  // un objet qui vaut pile le seuil ne change pas de camp à chaque relevé : il faut 8 % d'écart
  const ge = (p, thr, id) => { const was = last && last[id], r = p >= thr * (was === 1 ? 0.92 : was === 0 ? 1.08 : 0.995); keep[id] = r ? 1 : 0; return r; };
  const sid = 'S' + O.n + O.cur, rank = c => c === 'lo' ? -1 : c === 'mn' ? 0 : 1 + U.length - U.findIndex(x => x[0] === c);
  const cat = (p, id) => ge(p, S, id + '|' + sid) ? (U.find(x => ge(p, x[1], id + '|' + x[0])) || ['mn'])[0] : 'lo';
  const byBase = new Map();
  for (const t in raw) for (const [k, n, b, x, d, v] of raw[t]) {
    const p = d * rates.exalted; if (!(p > 0)) continue;
    if (k === 'u') { if (/^Rune(forged|mastered) /.test(b)) continue; if (!K.b.has(b)) { unk.push(n); continue; } const m = byBase.get(b) || new Map(); byBase.set(b, m); if (v >= 3) m.set(n, Math.min(p, m.get(n) || Infinity)); else if (!m.has(n)) m.set(n, null); continue; }
    if (k !== 'g' && !K.b.has(b)) { unk.push(n); continue; }
    if (k !== 't' && v < (k === 'g' ? 1 : 0.02)) { unk.push(n); continue; }   // presque aucun échange : prix pas fiable, on laisse le filtre de base décider
    const id = k + n + (k === 't' ? x : ''), c = cat(p, id), q = []; if (k === 'c') { let r = rank(c); for (const s of STK.slice(1)) { const y = cat(p * s, id + '*' + s); if (rank(y) > r) { q.push([s, y]); r = rank(y); } } }
    rows.push({ k, n: k === 't' ? `${n} (${{ Normal: 'blanche', Magic: 'bleue', Rare: 'rare' }[x] || x})` : n, b, x, p, c, q }); map[id] = c;
  }
  // uniques : le jeu ne montre que la base au sol. Tous les uniques de cette base comptent, même ceux sans prix.
  for (const n in UB) { const m = byBase.get(UB[n]); if (m && !m.has(n)) m.set(n, null); }
  for (const [b, m] of byBase) {
    const P = [...m.values()].filter(x => x != null), all = P.length === m.size, mx = Math.max(...P, 0), mn = Math.min(...P); if (!P.length) continue;
    const hi = ge(mx, S, 'u' + b + '|hi' + sid), lo = ge(mn, S, 'u' + b + '|lo' + sid), dv = ge(mn, (U.find(x => x[0] === 'div') || [0, Infinity])[1], 'u' + b + '|div');
    const big = ge(mx, (U.find(x => x[0] === 'div') || [0, Infinity])[1], 'u' + b + '|max'), c = all && lo ? dv ? 'div' : big ? 'uv' : 'un' : hi ? 'uv' : all ? 'lo' : ''; if (!c) { unk.push(...m.keys()); continue; }
    const L = [...m].sort((a, z) => (z[1] || 0) - (a[1] || 0)); rows.push({ k: 'u', n: L.map(x => x[0]).join(' ou '), b, p: mx, pmin: mn, all, c, q: [] }); map['u' + b] = c;
  }
  return { rows, map, keep, unk: [...new Set(unk)], U, S };
}
const q = L => L.map(x => `"${x}"`).join(' ');
// rend { top, rest } : blocs à 1 Divine et plus (placés avant les règles du build), puis tous les autres
function blocks(R, O, L) {
  const out = { top: [], rest: [] }, G = new Map(), add = (c, n, k, x, b) => { const id = [c, n, k, x].join('|'), g = G.get(id) || { c, n, k, x, b: [] }; G.set(id, g); g.b.push(b); };
  for (const r of R.rows) { add(r.c, 1, r.k, r.x, r.b); for (const [s, c] of r.q) add(c, s, r.k, r.x, r.b); }
  const o = ['div', 'ch', 'ex', 'un', 'uv', 'mn', 'lo'];
  for (const g of [...G.values()].sort((a, b) => b.n - a.n || o.indexOf(a.c) - o.indexOf(b.c))) {
    if (g.c === 'lo' && O.low === 'base') continue;
    const cond = [...(g.k === 'u' ? ['Rarity Unique'] : g.k === 't' ? ['Rarity ' + g.x] : g.k === 'g' ? ['GemLevel ' + g.x] : []), ...(g.n > 1 ? [`StackSize >= ${g.n}`] : []), (g.k === 'g' ? 'BaseType ' : 'BaseType == ') + q([...new Set(g.b)].sort()), ...(g.c === 'lo' ? ['AreaLevel >= 65'] : [])];
    const hide = g.c === 'lo' && O.low === 'hide';
    out[g.c === 'div' ? 'top' : 'rest'].push(`${hide ? 'Hide' : 'Show'} # OVERLAY prix ${g.c}${g.n > 1 ? ' pile de ' + g.n : ''}`, ...cond.map(x => '\t' + x), ...(hide ? [] : L[g.c].map(x => '\t' + x)), '');
  }
  return { top: out.top.join('\n'), rest: out.rest.join('\n') };
}

// ---- contrôle avant écriture : une seule ligne fausse et le jeu refuse tout le filtre ----
const NUM = '(>=|<=|==|=|>|<)? ?\\d+', C3 = '(25[0-5]|2[0-4]\\d|1?\\d?\\d)', NAME = '("[^"#]+")( "[^"#]+")*';
const LINE = new RegExp('^\\t(' + [`(AreaLevel|ItemLevel|DropLevel|GemLevel|StackSize|Quality|Sockets|UnidentifiedItemTier|BaseArmour|BaseEvasion|BaseEnergyShield) ${NUM}`, 'Rarity( Normal| Magic| Rare| Unique)+', `Class == ${NAME}`, `BaseType (== )?${NAME}`,
  'SetFontSize ([1-9]|[1-3]\\d|4[0-5])', `Set(Text|Border|Background)Color ${C3} ${C3} ${C3} ${C3}`, 'PlayAlertSound ([1-9]|1[0-6]) ([12]?\\d?\\d|300)', `PlayEffect (${COL.join('|')})( Temp)?`, `MinimapIcon [0-2] (${COL.join('|')}) (Circle|Diamond|Hexagon|Square|Star|Triangle|Cross|Moon|Raindrop|Kite|Pentagon|UpsideDownHouse)`].join('|') + ')$');
function lint(text, K) {
  const bad = []; let open = false, n = 0;
  for (const l of text.split(/\r?\n/)) {
    if (!l.trim()) { if (open && !n) bad.push('bloc vide'); open = false; continue; } if (/^#/.test(l)) continue;
    if (/^(Show|Hide)( #[^"]*)?$/.test(l)) { if (open && !n) bad.push('bloc vide'); open = true; n = 0; continue; }
    if (!open || !LINE.test(l)) { bad.push(l); continue; } n++;
    const m = /^\t(Class|BaseType) (==)?/.exec(l); if (m && m[2]) for (const x of l.match(/"[^"]+"/g)) if (!(m[1] === 'Class' ? K.c : K.b).has(x.slice(1, -1))) bad.push('nom inconnu ' + x);
  }
  return bad;
}

// ---- lecteur de filtre : dit de quelle couleur sort un objet, pour la légende et les tests ----
function parse(t) { const B = []; let c = null; for (const l0 of t.split(/\r?\n/)) { const l = l0.replace(/#.*$/, '').trim(); if (!l) continue; if (/^(Show|Hide|Minimal)$/.test(l)) { B.push(c = { k: l, n: l0, c: [], a: [] }); continue; } if (c) (/^(Set|Play|Minimap|Custom|Continue|Disable|Enable)/.test(l) ? c.a : c.c).push(l); } return B; }
const DEF = { Rarity: 'Normal', AreaLevel: 80, ItemLevel: 80, Quality: 0, Sockets: 0, UnidentifiedItemTier: 1, DropLevel: 65, BaseArmour: 0, BaseEvasion: 0, BaseEnergyShield: 0, Identified: 'False', Corrupted: 'False', Mirrored: 'False', TwiceCorrupted: 'False', AnyEnchantment: 'False', HasVaalUniqueMod: 'False', IsVaalUnique: 'False', AlwaysShow: 'False', StackSize: 1, GemLevel: 0, WaystoneTier: 0, Width: 2, Height: 3, Class: '', BaseType: '' }, RAR = ['Normal', 'Magic', 'Rare', 'Unique'];
function match(c, o) {
  const m = /^(\w+)\s*(>=|<=|==|!=|!|>|<|=)?\s*(.*)$/.exec(c); if (!m) return false; const [, k, op, v] = m;
  if (k === 'Class' || k === 'BaseType') { const L = v.match(/"([^"]*)"/g) ? v.match(/"([^"]*)"/g).map(x => x.slice(1, -1)) : v.split(/\s+/), r = L.some(x => op === '==' ? o[k] === x : o[k].includes(x)); return /^!/.test(op || '') ? !r : r; }
  if (!(k in o)) return false; const num = k === 'Rarity' ? RAR.indexOf(o[k]) : +o[k], W = v.split(/\s+/);
  if (k === 'Rarity' && (!op || op === '==' || op === '=')) return W.includes(o[k]); if (/^(True|False)$/i.test(v)) return String(o[k]).toLowerCase() === v.toLowerCase();
  const w = k === 'Rarity' ? RAR.indexOf(v) : +v; return op === '>=' ? num >= w : op === '<=' ? num <= w : op === '>' ? num > w : op === '<' ? num < w : /^!/.test(op || '') ? num !== w : num === w;
}
function look(B, o) {
  o = { ...DEF, ...o }; const A = {};
  for (const b of B) { if (!b.c.every(x => match(x, o))) continue; for (const a of b.a) { const [k, ...v] = a.split(/\s+/); A[k] = v.join(' '); } if (!('Continue' in A)) return { hide: b.k === 'Hide', by: b.n, A }; delete A.Continue; }
  return { hide: false, by: '', A };
}
// ce que le filtre de base fait du reste : lu dans le fichier écrit, donc juste quel que soit le filtre de départ
const SAMPLES = [['Gold', 'Or', { Class: 'Gold', BaseType: 'Gold', StackSize: 300 }], ['Waystone (Tier 15)', 'Waystone haute', { Class: 'Waystones', BaseType: 'Waystone (Tier 15)', WaystoneTier: 15, Width: 1, Height: 1 }], ['Ruby', 'Joyau rare', { Class: 'Jewels', BaseType: 'Ruby', Rarity: 'Rare', Width: 1, Height: 1 }],
  ['Rare, bons mods', 'Pièce rare de haut palier (Tier 5), pas pour ton build', { Class: 'Wands', BaseType: 'Withered Wand', Rarity: 'Rare', UnidentifiedItemTier: 5, Width: 1, Height: 3 }], ['Rare ordinaire', 'Pièce rare ordinaire, pas pour ton build', { Class: 'Wands', BaseType: 'Withered Wand', Rarity: 'Rare', Width: 1, Height: 3 }], ['Blanc, 20 % de qualité', 'À recycler pour la qualité', { Class: 'Gloves', BaseType: 'Stocky Mitts', Quality: 20, Width: 2, Height: 2 }], ['Blanc ordinaire', 'Objet blanc sans intérêt', { Class: 'Gloves', BaseType: 'Stocky Mitts', Width: 2, Height: 2 }]];
const toHex = v => { const n = String(v || '').split(' ').map(Number); return n.length >= 3 && n.slice(0, 3).every(x => x >= 0 && x < 256) ? { c: '#' + n.slice(0, 3).map(x => x.toString(16).padStart(2, '0')).join(''), a: n.length > 3 ? n[3] / 255 : 1 } : null; };
const samples = text => { const B = parse(text); return SAMPLES.map(([n, t, o]) => { const r = look(B, o), A = r.A, f = toHex(A.SetBackgroundColor); return { n, t, hide: r.hide, t0: (toHex(A.SetTextColor) || { c: '#c8c8c8' }).c, b: (toHex(A.SetBorderColor) || { c: '' }).c, f: f ? f.c : '#000000', a: f ? f.a : 0.75, e: (A.PlayEffect || '').split(' ')[0].replace('None', ''), s: A.PlayAlertSound && !/^None/.test(A.PlayAlertSound) ? 1 : 0, sh: (A.MinimapIcon || '').split(' ')[2] || '', z: +A.SetFontSize || 32 }; }); };

// ---- état, réglages et prix gardés ----
const DEFO = { n: 1, cur: 'ex', low: 'small' };
class Filtre {
  // cfg() = config.json ; pz() = Poser ; file = prix gardés entre deux lancements ; out = envoi à l'écran ; cur() = build suivi
  constructor(o) { Object.assign(this, o); this.S = {}; try { this.S = JSON.parse(fs.readFileSync(this.file, 'utf8')) || {}; } catch (e) {} this.D = {}; this.memo = null; }
  opt() { const c = this.cfg().filtre || {}, n = +c.n; return { n: n > 0 && n <= 1e5 ? Math.max(0.01, Math.round(n * 100) / 100) : DEFO.n, cur: CUR[c.cur] ? c.cur : DEFO.cur, low: ['small', 'hide', 'base'].includes(c.low) ? c.low : DEFO.low, off: !!c.off }; }
  keep() { try { fs.writeFileSync(this.file + '.tmp', JSON.stringify(this.S)); fs.renameSync(this.file + '.tmp', this.file); } catch (e) { this.dbg('prix du filtre non gardés : ' + e.message); } }
  ok() { const S = this.S; return !!S.raw && S.league === this.league() && S.rates && S.rates.exalted > 0 && S.rates.chaos > 0; }
  // nouveaux prix ; un type que le site n'a pas donné garde ses anciens prix
  prices(raw, rates) {
    if (!Object.keys(raw).length || !(rates.exalted > 0 && rates.chaos > 0)) return; const same = this.S.league === this.league();
    this.S = { ...this.S, league: this.league(), at: Date.now(), rates, raw: { ...(same ? this.S.raw : {}), ...raw }, last: same ? this.S.last : {} }; this.memo = null; this.refresh('prix'); this.keep();
  }
  // ce que poser.js ajoute au filtre
  view(K, UB) {
    const O = this.opt(), st = style(this.cfg().filtStyle), L = {}; for (const k in st) L[k] = act(st[k]); const base = { L, map: {}, top: '', rest: '' }; if (O.off || !this.ok()) return base;
    const R = this.memo = classify(this.S.raw, this.S.rates, O, K, UB, this.S.last); this.S.last = R.keep; return { ...base, map: R.map, ...blocks(R, O, L) };
  }
  apply(D, base, why) {
    const P = this.pz(); this.D[D.id] = D; let r = false; try { r = P.apply(D, base, (K, UB) => this.view(K, UB)); } catch (e) { this.dbg('filtre : ' + e.message); return false; }
    const x = P.mem()[D.id], f = x && x.filt; if (r && f) { this.S.seen = this.S.seen || {}; const was = this.S.seen[D.id] || {}, now = P.lastMap || {}, ch = why === 'prix' ? Object.keys(now).filter(k => was[k] && was[k] !== now[k] && (was[k] === 'lo' || now[k] === 'lo' || was[k] === 'div' || now[k] === 'div')) : [];
      if (f.h !== f.lu) { if (why !== 'prix') f.why = why || 'build'; else if (ch.some(k => was[k] === 'div' || now[k] === 'div') || ch.length >= 5) { if (!f.why && Date.now() - (f.ask || 0) > 3 * 3600000) { f.why = 'prix'; f.ask = Date.now(); } if (f.why === 'prix') f.ch = ch.map(k => k.slice(1)).slice(0, 3); } } else f.why = '';
      if (f.lu === undefined && f.why !== 'prix') f.why = 'build'; this.keep(); }
    return r;
  }
  refresh(why) { const D = this.D[this.cur()]; if (D && this.apply(D, this.cfg().filtBase, why)) { this.save(); this.tell(); } else this.out && this.send(); }
  // le jeu relit le filtre au lancement, ou quand la personne clique sur la flèche ; il note alors le nom du filtre chargé dans ses réglages
  loaded() { const M = this.pz().mem(), D = M[this.cur()], f = D && D.filt; if (!f) return; f.lu = f.h; f.why = ''; f.ch = []; if (this.pz().lastMap) { this.S.seen = { ...(this.S.seen || {}), [this.cur()]: this.pz().lastMap }; this.keep(); } this.save(); this.send(); }
  ini() { try { const f = path.join(this.pz().dir, 'poe2_production_Config.ini'), t = fs.readFileSync(f), s = (t[0] === 0xff && t[1] === 0xfe ? t.toString('utf16le') : t.toString('utf8')), g = k => path.basename(((new RegExp('^' + k + '=(.*)$', 'm').exec(s) || [])[1] || '').trim()); return { at: fs.statSync(f).mtimeMs, sel: g('item_filter'), ok: g('item_filter_loaded_successfully') }; } catch (e) { return { at: 0, sel: '', ok: '' }; } }
  // appelé de temps en temps : le fichier de réglages du jeu a-t-il bougé depuis notre écriture ?
  // seul un changement de filtre prouve la lecture : pour la flèche, la personne clique sur « C'est fait »
  check() { const f = ((this.pz().mem()[this.cur()] || {}).filt), I = this.ini(), k = I.at + I.sel + I.ok; if (k === this.iniK) return; const first = this.iniK === undefined, was = this.iniF; this.iniK = k; this.iniF = I.sel === I.ok ? I.sel : ''; if (f && (f.lu === undefined || !first && was !== f.f) && I.sel === f.f && I.ok === f.f && f.lu !== f.h && I.at > (f.at || 0) + 2000) return this.loaded(); if (!first) this.send(); }
  state() {
    const M = this.pz().mem(), id = this.cur(), x = (M[id] || {}).filt, I = this.ini(), O = this.opt(), R = this.memo, cnt = {}; if (R) for (const r of R.rows) cnt[r.c] = (cnt[r.c] || 0) + 1;
    const st = !x ? 'none' : !fs.existsSync(path.join(this.pz().dir, x.f)) ? 'gone' : I.sel !== x.f ? 'pick' : I.ok && I.ok !== x.f ? 'bad' : x.lu !== x.h ? 'reload' : 'ok', by = c => R.rows.filter(r => r.c === c).sort((a, b) => b.p - a.p);
    let sm = []; if (x) try { const k = x.h; if (this.smK !== k) { this.sm = samples(fs.readFileSync(path.join(this.pz().dir, x.f), 'utf8')); this.smK = k; } sm = this.sm; } catch (e) {}
    return { id, f: x ? x.f : '', b: x ? x.b : '', st, why: x ? x.why || '' : '', ch: (x && x.ch) || [], err: (M[id] || {}).err || '', opt: O, std: !!(this.cfg().filtStd || {})[id], style: style(this.cfg().filtStyle), def: style(), prix: this.ok() ? this.S.at : 0, units: R ? R.U : [], cnt, unk: R ? R.unk.length : 0, sm,
      eg: R ? Object.fromEntries(['div', 'ch', 'ex', 'mn', 'un', 'uv', 'lo'].map(c => [c, by(c).slice(0, c === 'lo' ? 400 : 60).map(r => [r.n, r.p, r.k, r.b, r.pmin])])) : {} };
  }
  send() { try { this.out(this.state()); } catch (e) { this.dbg('état du filtre : ' + e.message); } }
  tell() { this.send(); }
  on(a, v) {
    const C = this.cfg();
    if (a === 'lu') return this.loaded();
    if (a === 'std') { C.filtStd = C.filtStd || {}; C.filtStd[String(v).slice(0, 80)] = 1; this.save(); return this.send(); }
    if (a === 'opt') C.filtre = { ...(C.filtre || {}), ...(v && typeof v === 'object' ? { n: v.n, cur: v.cur, low: v.low } : {}) };
    else if (a === 'style') { const s = C.filtStyle = C.filtStyle || {}; if (!v || !CAT[v.k]) return; s[v.k] = { ...(s[v.k] || {}) }; for (const p of ['t', 'b', 'f', 'e', 's']) if (p in v) s[v.k][p] = v[p]; const d = style()[v.k], n = style(s)[v.k]; if (['t', 'b', 'f', 'e', 's'].every(p => d[p] === n[p])) delete s[v.k]; }
    else if (a === 'reset') { if (v && CAT[v]) delete (C.filtStyle || {})[v]; else C.filtStyle = {}; }
    else return this.send();
    this.save(); this.refresh('reglage');
  }
}
module.exports = { Filtre, rawOf, style, act, classify, blocks, lint, parse, look, samples, CAT, COL, sha };
