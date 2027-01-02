// Overlay de campagne PoE 2 - Ice Shot Deadeye
const { app, BrowserWindow, globalShortcut, ipcMain, screen, clipboard, net, shell, dialog, session } = require('electron');
const fs = require('fs');
const path = require('path');
const BASE = global.OV_BASE || __dirname;
const { LogChars, taken, codeAt } = require(path.join(BASE, 'logchars.js'));
const PC = require(path.join(BASE, 'pobcode.js'));
const PB = require(path.join(BASE, 'pobbuild.js'));
const TC = require(path.join(BASE, 'tradecheck.js'));
const MR = require(path.join(BASE, 'marche.js'));
const BF = require(path.join(BASE, 'buildfile.js'));
const ECH = require(path.join(BASE, 'app', 'echange.js'));
const PL = require(path.join(BASE, 'bulle.js'));
const OV_ROOT = global.OV_ROOT || require('path').join(require('electron').app.getPath('documents'), 'Overlay Deadeye');
// ---- une seule instance : si un ancien overlay est figé, on le ferme ----
const PIDF = path.join(app.getPath('userData'), 'overlay.pid');
if (!app.requestSingleInstanceLock()) {
  let n = 0;
  const t = setInterval(() => {
    if (app.requestSingleInstanceLock()) { clearInterval(t); app.relaunch(); app.exit(0); return; }
    if (++n === 8) { try { const old = +fs.readFileSync(PIDF, 'utf8'); if (old && old !== process.pid) process.kill(old); } catch (e) {} }
    if (n > 30) { clearInterval(t); app.exit(0); }
  }, 500);
  return;
}
try { fs.writeFileSync(PIDF, String(process.pid)); } catch (e) {}

const CFG = path.join(app.getPath('userData'), 'config.json');
const DEFAULT_LOGS = [
  'C:\\Program Files (x86)\\Steam\\steamapps\\common\\Path of Exile 2\\logs\\Client.txt',
  'C:\\Program Files\\Steam\\steamapps\\common\\Path of Exile 2\\logs\\Client.txt',
  'C:\\Program Files (x86)\\Grinding Gear Games\\Path of Exile 2\\logs\\Client.txt',
  'D:\\SteamLibrary\\steamapps\\common\\Path of Exile 2\\logs\\Client.txt',
];
const TOUCHES = require(path.join(BASE, 'app', 'touches.js'));
let cfg = {
  logPath: '', step: 0, x: null, y: null, w: 340, h: 380, opacity: 0.92,
  keys: { ...TOUCHES.DEF }, items: {}, gems: {}, baseAttr: null, done: {},
};
// réglages abîmés (coupure de courant, disque plein) : on reprend la copie du dernier lancement réussi, au lieu de repartir de zéro et d'écraser le stuff
const CFGB = path.join(path.dirname(CFG), 'config.copie.json'); let cfgFrom = '';
for (const f of [CFG, CFGB]) try {
  const c = JSON.parse(fs.readFileSync(f, 'utf8')), obj = x => !!x && typeof x === 'object' && !Array.isArray(x); if (!obj(c)) throw 0;
  for (const k of ['keys', 'items', 'gems', 'done', 'setup', 'maps', 'chars', 'deaths', 'icons', 'hist', 'charBuild']) if (k in c && !obj(c[k])) delete c[k];
  cfg = { ...cfg, ...c, keys: TOUCHES.clean(c.keys) }; cfgFrom = f;
  if (f === CFG) try { fs.copyFileSync(CFG, CFGB); } catch (e) {} break;
} catch (e) { if (f === CFG && !cfgFrom && fs.existsSync(CFG)) try { fs.copyFileSync(CFG, path.join(path.dirname(CFG), 'config.abime.json')); } catch (err) {} }
let savedCfg = '';
function save() {
  try {
    const t = JSON.stringify(cfg, null, 2); if (t === savedCfg) return; fs.mkdirSync(path.dirname(CFG), { recursive: true });
    try { fs.writeFileSync(CFG + '.tmp', t); fs.renameSync(CFG + '.tmp', CFG); } catch (e) { fs.writeFileSync(CFG, t); }   // fichier tenu par l'antivirus : écriture directe
    savedCfg = t;
  } catch (e) {}
}
// journal du jeu : bibliothèques Steam déclarées, puis dossiers habituels de chaque disque ; le plus récent gagne
function findLog() {
  const TAIL = ['logs', 'Client.txt'], G = 'Path of Exile 2', roots = new Set(DEFAULT_LOGS.map(p => p.replace(/\\logs\\Client\.txt$/, '')));
  if (process.platform === 'win32') {
    const steam = ['C:\\Program Files (x86)\\Steam'];
    try { const o = require('child_process').execFileSync('reg', ['query', 'HKCU\\Software\\Valve\\Steam', '/v', 'SteamPath'], { windowsHide: true, timeout: 3000 }).toString(); const m = /REG_SZ\s+(.+)/.exec(o); if (m) steam.unshift(path.normalize(m[1].trim())); } catch (e) {}
    for (const s of steam) for (const l of steamLibs(s)) roots.add(path.join(l, 'steamapps', 'common', G));
    for (const d of 'CDEFGHIJKLMNOPQRSTUVWXYZ') { const r = d + ':\\'; try { if (!fs.existsSync(r)) continue; } catch (e) { continue; }
      for (const b of ['', 'Games', 'Jeux', 'Program Files', 'Program Files (x86)']) for (const s of ['SteamLibrary\\steamapps\\common', 'Steam\\steamapps\\common', 'Grinding Gear Games', 'Epic Games', '']) roots.add(path.join(r, b, s, G));
    }
  }
  let best = '', at = 0;
  for (const r of roots) { const f = path.join(r, ...TAIL); try { const t = fs.statSync(f).mtimeMs; if (t > at) { at = t; best = f; } } catch (e) {} }
  return best;
}
function steamLibs(dir) { try { const t = fs.readFileSync(path.join(dir, 'steamapps', 'libraryfolders.vdf'), 'utf8'); return [dir, ...[...t.matchAll(/"path"\s+"([^"]+)"/g)].map(m => m[1].replace(/\\\\/g, '\\'))]; } catch (e) { return [dir]; } }
if (!cfg.logPath || !fs.existsSync(cfg.logPath)) cfg.logPath = findLog() || cfg.logPath || DEFAULT_LOGS[0];

let wide = false, normalB = null, appMode = false, appPrevB = null;
let gameWin = null, appWin = null;   // win = la fenêtre du mode en cours (jeu ou appli)
let win, moveMode = false, state = { zone: null, areaLevel: null, charLevel: null, logOk: false, alloc: 0, speakers: {} };

let lastItem = null, lastClip = '';
// ---- Prix poe.ninja (API publique d'économie, rafraîchie toutes les 30 min) ----
const LEAGUE = () => cfg.league || 'Conquerors of Wraeclast';
let prices = { byName: {}, chaos: 0, exalted: 0, at: 0, ok: false };
// avant une recherche avec un budget : il faut les taux pour convertir
async function needRates() { if (prices.ok) return; refreshPrices(); for (let i = 0; i < 40 && !prices.ok && priceBusy; i++) await new Promise(r => setTimeout(r, 500)); }
const PGAP = 5 * 60000; let priceBusy = false, priceTry = 0, priceErr = false;   // 5 min au moins entre deux demandes
const priceInfo = () => ({ at: prices.at, busy: priceBusy, err: priceErr, next: priceTry + PGAP });
async function refreshPrices() {
  if (priceBusy || Date.now() < priceTry + PGAP) return;
  priceBusy = true; priceTry = Date.now(); send(); const was = prices.at;
  try { await loadPrices(); } catch (e) {}
  priceBusy = false; priceErr = prices.at === was; dbg('prix poe.ninja ' + (priceErr ? 'injoignables' : 'à jour')); send();
}
ipcMain.on('refresh-prices', () => refreshPrices());
async function loadPrices() {
  const L = encodeURIComponent(LEAGUE()).replace(/%20/g, '+');
  const H = { 'User-Agent': 'OverlayDeadeye/1.0 (overlay perso)' };
  const ex = ['Currency', 'Fragments', 'Runes', 'Essences', 'SoulCores', 'Expedition', 'UncutGems', 'Idols', 'LineageSupportGems', 'Verisium', 'Ritual', 'Delirium', 'Breach', 'Abyss'];
  const st = ['UniqueWeapons', 'UniqueArmours', 'UniqueAccessories', 'UniqueFlasks', 'UniqueCharms', 'UniqueJewels', 'UniqueTablets', 'PrecursorTablets'];
  const byName = {}, raw = {}, exch = {}; /* exch : vendus au Currency Exchange */ let chaos = 0, exalted = 0, n = 0;
  for (const t of ex) {
    try {
      const j = await (await fetch(`https://poe.ninja/poe2/api/economy/exchange/current/overview?league=${L}&type=${t}`, { headers: H, signal: AbortSignal.timeout(NETMAX) })).json();
      if (j.core?.rates) { chaos = j.core.rates.chaos || chaos; exalted = j.core.rates.exalted || exalted; }
      const names = {}; (j.items || []).forEach(i => names[i.id] = i.name);
      (j.lines || []).forEach(l => { if (names[l.id]) { const k = names[l.id].toLowerCase(); byName[k] = l.primaryValue; exch[k] = 1; n++; } }); const q = FI.rawOf(t, j); if (q.length) raw[t] = q;
    } catch (e) {}
  }
  for (const t of st) {
    try {
      const j = await (await fetch(`https://poe.ninja/poe2/api/economy/stash/current/item/overview?league=${L}&type=${t}`, { headers: H, signal: AbortSignal.timeout(NETMAX) })).json();
      (j.lines || []).forEach(l => { const k = (l.name || '').toLowerCase(); if (!byName[k] || l.listingCount > 3) byName[k] = l.primaryValue; n++; }); const q = FI.rawOf(t, j); if (q.length) raw[t] = q;
    } catch (e) {}
  }
  if (n) { prices = { byName, exch, chaos, exalted, at: Date.now(), ok: true }; try { FL().prices(raw, { chaos, exalted }); } catch (e) { dbg('prix du filtre : ' + e.message); } }
}
// ---- Prix des objets rares : recherche d'objets semblables sur le trade officiel (trade2) ----
const TRADE = 'https://www.pathofexile.com/api/trade2';
const TH = { 'User-Agent': 'OverlayDeadeye/1.0 (overlay perso, usage manuel)', 'Content-Type': 'application/json', 'Accept': 'application/json' };
let tradeStats = null, tradeBusyUntil = 0;
const RE = require(path.join(BASE, 'recherche.js'));   // conversions, élargissement, Currency Exchange
const NETMAX = 20000, late = e => /abort|timeout/i.test(e && (e.name + ' ' + e.message)) ? new Error('le site ne répond pas, réessaie') : e;
// limites du site : lues à chaque réponse, respectées pour toutes les recherches (limite.js)
const tradeStop = require(path.join(BASE, 'limite.js'))(path.join(OV_ROOT, 'trade-limite.json'));
async function tfetch(url, opt) { await tradeStop.before(url); const f = net && net.fetch ? net.fetch : fetch; try { const r = await f(url, { ...opt, signal: AbortSignal.timeout(NETMAX), headers: { ...TH, ...((opt || {}).headers || {}) } }); let b = ''; if (!r.ok) try { b = (await r.text()).slice(0, 200); } catch (e) {} tradeStop.after(url, r.status, r.headers, b); if (!r.ok) { throw new Error('trade ' + r.status + ' ' + b); } return await r.json(); } catch (e) { throw late(e); } }
async function loadTradeStats() {
  if (tradeStats) return tradeStats;
  const f = path.join(app.getPath('userData'), 'trade-stats-2.json');
  try { const c = JSON.parse(fs.readFileSync(f, 'utf8')); if (Date.now() - c.at < 7 * 86400000) return (tradeStats = c.map); } catch (e) {}
  const j = await tfetch(TRADE + '/data/stats');
  const map = {};
  for (const g of j.result || []) for (const e of g.entries || []) { if (!/^(explicit|implicit|rune|desecrated|fractured|pseudo|sanctum|enchant)\./.test(e.id)) continue; const k = g.id + '|' + e.text.toLowerCase().replace(/\+#/g, '#'); if (!map[k]) map[k] = e.id; }
  try { fs.writeFileSync(f, JSON.stringify({ at: Date.now(), map })); } catch (e) {}
  return (tradeStats = map);
}
const tradeCats = () => { try { const g = (tradeMeta.filters || []).flatMap(x => x.filters || []).find(f => f.id === 'category'); return g.option.options.map(o => o.id).filter(Boolean); } catch (e) { return null; } };
// recherche pour n'importe quel objet : armes, armures, bijoux, gemmes et uniques d'un côté, tout le reste de l'autre
async function planFor(text) {
  const map = await loadTradeStats(); if (TC.known(text)) return TC.build(text, map, tradeCats());
  await loadMeta(); return MR.build(text, map, tradeMeta.items.filter(x => !x.n).map(x => x.t));
}
// prix réel : annonces du site trade qui ressemblent à l'objet (une recherche par appui, jamais au survol)
async function priceRare(it) {
  if (Date.now() < tradeBusyUntil) return { kind: 'busy' };
  tradeBusyUntil = Date.now() + 6000;
  const xn = exchOf(it.text); if (xn) { const t = await priceExch(xn); if (t) return t; }
  const B = await planFor(it.text);
  if (B.err) return { kind: B.err, miss: B.miss };
  const ask = q => tfetch(TRADE + '/search/poe2/' + encodeURIComponent(LEAGUE()), { method: 'POST', body: JSON.stringify(q) });
  let q = B.q, loose = false, s = await ask(q);
  let steps = 0;
  // autres objets : on élargit seulement s'il n'y a aucune annonce, et on dit ce qui a été comparé
  let ai = 0; while (B.alts && !(s.result || []).length && ai < B.alts.length - 1) { await new Promise(r => setTimeout(r, 1500)); q = B.alts[++ai]; s = await ask(q); }
  while (!B.alts && (s.result || []).length < 3 && steps < 3) { const l = TC.loosen(q, B.fr, !(s.result || []).length); if (!l) break; steps++; await new Promise(r => setTimeout(r, 1300)); const n = await ask(l); if (!(n.result || []).length) { q = l; continue; } s = n; q = l; loose = true; }
  const forge = B.forge && (q.query.stats.find(x => x.type === 'and') || { filters: [] }).filters.some(f => !f.disabled && B.fr[f.id] != null);
  const url = TC.url(LEAGUE(), q, B.off), all = s.result || [], ids = all.slice(0, 10);
  const ex = { forge, hadForge: B.forge, rune: B.rune, note: B.notes ? B.notes[ai] : B.main && B.main.length ? 'avec obligatoirement : ' + B.main.join(', ') : undefined, miss: B.miss && B.miss.length ? B.miss : undefined };
  if (!ids.length) return { kind: 'trade', n: 0, total: s.total || 0, used: B.used, url, ...ex };
  const f = await tfetch(TRADE + '/fetch/' + ids.join(',') + '?query=' + s.id), chk = TC.need(q), ok = x => (x.result || []).filter(r => r && r.item && (!chk || TC.fits(tradeJsonToText(r.item), chk)));
  let got = ok(f), read = ids.length; if (!got.length && all.length > 10) { await new Promise(r => setTimeout(r, 1200)); got = ok(await tfetch(TRADE + '/fetch/' + all.slice(10, 20).join(',') + '?query=' + s.id)); read = Math.min(20, all.length); }
  if (!got.length && chk && read) return { kind: 'trade', n: 0, total: s.total || 0, rawNo: read, used: B.used, url, ...ex };
  const L = got.map(r => r && r.listing && r.listing.price).filter(Boolean).map(p => { return { p, ex: RE.enEx(p, prices) }; }), vals = L.map(x => x.ex).filter(v => v != null).sort((a, b) => a - b);
  const med = vals.length ? vals[Math.floor((vals.length - 1) / 2)] : null;
  // prix du marché = la première annonce du site, dans sa propre monnaie ; une annonce isolée est signalée, pas corrigée
  const n2 = v => String(v >= 100 ? Math.round(v) : +v.toFixed(v >= 1 ? 1 : 2)).replace('.', ','), SH = { exalted: 'ex', divine: 'div', chaos: 'chaos' };
  const lab = x => `${n2(x.p.amount)} ${SH[x.p.currency] || RE.nom(x.p.currency)}`, one = L[0], two = L[1];
  const mk = one ? { lbl: lab(one), v: one.ex, ex: one.p.currency !== 'exalted' && one.ex != null ? n2(one.ex) + ' ex' : '', next: L.length > 2 && one.ex && two.ex >= one.ex * 2 ? lab(two) : '' } : null;
  return { kind: 'trade', n: L.length, at: Date.now(), mk, total: s.total || 0, min: vals[0], med, used: B.used, loose, url, ...ex };
}
// objet vendu au Currency Exchange : son nom, sinon ''
const exchOf = text => { if (!prices.ok || /^Rarity: (Rare|Magic|Normal|Unique)/m.test(text)) return ''; const n = (text.split(/\r?\n/).map(l => l.trim()).filter(l => l && !/^(Item Class|Rarity):/.test(l))[0] || '').toLowerCase(); return (prices.exch || {})[n] ? n : ''; };
// Currency Exchange (poe.ninja) face aux piles vendues par les joueurs ; null : le site ne connaît pas cet objet, recherche normale
// (la page d'échange du site, elle, demande un compte connecté : l'overlay ne s'en sert pas)
async function priceExch(name) {
  const ce = prices.byName[name] * prices.exalted; await loadMeta(); const t = tradeMeta.items.find(x => !x.n && x.t.toLowerCase() === name); if (!t) return null;
  const s = await tfetch(TRADE + '/search/poe2/' + encodeURIComponent(LEAGUE()), { method: 'POST', body: JSON.stringify({ query: { status: { option: 'online' }, type: t.t, stats: [{ type: 'and', filters: [] }], filters: { trade_filters: { filters: { price: { min: RE.r2(ce * RE.LEURRE) } } } } }, sort: { price: 'asc' } }) });
  const L = (s.result || []).slice(0, 10); let T = null; if (L.length) { await new Promise(r => setTimeout(r, 1200)); const f = await tfetch(TRADE + '/fetch/' + L.join(',') + '?query=' + s.id); T = RE.piles(f.result, prices, ce);  }
  dbg('Currency Exchange ' + name + ' : ' + ce + ' ex, entre joueurs ' + JSON.stringify(T));
  return { kind: 'exch', ce, ceAt: prices.at, at: Date.now(), total: s.total || L.length, tr: T, v: T && RE.verdict(ce, T.ex) };
}
// lance la recherche pour l'objet affiché, et garde le résultat même si l'objet a été recalculé entre-temps
function tradeFor(it) {
  const put = r => { if (lastItem && lastItem.at === it.at) { lastItem = { ...lastItem, trade: r }; send(); } };
  put({ kind: 'wait' });
  return priceRare(it).then(r => { dbg('trade ' + JSON.stringify({ ...r, url: undefined })); put(r); }).catch(e => { dbg('trade erreur ' + e.message); put({ kind: 'err', err: e.message, at: Date.now() }); });
}
// ouvre le marché dans le navigateur, filtres déjà remplis ; la personne garde la main sur le site
let openOnUp = false;
async function openMarket(it) {
  try { const B = await planFor(it.text); if (B.err && !B.q) { lastItem = { ...lastItem, trade: { kind: B.err } }; return send(); }
    const u = (it.trade && it.trade.url) || TC.url(LEAGUE(), B.q, B.off); dbg('marché ouvert (' + u.length + ' car.)'); shell.openExternal(u); }
  catch (e) { dbg('marché erreur ' + e.message); lastItem = { ...lastItem, trade: { kind: 'err', err: e.message, at: Date.now() } }; send(); }
}
// Équipement > À améliorer : ouvre le marché avec une recherche portable au niveau du perso et au-dessus de sa pièce.
// Une recherche anonyme vérifie d'abord qu'il y a des annonces, et élargit un peu sinon.
// profil du build envoyé par l'appli (type d'arme, main secondaire, attaque / sort / sbires)
let lastProf = null; const profOf = p => { if (p && typeof p === 'object') lastProf = { arme: p.arme || null, off: p.off || null, kind: p.kind || '', el: String(p.el || ''), proj: !!p.proj, melee: !!p.melee }; return { ...(lastProf || {}), N: treeN() }; };
const treeN = () => ((state.pob || {}).base || {}).N || null;   // ce que l'arbre rend inutile (noeuds.js)
// attributs du perso sans ceux de la pièce qu'on remplace
function attrFor(slot) {
  const b = state.pob && state.pob.base; if (!b || b.Dex == null) return null; const t = MN.hand(slot) && MN.setOf(slot) !== (b.WS || 1) ? '' : (cfg.items || {})[slot] || '', o = {};
  for (const [k, p, n] of [['S', 'Str', 'Strength'], ['D', 'Dex', 'Dexterity'], ['I', 'Int', 'Intelligence']]) { let v = b[p] || 0; for (const m of t.matchAll(/^\+(\d+)(?:\([^)]*\))? to (.+?)(?: \((?:implicit|rune|crafted|desecrated|fractured)\))?\s*$/gm)) if (m[2].split(' and ').includes(n) || m[2] === 'all Attributes') v -= +m[1]; o[k] = Math.max(0, v); }
  return o;
}
// le perso après l'échange : totaux du moteur moins ce que donne la pièce portée
const echFor = slot => ECH.plan(slot, { ...(cfg.items || {}), ...((cfg.items || {})[slot] ? { [slot]: BRUT.raw(cfg.items[slot]) } : {}) }, state.pob && state.pob.ok !== false && state.pob.base);
// Squire : emplacements « sq_arme », « sq_casque »… ; pour lui on calcule ses dégâts, pas les résistances du perso
const isSq = sl => /^sq_/.test(sl || ''), sqOf = sl => String(sl || '').replace(/^sq_/, ''), SQSL = ['arme', 'carquois', 'casque', 'torse', 'gants', 'bottes'];
const BRUT = require(path.join(BASE, 'app', 'brut.js')), ND = require(path.join(BASE, 'app', 'noeuds.js')), MN = require(path.join(BASE, 'app', 'mains.js')), PF = require(path.join(BASE, 'app', 'profil.js'));
const wornOf = sl => isSq(sl) ? (((cfg.squire || {}).items || {})[sqOf(sl)] || '') : (cfg.items || {})[sl] || '';
// un essai dans le moteur, toujours sur les stats brutes : qualité et sockets retirées de la pièce portée ET de l'autre
function cmpPob(slot, text, cb, all) {
  const w = wornOf(slot), wr = BRUT.raw(w), real = (state.pob || {}).base || {};
  pobCall({ cmd: 'compare', ally: isSq(slot) ? 1 : undefined, slot: TPOB[sqOf(slot)], text: BRUT.raw(text), ref: wr !== w ? wr : undefined, all: all === undefined ? pobAll : all }, r => {
    // les totaux affichés restent ceux du perso (runes et qualité comprises) : on y ajoute seulement la différence
    if (r.ok && wr !== w) for (const k in r.new) if (typeof real[k] === 'number' && !/DPS|^Req|EHP/.test(k) && (r.set || real.WS || 1) === (real.WS || 1)) { r.new[k] = real[k] + r.new[k] - r.base[k]; r.base[k] = real[k]; }
    if (r.ok && !isSq(slot) && real.N) { r.base.N = real.N; r.new.N = real.N; }
    cb(r); });
}
const sqWeap = () => ((/^Item Class: (.+)$/m.exec(wornOf('sq_arme')) || [])[1] || '').trim();
const SQCLS = /^(Quarterstaves|Spears|Flails|Daggers|Claws|(One|Two) Hand (Maces|Swords|Axes)|Shields|Bucklers|Helmets|Body Armours|Gloves|Boots)$/;
const sqProf = P => { const a = sqWeap() || (P && P.sqArme) || ''; return { arme: a || null, off: /^(Two Hand|Quarterstaves)/.test(a) ? 'none' : ((/^Item Class: (.+)$/m.exec(wornOf('sq_carquois')) || [])[1] || 'Shields').trim(), kind: 'a', el: 'p', melee: true, proj: false, ally: 1, sq: 1 }; };
// ce que le Squire garde d'attributs sans la pièce qu'on change (ses gemmes, sa qualité, ta Force si Sturdy Ally)
const sqEch = sl => { const A = ((state.pob || {}).squire || {}).attr; if (!A) return null; const G = ECH.gives(wornOf(sl)); return { after: { S: A.Str - (G.S || 0), D: A.Dex - (G.D || 0), I: A.Int - (G.I || 0) }, keep: [] }; };
const TWOH = /^(Two Hand|Quarterstaves|Staves|Bows|Crossbows)/;   // prend les deux mains
ipcMain.on('squire', (e, a, v) => {
  const Q = cfg.squire = cfg.squire || {}; Q.items = Q.items || {}; Q.sk = Q.sk || {};
  // « wear » = la main où la comparaison annonce le gain ; « wear1 » et « wear2 » = main choisie sur la page Squire
  if (a === 'wear') { const g = x => x.base.CombinedDPS ? x.new.CombinedDPS / x.base.CombinedDPS : 1, B = ((lastItem && lastItem.pob) || []).filter(x => /^SQ /.test(x.slot)).sort((x, y) => g(y) - g(x))[0]; a = B && B.slot === 'SQ Weapon 2' ? 'wear2' : 'wear1'; }
  if (a === 'wear1' || a === 'wear2') { const t = lastItem && lastItem.text, c = ((t && t.match(/^Item Class: (.+)$/m) || [])[1] || '').trim(); if (!c || !SQCLS.test(c)) return; const two = a === 'wear2' && SLOT[c] === 'arme' && !/^(Two Hand|Quarterstaves)/.test(c), sl = two ? 'carquois' : SLOT[c]; Q.items[sl] = t; if (sl === 'arme' && TWOH.test(c)) delete Q.items.carquois; if (sl === 'carquois' && TWOH.test(((/^Item Class: (.+)$/m.exec(Q.items.arme || '') || [])[1] || '').trim())) delete Q.items.arme; lastItem = { ...lastItem, pinned: true, slot: 'sq_' + sl }; }
  else if (a === 'drop' && SQSL.includes(sqOf(v))) delete Q.items[sqOf(v)];
  else if (a === 'sk') { const n = String(v || '').slice(0, 60); if (Q.sk[n]) delete Q.sk[n]; else Q.sk[n] = 1; }
  else if (a === 'mode') Q.mode = ['perso', 'squire'].includes(v) ? v : '';
  else return;
  state.diag = null; state.mk = null; save(); send();
});
let testAttr = null;   // essais seulement : attributs d'un autre perso
async function upgradeFor(slot, slim, prof, txt) {
  prof = PF.forSlot(slot, prof, cfg.items); const h0 = MN.b0(slot);
  const t = BRUT.raw(txt != null ? txt : (cfg.items || {})[slot] || ''), a = BRUT.raw((cfg.items || {})[MN.inSet('arme', MN.setOf(slot))] || ''), W = TC.weaponDps(a), aps = +((/^Attacks per Second: ([\d.]+)/m.exec(a) || [])[1] || 0), cls = h0 === 'arme' ? prof.arme : prof.off;
  return TC.upgrade(slot, t, { slim, lv: state.charLevel || 1, attr: testAttr || (txt == null && (E => E && { S: E.after.S, D: E.after.D, I: E.after.I })(echFor(slot))) || attrFor(slot), ref: MN.hand(slot) && cls ? weaponRef(cls) : 0, ech: txt == null ? echFor(slot) : null, prof, hit: W && aps ? W.all / aps : 0 }, await loadTradeStats(), tradeCats());
}
// budget { n, c } → exalts ; sans prix connu pour cette currency, on filtre sur elle seule
const BUD = require(path.join(BASE, 'app', 'budget.js')), MX = require(path.join(BASE, 'meilleur.js'));
const budOf = b => b && b.n > 0 && BUD.SITE[b.c] ? { n: +b.n, c: b.c } : null;
// wide : un peu plus large que le budget, car le site a ses propres taux ; les annonces lues sont ensuite triées avec budLim
function budFilter(b, wide) { if (!(b = budOf(b))) return null; const ex = BUD.toEx(b, getCraftCur()); return ex ? { max: Math.round(ex * (wide && !RE.sansTaux(prices) ? RE.MARGE : 1) * 100) / 100 } : { max: b.n, option: BUD.SITE[b.c] }; }
const budLim = b => { const ex = budOf(b) && BUD.toEx(budOf(b), getCraftCur()); return ex ? { max: ex } : null; }, noRate = b => !budOf(b) ? undefined : !budLim(b) ? budOf(b).c : RE.sansTaux(prices) ? '*' : undefined;
const withBud = (q, b, wide) => { const f = budFilter(b, wide); if (f) { const F = q.query.filters = q.query.filters || {}; F.trade_filters = F.trade_filters || { filters: {} }; F.trade_filters.filters.price = f; } return q; };
const tradeErr = e => /complex/i.test(e.message) ? 'trop de filtres pour le site' : /429/.test(e.message) ? 'limite du site atteinte, reprise à ' + new Date(Math.max(tradeStop.stop, Date.now() + 1000 * (+(/wait (\d+) second/i.exec(e.message) || [])[1] || 60))).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : /^trade|réponds? pas|fetch|net::/.test(e.message) ? 'marché injoignable, réessaie' : e.message;
// ce que chaque ligne possible rapporte à CE perso, mesuré par le moteur (gardé tant que le perso ne change pas)
const gainMem = {}, askPob = (slot, text) => new Promise(res => { const to = setTimeout(() => res(null), 30000); cmpPob(slot, text, r => { clearTimeout(to); res(r.ok ? MX.effet(r, (state.pob || {}).main, (state.pob || {}).boss) : null); }); });
async function gainsOf(slot, prof) {
  prof = isSq(slot) ? sqProf(prof) : PF.forSlot(slot, prof, cfg.items); const k = [slot, state.charLevel, pobLastBuild, JSON.stringify(prof)].join('|'); if (gainMem[slot] && gainMem[slot].k === k) return gainMem[slot].W;
  const map = await loadTradeStats(), F = MX.lignes(MN.b0(sqOf(slot)), prof, (state.charLevel || 1) - (isSq(slot) ? 1 : 0), loadCraftDB(), map); if (!F || !F.L.length) return null;
  const t0 = Date.now(), Z = await askPob(slot, F.text('')); if (!Z) return null;
  const R = await Promise.all(F.L.map(x => askPob(slot, F.text(x.line)))), W = MX.classe(F, R, Z, MN.b0(sqOf(slot)), map);
  dbg('gains ' + slot + ' en ' + (Date.now() - t0) + ' ms (' + R.filter(Boolean).length + '/' + F.L.length + ') : ' + W.slice(0, 8).map(w => w.name + ' ' + (w.line ? w.line + ' ' : '') + '= ' + w.dps.toFixed(1) + ' % dégâts, ' + w.ehp.toFixed(1) + ' % survie').join(' | '));
  if (R.every(Boolean)) gainMem[slot] = { k, W }; return W;
}
const mkQ = {};   // dernière recherche par emplacement, pour ouvrir la bonne annonce
// cherche des annonces, les fait passer dans le moteur, ne garde que celles qui améliorent le perso
// null = pas calculable (sbires, pas de sort lu, moteur pas prêt) : l'appelant fait la recherche simple
async function bestFor(slot, prof, b0) {
  await needRates(); const P = state.pob || {}, sq = isSq(slot), in0 = MN.b0(sqOf(slot)); prof = sq ? sqProf(prof) : PF.forSlot(slot, prof, cfg.items);
  const cat = TC.catOf(in0, prof), b = budOf(b0), text = BRUT.raw(wornOf(slot)), lv = Math.max(1, (state.charLevel || 1) - (sq ? 1 : 0)), ech = () => sq ? sqEch(slot) : echFor(slot);
  if (sq && !(P.squire && (P.squire.skills || []).some(x => x.dps > 0))) throw new Error('donne d\'abord au Squire son arme et une compétence d\'attaque');
  if (!cat) throw new Error((prof || {})[in0 === 'arme' ? 'arme' : 'off'] === 'none' ? 'ton arme prend les deux mains' : 'choisis d\'abord le type d\'arme, en haut de la page');
  if (!sq && (!pobBuilt || !P.ok || !P.base) || !sq && !(P.base.CombinedDPS > 0)) return null;
  if (!sq && prof && (prof.sq || prof.kind === 'm') && !(P.ally > 0)) return null;   // allié que le moteur ne sait pas calculer : recherche simple, pas les dégâts d'un autre sort
  if (sq && !pobBuilt) throw new Error('le calcul n\'est pas prêt, réessaie dans quelques secondes');
  const map = await loadTradeStats(), W = MX.martial(in0, prof) ? [] : await gainsOf(slot, prof), lim = budLim(b), fam = 'm|' + TC.famOf(in0, prof) + '|' + ((ech() || {}).keep || []).some(x => ECH.isAttr(x.k) || x.k === 'spirit') + !!b;
  const C = { slot: in0, P: prof, lv, text, ech: ech(), W, map, slim: upSlim[fam] || 0 };
  let U = MX.requete(C), s = null; if (!U) { if (sq) throw new Error('aucune ligne de cette pièce n\'augmente ses dégâts, et sa vie n\'est pas calculée'); return null; }
  for (let n = 0; n < 5; n++) {
    if (n) await new Promise(r => setTimeout(r, 1300));
    try { s = await tfetch(TRADE + '/search/poe2/' + encodeURIComponent(LEAGUE()), { method: 'POST', body: JSON.stringify(withBud(U.q, b, 1)) }); }
    catch (e) { if (/too complex/i.test(e.message) && C.slim < 3) { upSlim[fam] = ++C.slim; U = MX.requete(C); continue; } if (/^trade 400/.test(e.message) && U.mode === 'min' && !C.plain) { dbg('tri refusé : ' + e.message); C.plain = true; U = MX.requete(C); continue; } throw e; }
    if ((s.result || []).length || U.mode !== 'min' || U.used.length < 2) break; C.W = W.slice(0, 1).concat([]); U = MX.requete(C);   // rien : on n'exige plus la deuxième stat
  }
  if (!s) throw new Error('trop de filtres pour le site');
  withBud(U.q, b); mkQ[slot] = U.q; const list = [], seen = [], lus = new Set(); let plus = '', total = s.total || (s.result || []).length;
  const lire = async (s, max) => { const all = (s.result || []).filter(x => !lus.has(x)); for (let off = 0; off < max && off < all.length && list.length < 3; off += 10) {
    await new Promise(r => setTimeout(r, 1200)); const ids = all.slice(off, off + 10), f = await tfetch(TRADE + '/fetch/' + ids.join(',') + '?query=' + s.id); ids.forEach(x => lus.add(x));
    const C2 = (await evalCands(f.result, slot)).filter(c => RE.dans(c.ex, lim, prices)); seen.push(...C2); list.push(...C2.filter(c => MX.mieux(c, in0, text)));
  } };
  await lire(s, 20);
  // peu de résultats : une deuxième recherche, sous un autre angle (meilleure défense, ou minimums plus bas)
  const V = list.length < 3 && MX.autre(C, U, s.total || 0);
  if (V) try { await new Promise(r => setTimeout(r, 1300)); const s2 = await tfetch(TRADE + '/search/poe2/' + encodeURIComponent(LEAGUE()), { method: 'POST', body: JSON.stringify(withBud(V.q, b, 1)) }), had = list.length; await lire(s2, 10); list.slice(had).forEach(c => { c.wide = 1; }); plus = V.txt; total += s2.total || 0; } catch (e) { dbg('recherche élargie : ' + e.message); }
  saveIcons(); list.sort((a, c) => MX.note(c) - MX.note(a) || (a.ex || 0) - (c.ex || 0));
  for (let i = list.length - 1; i > 0; i--) if (list.findIndex(c => c.text === list[i].text) < i) list.splice(i, 1);   // même objet affiché plusieurs fois : la moins chère
  const top = seen.filter(c => c.dps != null).sort((a, c) => MX.note(c) - MX.note(a))[0];
  return { slot, lv, list: list.slice(0, 5), seen: seen.length, calc: seen.filter(c => c.dps != null).length, total, plus, noRate: noRate(b), mode: U.mode, have: U.have, used: U.used.map(w => ({ name: w.name, dps: w.dps, ehp: w.ehp })), keep: U.keep, b, top: top && !list.length ? { dps: top.dps, ehp: top.ehp, ech: (top.ech || []).filter(x => x.bad) } : null, url: TC.url(LEAGUE(), U.q, []) };
}
const upSlim = {};   // taille de recherche acceptée par le site, par famille de pièces
async function upgradeSearch(slot, prof, txt, bud) {
  const fam = TC.famOf(MN.b0(slot), PF.forSlot(slot, prof, cfg.items)) + (txt == null && ((echFor(slot) || {}).keep || []).length ? '+' : '');
  let U = await upgradeFor(slot, upSlim[fam] || 0, prof, txt); if (U.err) return { kind: 'err', slot, err: { choix: 'choisis d\'abord le type d\'arme, en haut de la page', rien: 'ton arme prend les deux mains' }[U.err] || 'stats non reconnues' };
  let r = null;
  if (Date.now() >= tradeBusyUntil) {
    tradeBusyUntil = Date.now() + 6000;
    try {
      for (let i = 0, tries = 0; i < U.qs.length && tries < 7; tries++) {
        if (tries) await new Promise(k => setTimeout(k, 1500));
        const x = U.qs[i]; let s;
        try { s = await tfetch(TRADE + '/search/poe2/' + encodeURIComponent(LEAGUE()), { method: 'POST', body: JSON.stringify(withBud(x.q, bud)) }); }
        catch (e) { if (!/too complex/i.test(e.message) || (upSlim[fam] || 0) >= 2) throw e; upSlim[fam] = (upSlim[fam] || 0) + 1; U = await upgradeFor(slot, upSlim[fam], prof, txt); continue; }
        r = { x, n: s.total || (s.result || []).length || 0 }; if (r.n >= 3) break; i++;
      }
    }
    catch (e) { dbg('amélioration : recherche non vérifiée, ' + e.message); r = null; }
  }
  const x = r ? r.x : U.qs[0]; withBud(x.q, bud);
  return { b: budOf(bud), kind: r && !r.n ? 'none' : 'ok', slot, slim: upSlim[fam] || 0, lv: U.lv, keep: U.keep || [], drop: U.drop || [], n: r ? r.n : null, txt: x.txt, url: TC.url(LEAGUE(), x.q, []) };
}
// choix d'arme fait à la main : gardé par perso ET par build ; un autre build repart sur « Auto »
const weapKey = n => n + '|' + ((cfg.charBuild || {})[n] || 'none'), weapOf = n => (cfg.weap || {})[weapKey(n)] || {};
let buildGen = 0;   // change avec le build ou le perso : une recherche partie avant ne s'affiche plus et n'ouvre plus rien
function buildReset() { buildGen++; state.mk = null; state.diag = null; state.trade = null; state.pobSup = null; lastProf = null; }
ipcMain.on('set-weap', (e, slot, c) => { const n = cfg.curChar; if (!n || !/^(arme|off)$/.test(slot)) return; cfg.weap = cfg.weap || {}; const o = cfg.weap[weapKey(n)] = { ...weapOf(n) }; if (c) o[slot] = String(c).slice(0, 30); else delete o[slot]; if (slot === 'arme') delete o.off; buildReset(); save(); send(); });
ipcMain.on('upgrade-market', async (e, slot, pr) => {
  if (!(sqOf(slot) in TCAT) || (state.mk && state.mk.kind === 'wait' && Date.now() - state.mk.at < 20000)) return; const gen = buildGen; state.mk = { kind: 'wait', slot, at: Date.now() }; send();
  try { const pf = profOf(pr), B = await bestFor(slot, pf, pr && pr.budget); if (gen !== buildGen) return;
    if (B) { state.mk = { ...B, kind: 'list', at: Date.now() }; dbg('amélioration ' + slot + ' : ' + B.list.length + ' mieux sur ' + B.seen + ' lues, ' + B.total + ' annonces'); return send(); }
    const R = await upgradeSearch(slot, pf, undefined, pr && pr.budget); if (gen !== buildGen) return; state.mk = { ...R, at: Date.now() }; dbg('amélioration ' + slot + ' : ' + state.mk.kind + ', ' + state.mk.n + ' annonces'); if (state.mk.kind === 'ok') shell.openExternal(state.mk.url); }
  catch (err) { dbg('amélioration erreur ' + err.message); if (gen !== buildGen) return; state.mk = { kind: 'err', slot, err: tradeErr(err), at: Date.now() }; }
  send();
});
// auto-test : test-amelioration.txt déposé (emplacements séparés par des espaces) → note les recherches, n'ouvre rien
setInterval(async () => { const f = path.join(OV_ROOT, 'test-amelioration.txt'); if (!fs.existsSync(f)) return; let t = ''; try { t = fs.readFileSync(f, 'utf8'); fs.unlinkSync(f); } catch (e) { return; }
  // variante : [{ "slot", "prof", "text" }] en JSON, pour essayer le profil d'un autre build
  if (/^\s*\[/.test(t)) { try { const map = await loadTradeStats(); dbg('TEST profils : stats inconnues du site : ' + (Object.entries(require(path.join(BASE, 'app', 'profil.js')).STAT).filter(([, v]) => !map[v[0]]).map(([k]) => k).join(' ') || 'aucune')); for (const x of JSON.parse(t)) { if (x.gains) { await gainsOf(x.slot, x.prof); continue; } if (x.mieux) { testRaw = !!x.raw; try { const r = await bestFor(x.slot, x.prof, x.b); dbg('TEST mieux ' + x.slot + ' → ' + JSON.stringify(r && { ...r, q: mkQ[x.slot], list: r.list.map(c => [c.name, c.base, c.price, c.ex, Math.round(c.dps * 10) / 10, Math.round(c.ehp * 10) / 10, (c.ech || []).map(ECH.say).join(', ')]) })); } catch (e) { dbg('TEST mieux erreur ' + x.slot + ' ' + e.message); } await new Promise(k => setTimeout(k, 7000)); continue; } testAttr = x.attr || null; const r = await upgradeSearch(x.slot, x.prof, x.worn ? undefined : x.text || ''); if (x.worn) { const E = echFor(x.slot); dbg('TEST échange ' + x.slot + ' ' + JSON.stringify(E && { before: E.before, after: E.after, need: E.need, keep: E.keep })); } testAttr = null; dbg('TEST profil ' + x.nom + ' ' + x.slot + ' → ' + JSON.stringify(r)); await new Promise(k => setTimeout(k, 7000)); } } catch (e) { dbg('TEST profils erreur ' + e.message); } return; }
  dbg('TEST amélioration niv ' + state.charLevel + ' attributs ' + JSON.stringify(attrFor('arme')) + ' profil ' + JSON.stringify(lastProf)); ipcMain.emit('diag', {});
  for (const sl of t.trim().split(/\s+/)) { if (!(sl in TCAT)) continue; try { const r = await upgradeSearch(sl, lastProf || {}); dbg('TEST amélioration ' + sl + ' → ' + JSON.stringify(r)); } catch (e) { dbg('TEST amélioration erreur ' + e.message); } await new Promise(r => setTimeout(r, 9000)); } }, 2000);
// auto-test : test-meta.txt déposé → écrit à côté les listes du site (stats, objets, filtres)
setInterval(async () => { const f = path.join(OV_ROOT, 'test-meta.txt'); if (!fs.existsSync(f)) return; try { fs.unlinkSync(f); await loadMeta(); fs.writeFileSync(path.join(OV_ROOT, 'test-meta.json'), JSON.stringify({ map: await loadTradeStats(), items: tradeMeta.items, filters: tradeMeta.filters })); dbg('TEST meta écrite'); } catch (e) { dbg('TEST meta erreur ' + e.message); } }, 2000);
// auto-test : test-trade.txt déposé → construit la recherche, la lance et note le résultat
setInterval(async () => { const f = path.join(OV_ROOT, 'test-trade.txt'); if (!fs.existsSync(f)) return; let t = ''; try { t = fs.readFileSync(f, 'utf8'); fs.unlinkSync(f); } catch (e) { return; }
  for (const x of t.split('=====')) { try { const B = await planFor(x.trim()); dbg('TEST marché ' + JSON.stringify(B.q || B)); const r = await priceRare({ text: x.trim() }); dbg('TEST marché → ' + JSON.stringify(r)); } catch (e) { dbg('TEST marché erreur ' + e.message); } await new Promise(r => setTimeout(r, 9000)); } }, 2000);
// ---- Achat malin : objets du trade qui améliorent un emplacement pour un budget ----
const TCAT = { arme: '', carquois: '', arme2: '', carquois2: '', casque: 'armour.helmet', torse: 'armour.chest', gants: 'armour.gloves', bottes: 'armour.boots', amulette: 'accessory.amulet', anneau1: 'accessory.ring', anneau2: 'accessory.ring', ceinture: 'accessory.belt' };
const TPOB = { arme: 'Weapon 1', carquois: 'Weapon 2', arme2: 'Weapon 1 Swap', carquois2: 'Weapon 2 Swap', casque: 'Helmet', torse: 'Body Armour', gants: 'Gloves', bottes: 'Boots', amulette: 'Amulet', anneau1: 'Ring 1', anneau2: 'Ring 2', ceinture: 'Belt' };
// poids des stats d'après le profil du build
function tradeWeights(map, slot) {
  // le site limite la complexité sans compte connecté : 3 stats pondérées maximum par recherche
  // résistance visée : celle qui est la plus loin du cap (75 %) d'après PoB
  const pb = (state.pob && state.pob.base) || {};
  const E = echFor(slot), worst = [['fire', 'FireResist', 'fire'], ['cold', 'ColdResist', 'cold'], ['lightning', 'LightningResist', 'light']].filter((x, i, A) => !ND.isDead(pb.N, x[2]) || A.every(y => ND.isDead(pb.N, y[2]))).sort((a, b) => E ? E.after[a[2]] - E.after[b[2]] : (pb[a[1]] || 0) - (pb[b[1]] || 0))[0][0];
  // la pièce portée donne une autre résistance : on note le total, sinon la recherche ne ramène que la plus basse
  const mixed = !!E && E.keep.some(x => ECH.EL.includes(x.k) && x.k !== E.low);
  const s0 = MN.b0(slot), P0 = PF.forSlot(slot, { ...(lastProf || {}), N: treeN() }, cfg.items), cl = s0 === 'arme' ? P0.arme : s0 === 'carquois' ? P0.off : '', R = 'pseudo|#% total to ' + worst + ' resistance';
  const martial = /^weapon/.test(TC.catOf(slot, P0) || '') && !/^(Wands|Staves|Sceptres)$/.test(cl), a = BRUT.raw((cfg.items || {}).arme || ''), D = TC.weaponDps(a), aps = +((/^Attacks per Second: ([\d.]+)/m.exec(a) || [])[1] || 0);
  const K = TC.pick(slot, BRUT.raw((cfg.items || {})[slot] || ''), { prof: P0, hit: D && aps ? D.all / aps : 0 }, map, slot === 'bottes' ? 2 : 3), ST = require(path.join(BASE, 'app', 'profil.js')).STAT;
  const P = martial ? [['explicit|adds # to # physical damage', 2.5], ['explicit|#% increased physical damage', 1], ['explicit|#% increased attack speed (local)', 3]]
    : [...(slot === 'bottes' ? [['pseudo|#% increased movement speed', 4]] : []), ...K.L.map(k => [k === 'res' && map[R] && !mixed ? R : ST[k][0], Math.round(K.w(k) * 10) / 10])];
  return P.map(([k, w]) => map[k] ? { id: map[k], value: { weight: w } } : null).filter(Boolean);
}
const ELV = { 4: 'fire', 5: 'cold', 6: 'lightning' };   // couleur des dégâts sur le site
function tradeJsonToText(it) {
  const L = [`Rarity: ${it.rarity || 'Rare'}`]; if (it.name) L.push(it.name); L.push(it.baseType || it.typeLine);
  const props = (it.properties || []).filter(p => p.values && p.values.length).map(p => `${p.name.replace(/\[(?:[^|\]]*\|)?([^\]]*)\]/g, '$1')}: ${p.values.map(v => v[0] + (/^Elemental Damage/.test(p.name.replace(/\[(?:[^|\]]*\|)?([^\]]*)\]/g, '$1')) && ELV[v[1]] ? ` (${ELV[v[1]]})` : '')).join(', ')}`);
  if (props.length) L.push('--------', ...props);
  L.push('--------', `Item Level: ${it.ilvl || 1}`);
  const clean = m => String(m && m.description != null ? m.description : m).replace(/\[(?:[^|\]]*\|)?([^\]]*)\]/g, '$1');
  if ((it.runeMods || []).length) L.push('--------', ...it.runeMods.map(m => clean(m) + ' (rune)'));
  if ((it.implicitMods || []).length) L.push('--------', ...it.implicitMods.map(m => clean(m) + ' (implicit)'));
  const own = [it.fracturedMods, it.explicitMods, it.craftedMods, it.desecratedMods].flatMap(x => x || []).map(clean); if (own.length) L.push('--------', ...new Set(own));
  if ((it.enchantMods || []).length) L.push('--------', ...it.enchantMods.map(m => clean(m) + ' (enchant)'));
  if (it.corrupted) L.push('--------', 'Corrupted');
  return L.join('\n');
}
const iconCache = {}; let testRaw = false;   // essai : note une annonce brute
async function evalCands(results, slot) {
  const cands = (results || []).filter(Boolean).map(r => { const it = r.item, p = r.listing.price || {}; if (it.icon && it.rarity !== 'Unique' && !/Unique/.test(it.frameType || '')) iconCache[(it.baseType || '').toLowerCase()] = it.icon; return { text: tradeJsonToText(it), name: it.name || it.typeLine, base: it.baseType, rarity: it.rarity, icon: it.icon, price: p, ex: RE.enEx(p, prices), wide: r._w, whisper: r.listing.whisper, seller: r.listing.account && r.listing.account.name, sec: (r.listing.price || {}).type === '~b/o' || !!r.listing.fee }; });
  if (testRaw) { testRaw = false; const it = ((results || [])[0] || {}).item || {}; dbg('TEST annonce brute ' + JSON.stringify({ ...it, icon: undefined, extended: undefined }).slice(0, 3500)); dbg('TEST annonce lue ' + JSON.stringify((cands[0] || {}).text) + ' | portée ' + JSON.stringify(wornOf(slot))); }
  // chaque candidat passe dans Path of Building : vrai gain de dégâts et de survie
  const pct = (a, c) => c ? ((a || 0) / c - 1) * 100 : 0;
  if (slot) await Promise.all(cands.map(c => new Promise(res => { const to = setTimeout(res, 30000); cmpPob(slot, c.text, r => { clearTimeout(to); if (r.ok) { const e = MX.effet(r, (state.pob || {}).main, (state.pob || {}).boss); c.dps = e.dps; c.packs = e.packs; c.boss = e.boss; c.ehp = e.ehp; c.life = (r.new.Life || 0) - (r.base.Life || 0); c.res = ['FireResist', 'ColdResist', 'LightningResist', 'ChaosResist'].reduce((a, k) => a + (Math.min(75, r.new[k] || 0) - Math.min(75, r.base[k] || 0)), 0); c.ech = isSq(slot) ? [] : ECH.diff(r.base, r.new); } res(); }); })));
  // une pièce qui fait tomber une résistance descend ; celle qui empêche de porter le reste ne sort pas
  cands.forEach(c => { c.score = (c.dps || 0) + (c.ehp || 0) * 0.8 + (c.res || 0) * 0.3; for (const x of c.ech || []) if (x.bad) c.score -= ECH.isAttr(x.k) ? 1e4 : ECH.isRes(x.k) ? (x.from - x.to) * (x.to < 0 ? 1.5 : 0.8) : 15; });
  cands.sort((a, b) => b.score - a.score);
  return cands;
}
async function tradeUpgrades(slot, budget) {
  const bb = budOf(budget), P1 = { ...(lastProf || {}), N: treeN() }, B = await bestFor(slot, P1, bb); if (B) return { ...B, budget: bb };
  const P2 = PF.forSlot(slot, P1, cfg.items), cat = TC.catOf(slot, P2); if (!(slot in TCAT)) throw new Error('emplacement inconnu'); if (!cat) throw new Error(P2[MN.b0(slot) === 'arme' ? 'arme' : 'off'] === 'none' ? 'ton arme prend les deux mains' : 'choisis le type d\'arme dans « À améliorer »');
  const map = await loadTradeStats();
  const W = tradeWeights(map, slot);
  const b = (state.pob && state.pob.base) || {};
  const q = { query: { status: { option: 'online' }, stats: [{ type: 'weight', filters: W, value: { min: 1 } }],
    filters: { type_filters: { filters: { category: { option: cat } } }, ...(bb ? { trade_filters: { filters: { price: budFilter(bb, 1) } } } : {}),
      req_filters: { filters: { lvl: { max: state.charLevel || 100 } } } } },
    sort: { 'statgroup.0': 'desc' } };
  const sr = await tfetch(TRADE + '/search/poe2/' + encodeURIComponent(LEAGUE()), { method: 'POST', body: JSON.stringify(q) });
  const ids = (sr.result || []).slice(0, 10);
  if (!ids.length) return { slot, list: [], total: sr.total || 0 };
  await new Promise(r => setTimeout(r, 1200));
  const f = await tfetch(TRADE + '/fetch/' + ids.join(',') + '?query=' + sr.id);
  const cands = (await evalCands(f.result, slot)).filter(c => RE.dans(c.ex, budLim(bb), prices));
  saveIcons();
  return { slot, noRate: noRate(bb), list: cands.filter(c => c.score > 0.5).slice(0, 5), total: sr.total || 0, budget: bb, url: 'https://www.pathofexile.com/trade2/search/poe2/' + encodeURIComponent(LEAGUE()) + '/' + sr.id };
}
// images des objets : prises dans les annonces du trade (une recherche par base, gardée en mémoire)
function saveIcons() { cfg.icons = { ...(cfg.icons || {}), ...iconCache }; dirty = true; }
let iconQ = [], iconBusy = false, tradeBases = null;
// liste des bases du jeu (pour retrouver la base d'un objet magique : « Humming Shortbow of Skill » → Shortbow)
async function loadBases() {
  if (tradeBases) return tradeBases;
  const j = await tfetch(TRADE + '/data/items');
  const set = new Set(); for (const g of j.result || []) for (const e of g.entries || []) if (e.type && !e.name) set.add(e.type);
  return (tradeBases = [...set].sort((x, y) => y.length - x.length));
}
async function iconFor(base, unique, name) {
  const k = (unique || base || name || '').toLowerCase(); if (!k || (cfg.icons || {})[k] || iconQ.some(q => q.k === k)) return;
  iconQ.push({ k, base, unique, name }); if (iconBusy) return; iconBusy = true;
  while (iconQ.length) {
    const job = iconQ.shift();
    try {
      let type = job.base;
      if (!job.unique) { const B = await loadBases(); const hay = (job.base || job.name || ''); type = B.find(b => hay === b) || B.find(b => hay.includes(b)); }
      if (job.unique || type) {
        const q = { query: { status: { option: 'any' }, ...(job.unique ? { name: job.unique, type: job.base } : { type }) }, sort: { price: 'asc' } };
        const sr = await tfetch(TRADE + '/search/poe2/' + encodeURIComponent(LEAGUE()), { method: 'POST', body: JSON.stringify(q) });
        const id = (sr.result || [])[0];
        if (id) { await new Promise(r => setTimeout(r, 1500)); const f = await tfetch(TRADE + '/fetch/' + id + '?query=' + sr.id); const it = f.result && f.result[0] && f.result[0].item; if (it && it.icon) { cfg.icons = cfg.icons || {}; cfg.icons[job.k] = it.icon; dirty = true; send(); } }
        else dbg('image : rien trouvé pour ' + job.k);
      }
    } catch (e) { dbg('image erreur ' + e.message); }
    await new Promise(r => setTimeout(r, 7000));
  }
  iconBusy = false;
}
// Recherche libre avec les filtres du site de trade (formulaire du mode appli)
let lastRaw = null;
async function tradeRaw(q0, slot) {
  await needRates(); lastTradeQ = q0; const { q, lim, sans } = RE.prixOuvert(q0, prices);   // un prix tapé dans une monnaie vaut pour toutes
  const ask = x => tfetch(TRADE + '/search/poe2/' + encodeURIComponent(LEAGUE()), { method: 'POST', body: JSON.stringify(x) });
  const sr = await ask(q), url = 'https://www.pathofexile.com/trade2/search/poe2/' + encodeURIComponent(LEAGUE()) + '/' + sr.id; lastTradeUrl = url;
  const all = (sr.result || []).map(id => ({ id, q: sr.id, w: '' })), seen = new Set(sr.result || []), wide = [], total = sr.total || 0;
  lastRaw = { all, off: 0, slot, lim };
  // moins de 10 annonces : on élargit pas à pas ; les annonces exactes restent en tête
  if (all.length < 10) for (const e of RE.etapes(q)) {
    await new Promise(r => setTimeout(r, 1300)); let s2; try { s2 = await ask(e.q); } catch (err) { dbg('recherche élargie : ' + err.message); break; }
    const nw = (s2.result || []).filter(id => !seen.has(id)); dbg('recherche élargie (' + e.txt + ') : ' + nw.length + ' de plus'); nw.forEach(id => { seen.add(id); all.push({ id, q: s2.id, w: e.txt }); }); if (nw.length) wide.push(e.txt); if (all.length >= 10) break;
  }
  const list = await readMore();
  saveIcons();
  return { list, total, wide, noRate: sans, url, slot: TPOB[slot] ? slot : null, more: lastRaw.all.length > lastRaw.off };
}
// lit 20 annonces de plus de la dernière recherche, sans celles qui dépassent le budget une fois converties
async function readMore() {
  const R = lastRaw, part = R.all.slice(R.off, R.off + 20), by = {}, res = []; for (const x of part) (by[x.q] = by[x.q] || []).push(x);
  for (const k in by) for (let i = 0; i < by[k].length; i += 10) { const g = by[k].slice(i, i + 10), W = Object.fromEntries(g.map(x => [x.id, x.w])); await new Promise(r => setTimeout(r, 1200)); const f = await tfetch(TRADE + '/fetch/' + g.map(x => x.id).join(',') + '?query=' + k); res.push(...(f.result || []).filter(Boolean).map(r => ({ ...r, _w: W[r.id] || '' }))); }
  dbg('annonces lues : ' + res.map(r => { const p = (r.listing || {}).price || {}; return p.amount + ' ' + p.currency; }).join(', '));
  R.off += part.length; const list = (await evalCands(res, TPOB[R.slot] ? R.slot : null)).filter(c => RE.dans(c.ex, R.lim, prices));
  if (!TPOB[R.slot]) list.sort((a, b) => (a.ex ?? 1e9) - (b.ex ?? 1e9));
  return list.sort((a, b) => !!a.wide - !!b.wide);
}
async function tradeSearch(F) {
  const num = v => v === '' || v == null || isNaN(+v) ? null : +v;
  const rng = (mn, mx) => { const o = {}; if (num(mn) != null) o.min = +mn; if (num(mx) != null) o.max = +mx; return Object.keys(o).length ? o : null; };
  const pack = obj => { const o = {}; for (const [k, v] of Object.entries(obj)) if (v) o[k] = v; return Object.keys(o).length ? { filters: o } : null; };
  const filters = {};
  const tf = pack({ category: F.cat ? { option: F.cat } : null, rarity: F.rar ? { option: F.rar } : null, ilvl: rng(F.ilvlMin, F.ilvlMax), quality: rng(F.qMin) }); if (tf) filters.type_filters = tf;
  const ef = pack({ damage: rng(F.dmg), aps: rng(F.aps), crit: rng(F.crit), dps: rng(F.dps), pdps: rng(F.pdps), edps: rng(F.edps), ar: rng(F.ar), ev: rng(F.ev), es: rng(F.es), spirit: rng(F.spirit), rune_sockets: rng(F.sock) }); if (ef) filters.equipment_filters = ef;
  const rf = pack({ lvl: rng(null, F.lvl), str: rng(null, F.str), dex: rng(null, F.dex), int: rng(null, F.int) }); if (rf) filters.req_filters = rf;
  const trf = pack({ price: rng(null, F.price) }); if (trf) filters.trade_filters = trf;
  const stats = (F.stats || []).filter(x => x.id).map(x => ({ id: x.id, value: num(x.min) != null ? { min: +x.min } : {} }));
  const q = { query: { status: { option: F.status || 'securable' }, stats: [{ type: 'and', filters: stats }], filters }, sort: { price: 'asc' } };
  if (F.name) q.query.term = F.name;
  lastTradeQ = q;
  const sr = await tfetch(TRADE + '/search/poe2/' + encodeURIComponent(LEAGUE()), { method: 'POST', body: JSON.stringify(q) });
  const ids = (sr.result || []).slice(0, 10);
  const url = 'https://www.pathofexile.com/trade2/search/poe2/' + encodeURIComponent(LEAGUE()) + '/' + sr.id; lastTradeUrl = url;
  if (!ids.length) return { list: [], total: sr.total || 0, url };
  await new Promise(r => setTimeout(r, 1200));
  const f = await tfetch(TRADE + '/fetch/' + ids.join(',') + '?query=' + sr.id);
  const list = await evalCands(f.result, TPOB[F.slot] ? F.slot : null);
  saveIcons();
  return { list, total: sr.total || 0, url, slot: F.slot };
}

// ---- Ouvrir une annonce sur le site officiel (là, bouton « Travel to Hideout ») ----
let lastTradeQ = null, lastTradeUrl = null;
async function openListing(o, open = true) {
  // le site, lui, tourne avec ton compte connecté : on lui passe la recherche affichée + le vendeur dans l'adresse (?q=)
  const q = JSON.parse(JSON.stringify((o.slot && mkQ[o.slot]) || lastTradeQ || { query: { status: { option: 'securable' }, stats: [{ type: 'and', filters: [] }], filters: {} }, sort: { price: 'asc' } }));
  const f = q.query.filters = q.query.filters || {};
  f.trade_filters = f.trade_filters || { filters: {} }; f.trade_filters.filters = f.trade_filters.filters || {};
  if (o.seller) f.trade_filters.filters.account = { input: o.seller };
  // le prix exact de l'annonce remplace celui de la recherche : converti, il peut être dans une autre monnaie
  const p = o.price || {}; if (o.seller) { if (p.amount > 0 && RE.PAYE.has(p.currency)) f.trade_filters.filters.price = { option: p.currency, min: p.amount, max: p.amount }; else delete f.trade_filters.filters.price; }
  // annonce trouvée en élargissant : la recherche de départ la cacherait. On la retrouve par son vendeur, sa base et son prix
  if (o.wide) { q.sort = { price: 'asc' }; q.query.status = { option: 'any' }; q.query.stats = [{ type: 'and', filters: [] }]; q.query.filters = { trade_filters: { filters: { account: f.trade_filters.filters.account, ...(f.trade_filters.filters.price ? { price: f.trade_filters.filters.price } : {}) } } }; }
  if (o.rarity === 'Unique' && o.name) q.query.name = o.name; else if (o.base && !q.query.type) q.query.type = o.base;
  const url = 'https://www.pathofexile.com/trade2/search/poe2/' + encodeURIComponent(LEAGUE()) + '?q=' + encodeURIComponent(JSON.stringify(q));
  dbg('ouvrir annonce ' + o.seller + ' (' + url.length + ' car.)');
  if (open) shell.openExternal(url);
  return url;
}
ipcMain.on('trade-open', (e, o) => { if (o && o.mk) { if (mkQ[o.mk]) shell.openExternal(TC.url(LEAGUE(), mkQ[o.mk], [])); return; } openListing(o); });
// 20 résultats de plus sur la même recherche
ipcMain.on('trade-more', async () => {
  if (!lastRaw || tradeBusy || !state.tsearch || !state.tsearch.list) return;
  if (lastRaw.all.length <= lastRaw.off) return;
  tradeBusy = true; tradeBusyAt = Date.now(); state.tsearch = { ...state.tsearch, moreBusy: true }; send();
  try {
    const list = await readMore(); saveIcons();
    state.tsearch = { ...state.tsearch, list: state.tsearch.list.concat(list), more: lastRaw.all.length > lastRaw.off, moreBusy: false };
  } catch (err) { state.tsearch = { ...state.tsearch, moreBusy: false, moreErr: err.message }; }
  tradeBusy = false; send();
});
ipcMain.on('trade-search', async (e, F) => {
  dbg('recherche demandée');
  if (tradeBusy && Date.now() - tradeBusyAt < 90000) { dbg('recherche refusée : une autre recherche tourne'); state.tsearch = { err: 'une recherche est déjà en cours, réessaie dans quelques secondes' }; send(); return; }
  tradeBusy = true; tradeBusyAt = Date.now(); state.tsearch = { busy: true }; send();
  try { if (F.query) dbg('recherche ' + JSON.stringify(F.query).slice(0, 600)); state.tsearch = F.query ? await tradeRaw(F.query, F.slot) : await tradeSearch(F); dbg('recherche → ' + (state.tsearch.total || 0) + ' en vente, ' + (state.tsearch.list || []).length + ' affichés'); } catch (err) { dbg('recherche erreur ' + err.message); state.tsearch = { err: /complex/i.test(err.message) ? 'trop de filtres pour le site (retire une stat ou un filtre)' : /429/.test(err.message) ? 'limite du site atteinte, reprise à ' + new Date(Math.max(tradeStop.stop, Date.now() + 1000 * (+(/wait (\d+) second/i.exec(err.message) || [])[1] || 60))).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : err.message }; dbg('recherche erreur ' + err.message); }
  tradeBusy = false; send();
});
let tradeMeta = null;
// auto-test : test-compare.txt déposé → simule la touche 2 sur ce texte
setInterval(() => { const f = path.join(OV_ROOT, 'test-compare.txt'); if (!fs.existsSync(f)) return; let t = ''; try { t = fs.readFileSync(f, 'utf8'); fs.unlinkSync(f); } catch (e) { return; } dbg('TEST comparer'); numMode = { kind: 'compare', at: Date.now() }; try { clipboard.writeText(t); } catch (e) {} pollClip(); setTimeout(() => dbg('TEST comparer → pob ' + JSON.stringify(lastItem && lastItem.pob || null).slice(0, 300)), 8000); }, 2000);
// auto-test : un fichier test-search.json déposé dans le dossier lance la recherche et note le résultat
setInterval(async () => {
  const f = path.join(OV_ROOT, 'test-search.json');
  if (!fs.existsSync(f)) return;
  let F; try { F = JSON.parse(fs.readFileSync(f, 'utf8')); fs.unlinkSync(f); } catch (e) { return; }
  dbg('TEST lancé, occupé=' + tradeBusy + ', preload trade-meta ok');
  try { const r = await tradeRaw(F.query, F.slot); dbg('TEST → total ' + r.total + ', ' + r.list.length + ' objets, 1er : ' + (r.list[0] ? r.list[0].name + ' ' + JSON.stringify(r.list[0].price) + ' dps ' + r.list[0].dps : '—')); if (r.list && r.list[0]) { await new Promise(z => setTimeout(z, 1500)); const c = r.list[0]; const n = await openListing({ seller: c.seller, base: c.base, name: c.name, rarity: c.rarity }, false); dbg('TEST ouvrir → ' + n + ' résultat(s) pour ' + c.seller); } }
  catch (e) { dbg('TEST erreur ' + e.message); }
  try { if (!tradeMeta) { const fi = await tfetch(TRADE + '/data/filters'); dbg('TEST meta filtres ' + (fi.result || []).length); } else dbg('TEST meta déjà chargée'); } catch (e) { dbg('TEST meta erreur ' + e.message); }
}, 3000);
async function loadMeta() {
  if (!tradeMeta) {
    const fcache = path.join(app.getPath('userData'), 'trade-meta.json');
    try { const c = JSON.parse(fs.readFileSync(fcache, 'utf8')); if (Date.now() - c.at < 3 * 86400000) tradeMeta = c.m; } catch (err) {}
    if (!tradeMeta) {
      const [fi, it, st] = [await tfetch(TRADE + '/data/filters'), await tfetch(TRADE + '/data/items'), await tfetch(TRADE + '/data/stats')];
      tradeMeta = { filters: fi.result, items: (it.result || []).flatMap(g => (g.entries || []).map(x => ({ n: x.name || '', t: x.type, x: x.text || '', g: g.id }))), stats: (st.result || []).filter(g => g.id !== 'sanctum').map(g => ({ id: g.id, label: g.label, e: (g.entries || []).map(x => [x.id, x.text, x.option ? x.option.options.map(o => [o.id, o.text]) : null]) })) };
      try { fs.writeFileSync(fcache, JSON.stringify({ at: Date.now(), m: tradeMeta })); } catch (err) {}
    }
  }
}
ipcMain.on('trade-meta', async e => {
  try {
    await loadMeta();
    e.sender.send('trade-meta', tradeMeta);
  } catch (err) { dbg('meta erreur ' + err.message); e.sender.send('trade-meta', { err: err.message }); }
});
ipcMain.on('stats-list', async e => {
  try { const map = await loadTradeStats(); const L = Object.entries(map).filter(([k]) => /^(explicit|pseudo)\|/.test(k)).map(([k, id]) => ({ t: (k.startsWith('pseudo') ? '(total) ' : '') + k.split('|')[1], id })); e.sender.send('stats-list', L); } catch (err) { dbg('stats erreur ' + err.message); }
});
let tradeBusy = false, tradeBusyAt = 0;
ipcMain.on('trade-upgrades', async (e, req) => { profOf(req.prof);
  if (tradeBusy && Date.now() - tradeBusyAt < 90000) return; tradeBusy = true; tradeBusyAt = Date.now(); state.trade = { ...(state.trade || {}), busy: true, err: null }; send();
  const slots = req.slot === '*' ? Object.keys(TCAT).filter(k => !/2$/.test(k) && TC.catOf(k, lastProf)) : [req.slot];
  const out = { ...((state.trade || {}).res || {}) }, gen = buildGen, old = () => gen !== buildGen && (tradeBusy = false, true);
  for (const sl of slots) {
    if (old()) return;
    try { state.trade.cur = sl; send(); out[sl] = await tradeUpgrades(sl, req.budget); out[sl].at = Date.now(); }
    catch (err) { out[sl] = { slot: sl, err: tradeErr(err) }; dbg('achat erreur ' + err.message); }
    if (old()) return; state.trade.res = out; send();
    if (slots.length > 1) await new Promise(r => setTimeout(r, 8000));
  }
  if (old()) return; state.trade = { res: out, busy: false }; tradeBusy = false; send();
});
ipcMain.on('item-value', async (e, slot) => {
  const t = (cfg.items || {})[slot]; if (!t) return;
  state.itemVal = { ...(state.itemVal || {}), [slot]: { kind: 'wait' } }; send();
  try { const r = await priceRare({ text: t }); state.itemVal[slot] = r; } catch (err) { state.itemVal[slot] = { kind: 'err', err: err.message, at: Date.now() }; }
  send();
});
require(path.join(BASE, 'curimg.js'))({ ipcMain, dir: path.join(app.getPath('userData'), 'currency'), get: u => (net && net.fetch ? net.fetch : fetch)(u, { signal: AbortSignal.timeout(NETMAX) }), dbg });   // images des currencies
ipcMain.on('want-icon', (e, b) => iconFor(b.base, b.unique, b.name));
function priceOf(text) {
  if (!prices.ok) return null;
  const lines = text.split(/\r?\n/).map(l => l.trim());
  const rar = (text.match(/^Rarity: (\w+)/m) || [])[1] || '';
  const head = lines.filter(l => l && !/^(Item Class|Rarity):/.test(l));
  const name = (head[0] || '').toLowerCase();
  if (rar === 'Rare' || rar === 'Magic' || rar === 'Normal') return { kind: 'none', rar };
  const v = prices.byName[name] ?? prices.byName[(head[1] || '').toLowerCase()];
  if (v == null) return { kind: 'unknown', rar };
  const stack = +((text.match(/^Stack Size: ([\d,.]+)\//m) || [])[1] || '1').replace(/[,.]/g, '') || 1;
  return { kind: 'ok', div: v, chaos: v * prices.chaos, ex: v * prices.exalted, stack, exch: !!exchOf(text) };
}
const CURLIST = ['Orb of Transmutation', 'Orb of Augmentation', 'Regal Orb', 'Orb of Alchemy', 'Exalted Orb', 'Greater Exalted Orb', 'Perfect Exalted Orb', 'Chaos Orb', 'Greater Chaos Orb', 'Orb of Annulment', 'Divine Orb', 'Vaal Orb', "Armourer's Scrap", "Blacksmith's Whetstone", "Artificer's Orb", 'Greater Regal Orb', 'Fracturing Orb'];
function curPrices() { if (!prices.ok) return null; const o = {}; for (const n of CURLIST) { const d = prices.byName[n.toLowerCase()]; if (d != null) o[n] = d * prices.exalted; } return o; }
let craftCur = null, craftCurAt = 0;
function getCraftCur() { if (!prices.ok) return null; if (craftCurAt === prices.at && craftCur) return craftCur; const o = {}; for (const [k, v] of Object.entries(prices.byName)) if (/orb|essence|omen|scrap|whetstone|etcher|alloy|jawbone|collarbone| rib$| iron$| hide$| gold$|sanguar|bloodvial|verisium|catalyst|infuser|rune|soul core|idol|hinekora|prism$|mirror of|shard$|scroll of/.test(k)) o[k] = v * prices.exalted; craftCur = o; craftCurAt = prices.at; return o; }
let sigA = '', sigB = '', sigAt = 0, sends = 0;
function send(quiet) { if (!logDone) return; const P = { ...state, peekFix: !!cfg.peekFix, cmpMoved: !!cfg.cmpAt, weap: weapOf(cfg.curChar), gstep: (cfg.gStep || {})[weapKey(cfg.curChar)] || null, craftCur: getCraftCur(), priceInfo: priceInfo(), sync: state.sync, league: LEAGUE(), wref: wrefs(), hid: Object.keys(HID()), syncLv: (cfg.syncLv || {})[cfg.curChar] || 0, syncUndo: !!(cfg.syncOld && cfg.syncOld.who === cfg.curChar), appMode, appMax: !!(appMode && appWin && !appWin.isDestroyed() && appWin.isMaximized()), alpha: cfg.alpha, zoom: cfg.zoom || 1, step: cfg.step, moveMode, logPath: cfg.logPath, keys: cfg.keys, keyAsk, items: cfg.items, squire: cfg.squire || {}, alloc: state.alloc, speakers: state.speakers, deaths: cfg.deaths || {}, tsearch: state.tsearch, diag: state.diag, stage: cfg.stage || 'camp', icons: cfg.icons || {}, trade: state.trade, itemVal: state.itemVal, cur: curPrices(), maps: Object.values(cfg.maps || {}).sort((a, b) => b.start - a.start).slice(0, 60).map(({ seen, ...r }) => r), curMap: curMap && cfg.maps && cfg.maps[curMap] ? cfg.maps[curMap].start : 0, exPerDiv: prices.exalted, gems: cfg.gems, setup: cfg.setup || {}, lastSkill: cfg.lastSkill, baseAttr: cfg.baseAttr, lastItem, altDown, wide, done: cfg.done || {}, pricesAt: prices.at, pricesOk: prices.ok , build: (cfg.charBuild || {})[cfg.curChar] ?? null, curChar: cfg.curChar || null, chars: appMode ? charList() : null, newChar: state.newChar || null };
  const B = JSON.stringify(P), A = JSON.stringify({ ...P, maps: P.maps.map(({ last, ...r }) => r), chars: P.chars && P.chars.map(({ last, ms, actMs, ...r }) => r) });
  if (quiet === 'log' && A === sigA && (B === sigB || Date.now() - sigAt < 10000)) return; sigA = A; sigB = B; sigAt = Date.now(); sends++;
  if (win && !win.isDestroyed()) win.webContents.send('state', P); if (peek && !peek.isDestroyed()) peek.webContents.send('state', { ...P, chars: null, isPeek: true }); }
// Presse-papiers : on ne garde que les textes d'objet PoE (Ctrl+C sur un objet en jeu)
const DBG = path.join(OV_ROOT, 'debug.txt');
let dbgN = -1;   // taille de debug.txt ; au-delà de 2 Mo, on ne garde que les 500 derniers Ko
function dbg(m) {
  try {
    const l = new Date().toISOString().slice(11, 19) + ' ' + m + '\n'; if (dbgN < 0) dbgN = fs.existsSync(DBG) ? fs.statSync(DBG).size : 0;
    fs.appendFileSync(DBG, l); dbgN += Buffer.byteLength(l); if (dbgN < 2e6) return;
    const b = fs.readFileSync(DBG).subarray(-5e5), fin = b.subarray(b.indexOf(10) + 1); fs.writeFileSync(DBG, fin); dbgN = fin.length;
  } catch (e) {}
}
// craft en cours sur l'objet affiché, puis estimation de sa valeur (magiques et rares, via le trade)
function craftGo() {
  if (!lastItem || lastItem.craft) return; dbg('craft en cours');
  lastItem = { ...lastItem, craft: true }; send(); if (win) { reveal(); win.webContents.send('show-tab', '#craft'); }
  if (/^Rarity: (Rare|Magic)/m.test(lastItem.text) && !/^(wait|trade)$/.test((lastItem.trade || {}).kind)) { const it = lastItem; it.trade = { kind: 'wait' }; send();
    const end = r => { if (!lastItem || lastItem.at !== it.at) return; lastItem = { ...lastItem, trade: r }; send(); };
    priceRare(it).then(end).catch(e => end({ kind: 'err', err: e.message, at: Date.now() })); }
}
// le jeu copie souvent en moins de 50 ms : on regarde tôt, sans rien conclure tant que l'ancien texte est encore là
function clipSoon() { try { const t = clipboard.readText(); if (numMode && numMode.kind === 'peek' && t && t !== clipBefore) pollClip(); } catch (e) {} }
function pollClip() {
  let t = '';
  try { t = clipboard.readText(); } catch (e) { return; }
  if (t === lastClip) return;
  lastClip = t;
  { const np = PC.ninjaPage(t); if (np) { let c = np.char; try { c = decodeURIComponent(c); } catch (e) {} if (c === cfg.curChar) { (cfg.ninja = cfg.ninja || {})[c] = np.base; save(); state.sync = { kind: 'help', saved: true, at: Date.now() }; send(); } return; } }
  if (PC.looksLikePlanner(t)) { state.sync = { kind: 'help', planner: true, at: Date.now() }; send(); return; }
  if (PC.looksLikeCode(t)) { syncFrom(t, false); return; }   // jamais écrit dans le journal
  if (/^Classe d.objet\s*:/m.test(t.slice(0, 200))) { state.badLang = true; send(); } else if (state.badLang && /^Item Class: /m.test(t.slice(0, 200))) { state.badLang = false; send(); }   // jeu en français : rien n'est lisible
  if (numMode && numMode.kind === 'peek' && !(/^Item Class: /m.test(t) && /^Rarity: /m.test(t))) { if (t === clipBefore) return; numMode = null; if (clipBefore != null) { try { clipboard.writeText(clipBefore); lastClip = clipBefore; } catch (e) {} clipBefore = null; } return; }
  // journal : uniquement les objets du jeu, jamais le reste du presse-papiers
  if (/^Item Class: /m.test(t) && /^Rarity: /m.test(t) && t.length < 8000) dbg('COPIE (' + (numMode ? numMode.kind : 'ctrl+c') + ') :\n' + String(t).slice(0, 600) + '\n----');
  if (/^Item Class: /m.test(t) && /^Rarity: /m.test(t) && t.length < 8000) { const po = Date.now() - priceOnly < 1500; priceOnly = 0;
    const nm = numMode && Date.now() - numMode.at < 1500 ? numMode.kind : null; numMode = null;
    lastItem = { text: t, at: Date.now(), price: priceOf(t), priceCheck: po || nm === 'price' };
    if (nm === 'peek') { clipBefore = null; lastItem = { ...lastItem, peek: true }; const sl = slotOf(t); const worn = sl === 'anneau1' ? [cfg.items.anneau1, cfg.items.anneau2] : MN.hand(sl) ? ['arme', 'carquois', 'arme2', 'carquois2'].map(k => cfg.items[k]) : [cfg.items[sl]]; if (sl && !worn.includes(t)) pobCompare(); send(); if (altDown) peekShow(); return; }
    if (/Uncut (?:Skill|Spirit|Support) Gem/.test(t) && !(po || nm === 'price')) { lastItem = { ...lastItem, uncut: true }; send(); if (win) { reveal(); win.webContents.send('show-tab', 'gemmes'); } return; }
    if (po || nm === 'price') {
      addLoot(t, lastItem.price); send();
      if (!lastItem.price || lastItem.price.exch || lastItem.price.kind !== 'ok' && (lastItem.price.rar === 'Rare' || !TC.known(t) || lastItem.price.kind === 'unknown')) {
        tradeFor(lastItem);
      }
    }
    else if (nm === 'craft') craftGo();
    else if (nm === 'equip') pin(false, true);
    else if (nm === 'equip2') pin(true);
    else if (nm === 'compare') { lastItem = { ...lastItem, compare: true }; send(); pobCompare(); cmpShow(); }
    else autoPin(); }
}
const SLOT = { 'Bows': 'arme', 'Crossbows': 'arme', 'Quivers': 'carquois', 'Helmets': 'casque', 'Body Armours': 'torse', 'Gloves': 'gants', 'Boots': 'bottes', 'Rings': 'anneau1', 'Amulets': 'amulette', 'Belts': 'ceinture' };
for (const c of ['Wands','Sceptres','Staves','Quarterstaves','Spears','Flails','Talismans','Daggers','Claws','One Hand Maces','Two Hand Maces','One Hand Swords','Two Hand Swords','One Hand Axes','Two Hand Axes']) SLOT[c] = 'arme';
for (const c of ['Foci','Shields','Bucklers']) SLOT[c] = 'carquois';
function slotOf(text) { return SLOT[(text.match(/^Item Class: (.+)$/m) || [])[1]?.trim() || '']; }
function autoPin() {
  const cls = (lastItem.text.match(/^Item Class: (.+)$/m) || [])[1]?.trim() || '';
  const slot = slotOf(lastItem.text);
  if (/Gems?$/.test(cls)) return pin(false, true);
  if (!slot) { send(); return; }
  const H = MN.hand(slot) ? MN.inSet(slot, wset()) : slot, taken = slot === 'anneau1' ? [cfg.items.anneau1, cfg.items.anneau2] : MN.hand(slot) ? [cfg.items[H]] : [cfg.items[slot]];
  if (MN.hand(slot) && ['arme', 'carquois', 'arme2', 'carquois2'].some(k => cfg.items[k] === lastItem.text)) taken.push(lastItem.text);
  if (taken.includes(lastItem.text) || Object.values((cfg.squire || {}).items || {}).includes(lastItem.text)) { lastItem = { ...lastItem, pinned: true, same: true }; send(); return; }
  if (!taken[0] || taken.some(x => !x)) return pin(false, true);      // emplacement vide : on épingle
  lastItem = { ...lastItem, compare: true }; send(); pobCompare(); cmpShow();       // sinon : comparaison, affichée tout de suite
}
let supFor = null;
// set d'armes où vont les pièces scannées (1 ou 2), choisi sur la page Équipement ; revient au set 1 au démarrage et au changement de perso
const wset = () => state.wset === 2 ? 2 : 1;
ipcMain.on('weap-set', (e, n) => { state.wset = n === 2 ? 2 : 1; send(); });
const itemName = t => (t || '').split(/\r?\n/).filter(l => l && !/^(Item Class|Rarity):/.test(l)).slice(0, 2).join('|');
// emplacement d'une arme ou d'une main secondaire : touche 1 = main principale (ou la pièce déjà lue, mise à jour), touche 4 = main secondaire
function handSlot(cls, second, auto, want) {
  const I = cfg.items, n = wset(), A = MN.inSet('arme', n), O = MN.inSet('carquois', n), gb = (treeN() || {}).gb; let sl = SLOT[cls] === 'arme' ? A : O;
  if (want && MN.hand(want)) sl = want;
  else if (MN.isW(cls)) {
    const off = !MN.TWO.test(cls) && cls !== 'Spears' || gb && MN.BIG.test(cls);
    if (second && off && (!I[A] || MN.fits(MN.clsOf(I[A]), cls, gb))) sl = O; else if (auto && itemName(I[A]) !== itemName(lastItem.text) && itemName(I[O]) === itemName(lastItem.text)) sl = O;
    else if (auto && off && I[A] && !I[O] && itemName(I[A]) !== itemName(lastItem.text) && (weapOf(cfg.curChar).off || (lastProf || {}).off) === cls) sl = O;   // build à deux armes, main secondaire encore vide
  }
  // comme en jeu : une arme à deux mains fait lâcher l'autre main, et l'inverse
  const o = MN.other(sl), m = MN.b0(sl) === 'arme'; if (I[o] && !MN.fits(m ? cls : MN.clsOf(I[o]), m ? MN.clsOf(I[o]) : cls, gb)) delete I[o];
  return sl;
}
// sorts retirés à la main de la page Gemmes, par perso (avec leur lecture, pour pouvoir les remettre)
const HID = () => { const H = cfg.hidSk = cfg.hidSk || {}; return H[cfg.curChar] = H[cfg.curChar] || {}; };
function pin(second, auto, want) {
  if (!lastItem) return; let put = 'gemme';
  const cls = (lastItem.text.match(/^Item Class: (.+)$/m) || [])[1]?.trim() || '';
  if (/Gems?$/.test(cls)) {
    const lines = lastItem.text.split(/\r?\n/);
    const name = (lines.find(l => !/^(Item Class|Rarity):/.test(l) && l.trim()) || 'Gemme').trim();
    cfg.gems[name] = lastItem.text; if (HID()[name]) delete HID()[name];  // relu en jeu : il revient dans la liste
    // setup équipé : le jeu copie la compétence (pas ses supports), avec son nombre d'emplacements
    cfg.setup = cfg.setup || {};
    const old = cfg.setup[name], now = Date.now();
    if (!/Support/i.test(cls) && !/Uncut/i.test(name)) { const sk = (lastItem.text.match(/^Sockets: (.+)$/m) || [])[1] || ''; cfg.setup[name] = { ...(old || {}), sockets: (sk.match(/[A-Z]/g) || []).length, at: now, lv: state.charLevel || 1 }; supFor = { n: name, at: now, first: true }; }
    // supports : lus juste après leur sort, ils lui sont rattachés (le premier relu remplace l'ancienne liste)
    else if (!/Uncut/i.test(name) && supFor && now - supFor.at < 90000 && cfg.setup[supFor.n]) {
      const S = cfg.setup[supFor.n]; if (supFor.first) S.sup = []; supFor.first = false; supFor.at = now;
      if (!S.sup.includes(name)) S.sup.push(name);
    }
  } else {
    let slot = SLOT[cls];
    if (!slot) return;
    if (slot === 'anneau1') {
      const nm = t => (t || '').split(/\r?\n/).filter(l => l && !/^(Item Class|Rarity):/.test(l)).slice(0, 2).join('|');
      const cur = nm(lastItem.text);
      if (second) slot = 'anneau2';
      else if (auto) {
        // même anneau déjà épinglé : on le met à jour ; sinon on remplit le vide, puis on alterne
        if (nm(cfg.items.anneau1) === cur) slot = 'anneau1';
        else if (nm(cfg.items.anneau2) === cur) slot = 'anneau2';
        else if (!cfg.items.anneau1) slot = 'anneau1';
        else if (!cfg.items.anneau2) slot = 'anneau2';
        else slot = cfg.ringNext === 'anneau2' ? 'anneau2' : 'anneau1';
        cfg.ringNext = slot === 'anneau1' ? 'anneau2' : 'anneau1';
      }
    }
    if (MN.hand(slot)) slot = handSlot(cls, second, auto, want); else if (want && /^anneau[12]$/.test(want) && slot.startsWith('anneau')) slot = want;
    cfg.items[slot] = lastItem.text; put = slot;
  }
  lastItem = { ...lastItem, pinned: true, slot: put };
  save(); send();
}

// ---- Lecture du Client.txt ----
let pos = 0;
function parse(lines, S = state) {   // S : un brouillon pendant la relecture du journal, pour ne pas afficher les anciennes zones
  for (const line of lines) {
    let m;
    const tm = line.match(/^(\d{4})\/(\d\d)\/(\d\d) (\d\d:\d\d:\d\d)/); if (!tm) continue; const ts = Date.parse(`${tm[1]}-${tm[2]}-${tm[3]}T${tm[4]}`);   // sans date, une ligne compterait comme « maintenant » et rallongerait la map
    track(line, ts, S);
    if ((m = line.match(/Generating level (\d+) area "([^"]+)"/))) { S.areaLevel = +m[1]; S.areaId = m[2]; }
    else if ((m = line.match(/\] : You have entered (.+?)\.\s*$/))) S.zone = m[1].trim();
    else if ((m = line.match(/\[SCENE\] Set Source \[(.+?)\]/)) && !/^\(null\)$|^\(unknown\)$|^Act \d+$/i.test(m[1])) S.zone = m[1].trim();



  }
}
// Suivi : rythme des niveaux, morts, maps (durée + valeur du loot vérifié avec 3 / Ctrl+D)
let curMap = null;
function track(line, ts, S) {
  let m;
  cfg.maps = cfg.maps || {};

  if ((m = line.match(/Generating level (\d+) area "([^"]+)" with seed (\d+)/))) {
    if (/^Map/.test(m[2])) {
      const k = m[2] + '|' + m[3];
      if (!cfg.maps[k]) { cfg.maps[k] = { id: m[2], name: '', lvl: +m[1], who: state.charName || '', start: ts, last: ts, loot: 0, seen: [] }; dirty = true; }
      curMap = k; S.inMap = true;
    } else S.inMap = false;
  }

  if (S.inMap && curMap && cfg.maps[curMap]) { const r = cfg.maps[curMap]; r.last = Math.max(r.last, ts); if (!r.name && (m = line.match(/\[SCENE\] Set Source \[(.+?)\]/)) && !/^\(/.test(m[1])) r.name = m[1]; }
}
let dirty = false;
setInterval(() => { if (dirty) { dirty = false; const ks = Object.keys(cfg.maps || {}); if (ks.length > 300) ks.sort((a, b) => cfg.maps[a].start - cfg.maps[b].start).slice(0, ks.length - 300).forEach(k => delete cfg.maps[k]); save(); } }, 5000);
function addLoot(text, pr) {
  // un objet vérifié (3 / Ctrl+D) pendant ou juste après une map compte dans son loot
  const r = curMap && cfg.maps[curMap]; if (!r || !pr || pr.kind !== 'ok') return;
  if (Date.now() - r.last > 15 * 60000) return;
  const h = text.length + ':' + text.slice(0, 80); if (r.seen.includes(h)) return;
  r.seen.push(h); r.loot += pr.ex * (pr.stack || 1); dirty = true;
}
// ---- Path of Building 2 sans fenêtre : vrai calcul des dégâts / défenses ----
const POB_DIR = path.join(OV_ROOT, 'pob');
let pobAll = true;   // sorts à comparer en plus du principal
let pob = null, pobBuf = '', pobQ = {}, pobId = 0, pobReady = false, pobLastBuild = '', pobBuilt = false;
// une seule demande à la fois dans le moteur. pobFast : ce qu'on attend à l'écran, dans l'ordre ; pobSlow : calculs longs, seulement quand pobFast est vide
let pobFast = [], pobSlow = [], pobRun = 0, pobBase = null, pobTrial = false, pobGen = 0, pobN = 0, pobQuiet = 0, pobRest = false;
function pobInstall() {
  // les fichiers arrivent en morceaux pob.zip.part00, part01... : on les assemble puis on dézippe une fois
  const root = path.join(OV_ROOT);
  if (fs.existsSync(path.join(POB_DIR, 'luajit.exe'))) return true;
  try {
    const parts = fs.readdirSync(root).filter(f => /^pob\.zip\.part\d+$/.test(f)).sort();
    if (!parts.length) return false;
    const zip = path.join(root, 'pob.zip');
    fs.writeFileSync(zip, Buffer.concat(parts.map(f => fs.readFileSync(path.join(root, f)))));
    require('child_process').execFileSync('powershell.exe', ['-NoProfile', '-Command', `Expand-Archive -LiteralPath '${zip}' -DestinationPath '${POB_DIR}' -Force`], { windowsHide: true });
    fs.unlinkSync(zip); parts.forEach(f => { try { fs.unlinkSync(path.join(root, f)); } catch (e) {} });
    dbg('PoB installé'); return fs.existsSync(path.join(POB_DIR, 'luajit.exe'));
  } catch (e) { dbg('PoB install erreur ' + e.message); return false; }
}
let pobIdle = 0, pobMiss = 0;
// un moteur arrêté ne répondra plus : chaque calcul en attente reçoit une erreur au lieu d'attendre sans fin
function pobDown(p, why) {
  if (pob !== p) return; pobRest = why === 'mémoire'; pob = null; pobBuf = ''; pobReady = false; state.pobOn = false; pobBuilt = false; if (closing) return;
  const W = Object.values(pobQ); pobQ = {}; pobFast = []; pobSlow = []; pobRun = 0; pobBase = null; pobTrial = false; pobGen++; pobN = 0; pobQuiet = 0; pobSupReq = ''; if (W.length) dbg('PoB : ' + W.length + ' calcul(s) abandonné(s), ' + why);
  for (const w of W) try { w.cb({ ok: false, err: 'moteur relancé' }); } catch (e) { dbg('PoB, erreur : ' + e.message); }
  send(); setTimeout(pobStart, Math.min(300000, 5000 * 2 ** pobMiss++));   // s'il n'arrive pas à démarrer, on réessaie de moins en moins souvent
}
// ni prêt ni réponse depuis trop longtemps : on le relance (compté en tours, une mise en veille du PC ne compte pas)
setInterval(() => {
  const W = Object.values(pobQ); if (!pob || closing || pobReady && !W.length) {
    pobIdle = 0;
    // le moteur ne rend pas sa mémoire (jusqu'à 1 Go) : après beaucoup de calculs et 10 min sans demande, on le relance
    if (pob && !closing && pobN > 150 && ++pobQuiet > 120) { dbg('PoB relancé pour libérer sa mémoire, après ' + pobN + ' calculs'); const p = pob; try { p.kill('SIGKILL'); } catch (e) {} pobDown(p, 'mémoire'); }
    return;
  }
  if (++pobIdle * 5 < 90) return;
  pobIdle = 0; dbg('PoB ne répond plus : relancé'); const p = pob; try { p.kill('SIGKILL'); } catch (e) {} pobDown(p, 'sans réponse');
}, 5000);
function pobStart() {
  if (closing || pob || !pobInstall()) return;
  try {
    const me = pob = require('child_process').spawn(path.join(POB_DIR, 'luajit.exe'), [(f => fs.existsSync(f) ? path.relative(path.join(POB_DIR, 'src'), f) : 'pobserver.lua')(path.join(BASE, 'pobserver.lua'))], { cwd: path.join(POB_DIR, 'src'), windowsHide: true, env: { ...process.env, LUA_PATH: '../runtime/lua/?.lua;../runtime/lua/?/init.lua;./?.lua;;' } });
    pobIdle = 0; pob.stdout.setEncoding('utf8');
    pob.stdout.on('data', d => { if (pob !== me) return; pobIdle = 0; pobBuf += d; let i; while ((i = pobBuf.indexOf('\n')) >= 0) { const l = pobBuf.slice(0, i); pobBuf = pobBuf.slice(i + 1); let r; try { r = JSON.parse(l); } catch (e) { continue; } if (r.ready) { dbg('PoB prêt'); pobMiss = 0; pobReady = true; state.pobOn = true; send(); pobLastBuild = ''; continue; } const w = pobQ[r.id]; delete pobQ[r.id]; if (r.id === pobRun) pobRun = 0; try { if (w) w.cb(r); } finally { pobNext(); } } });
    pob.stderr.on('data', d => dbg('PoB: ' + String(d).slice(0, 300)));
    pob.on('exit', c => { dbg('PoB arrêté ' + c); pobDown(me, 'moteur arrêté'); });
    pob.on('error', e => { dbg('PoB erreur ' + e.message); pobDown(me, 'erreur'); });
    pob.stdin.on('error', e => dbg('PoB écriture impossible ' + e.message));   // moteur arrêté pendant un calcul
  } catch (e) { dbg('PoB lancement erreur ' + e.message); pob = null; }
}
function pobCall(req, cb, slow) {
  if (!pob || !pobReady) return cb && cb({ ok: false, err: 'PoB pas prêt' });
  req.id = ++pobId; if (!Object.keys(pobQ).length) pobIdle = 0;
  pobQ[req.id] = { cb: cb || (() => {}), cmd: req.cmd, req, trial: slow === 'essai' }; (slow ? pobSlow : pobFast).push(req.id); pobNext();
}
function pobNext() {
  if (pobRun || !pob || !pobReady) return;
  const L = pobFast.length ? pobFast : pobSlow, w = pobQ[L[0]];
  // un essai de support a changé le perso dans le moteur : on remet le vrai avant tout autre calcul
  if (pobTrial && !(w && (w.trial || /^(build|import)$/.test(w.cmd)))) { pobTrial = false; if (pobBase) { const id = pobRun = ++pobId; pobQ[id] = { cb: () => {}, cmd: 'retour' }; pobWrite({ ...pobBase, id }); return; } }
  if (!w) return;
  pobRun = L.shift(); if (w.cmd === 'build') pobTrial = w.trial; else if (w.cmd === 'import') pobTrial = false;
  pobWrite(w.req);
}
function pobWrite(req) { pobN++; pobQuiet = 0; pob.stdin.write(JSON.stringify(req) + '\n'); }
// le perso change : les calculs longs pas encore faits ne servent plus (ceux du moteur en cours sont ignorés grâce à pobGen)
function pobDrop(only) { const keep = []; for (const id of pobSlow) if (only && !pobQ[id].trial) keep.push(id); else delete pobQ[id]; pobSlow = keep; if (!only) { pobGen++; pobSupReq = ''; } }
// supports : chaque candidat essayé à chaque place, un petit calcul par essai (mêmes règles que « supports » dans pobserver.lua)
let pobSupJob = 0;
function pobSupports(req, cb) {
  const job = ++pobSupJob, gen = pobGen, B = req.build, mi = (req.mainIndex || 1) - 1, g = (B.skills || [])[mi]; pobDrop(true);
  if (!g) return cb({ ok: false, err: 'pas de groupe' });
  const L = g.split('\n').filter(Boolean), sockets = req.sockets ?? L.length - 1, out = [], T = [];
  for (const name of req.cands || []) { if (L.slice(1).some(l => l.startsWith(name))) continue; if (L.length - 1 < sockets) T.push([name, 0]); for (let i = 1; i < L.length; i++) T.push([name, i]); }
  const ask = (lines, f) => pobCall({ ...B, skills: B.skills.map((x, i) => i === mi ? lines.join('\n') : x), cmd: 'build' }, r => { if (job === pobSupJob && gen === pobGen) f(r); }, 'essai');
  const fail = r => { pobSupJob++; pobDrop(true); cb({ ok: false, err: r.err }); };
  let base = 0, left = T.length; const end = () => cb({ ok: true, list: out.sort((a, b) => b.dps - a.dps) });
  ask(L, r => { if (!r.ok) return fail(r); base = (r.base || {}).CombinedDPS || 0; if (!left) end(); });
  for (const [name, i] of T) ask(i ? L.map((l, k) => k === i ? name + ' 1/0  1' : l) : [...L, name + ' 1/0  1'], r => {
    if (!r.ok) return fail(r);
    const dps = base ? (((r.base || {}).CombinedDPS || 0) / base - 1) * 100 : 0, o = out.find(x => x.name === name), rep = i ? (/^(.*?) \d+\//.exec(L[i]) || [])[1] : undefined;
    if (!o) out.push({ name, dps, replace: rep }); else if (dps > o.dps) { o.dps = dps; o.replace = rep; }
    if (!--left) end();
  });
}
const POBSLOT = { 'Bows': ['Weapon 1'], 'Crossbows': ['Weapon 1'], 'Quivers': ['Weapon 2'], 'Helmets': ['Helmet'], 'Body Armours': ['Body Armour'], 'Gloves': ['Gloves'], 'Boots': ['Boots'], 'Rings': ['Ring 1', 'Ring 2'], 'Amulets': ['Amulet'], 'Belts': ['Belt'] };

for (const c of ['Wands','Sceptres','Staves','Quarterstaves','Spears','Flails','Talismans','Daggers','Claws','One Hand Maces','Two Hand Maces','One Hand Swords','Two Hand Swords','One Hand Axes','Two Hand Axes']) POBSLOT[c] = ['Weapon 1'];
for (const c of ['Foci','Shields','Bucklers']) POBSLOT[c] = ['Weapon 2'];
// ---- Diagnostic dégâts : que gagnerais-tu avec un objet rare correct de ton niveau, pièce par pièce (calcul PoB) ----
let craftDB = null;
function loadCraftDB() { if (craftDB) return craftDB; try { const t = fs.readFileSync(path.join(BASE, 'app', 'craftdata.js'), 'utf8'); craftDB = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); } catch (e) { craftDB = { mods: {}, bases: [] }; } return craftDB; }
// dégâts de référence par classe d'arme : meilleure base portable, bons préfixes physiques, vitesse d'attaque
const WFILE = { Bow: 'bow', Crossbow: 'crossbow', Spear: 'spear', Quarterstaff: 'quarterstaff', Flail: 'flail', Talisman: 'talisman', Claw: 'claw', Dagger: 'dagger', 'One Hand Axe': 'axe', 'Two Hand Axe': 'axe', 'One Hand Mace': 'mace', 'Two Hand Mace': 'mace', 'One Hand Sword': 'sword', 'Two Hand Sword': 'sword' };
const wrefC = {};
// attributs demandés par une base (fichiers de Path of Building), et le perso les a-t-il ?
const reqOf = b => { const r = (/req = \{([^}]*)\}/.exec(b) || [])[1] || '', g = k => +((new RegExp('\\b' + k + ' = (\\d+)').exec(r) || [])[1] || 0); return { S: g('str'), D: g('dex'), I: g('int') }; };
const canWear = (r, a) => !a || ['S', 'D', 'I'].every(k => (r[k] || 0) <= (a[k] || 0));
function weaponRef(cls, lvl) {
  const lv = lvl || state.charLevel || 1, at = lvl ? null : attrFor('arme'), c0 = cls === 'Quarterstaves' ? 'Quarterstaff' : String(cls || '').replace(/s$/, ''), c = lv + '|' + (at ? at.S + ',' + at.D + ',' + at.I : '') + '|' + c0; if (!WFILE[c0]) return 0;
  if (wrefC[c] != null) return wrefC[c]; wrefC[c] = 0;
  try {
    const t = fs.readFileSync(path.join(OV_ROOT, 'pob', 'src', 'Data', 'Bases', WFILE[c0] + '.lua'), 'utf8'), DB = loadCraftDB(); let best = null;
    for (const b of t.split('itemBases[').slice(1)) { if (!b.includes(`type = "${c0}"`) || !canWear(reqOf(b), at)) continue; const g = re => +((b.match(re) || [])[1] || 0), n = (b.match(/name = "([^"]+)"/) || b.match(/^"([^"]+)"/) || [])[1]; if (!n || /Rune(forged|mastered)/.test(n) || !DB.bases.some(x => x.n === n) || g(/level = (\d+)/) > lv) continue; const d = (g(/PhysicalMin = (\d+)/) + g(/PhysicalMax = (\d+)/)) / 2 * (g(/AttackRateBase = ([\d.]+)/) || 1); if (d && (!best || d > best.d)) best = { n, d }; }
    const B = best && DB.bases.find(x => x.n === best.n); if (!B) return 0;
    const top = re => { let v = 0; for (const m of Object.values(DB.mods)) { if (m.l > lv + 1) continue; const q = re.exec(m.x); if (!q) continue; let w = 0; for (const [k, z] of m.w) if (B.tg.includes(k)) { w = z; break; } if (w) v = Math.max(v, +q[1]); } return v; };
    wrefC[c] = best.d * (1 + top(/^\(\d+-(\d+)\)% increased Physical Damage$/) / 100) * (1 + top(/^\(\d+-(\d+)\)% increased Attack Speed$/) / 100) * 1.25;
  } catch (e) {}
  return wrefC[c];
}
const wrefs = () => { const o = {}; for (const t of [cfg.items && cfg.items.arme, lastItem && lastItem.text]) { const c = ((t || '').match(/^Item Class: (.+)$/m) || [])[1]; if (c) o[c.trim()] = weaponRef(c.trim()); } return o; };
function weaponBases(cls) { try { const t = fs.readFileSync(path.join(OV_ROOT, 'pob', 'src', 'Data', 'Bases', WFILE[cls] + '.lua'), 'utf8'); const out = []; for (const b of t.split('itemBases[').slice(1)) { if (!b.includes(`type = "${cls}"`)) continue; const n = (b.match(/name = "([^"]+)"/) || [])[1], mn = +((b.match(/PhysicalMin = (\d+)/) || [])[1] || 0), mx = +((b.match(/PhysicalMax = (\d+)/) || [])[1] || 0), r = +((b.match(/AttackRateBase = ([\d.]+)/) || [])[1] || 1), lv = +((b.match(/req = \{[^}]*level = (\d+)/) || [])[1] || 0); if (n && mx && !/Runeforged/.test(n) && canWear(reqOf(b), attrFor('arme'))) out.push({ n, dps: (mn + mx) / 2 * r, lv }); } return out; } catch (e) { return []; } }
const ONE = c => ({ Quarterstaves: 'Quarterstaff', Staves: 'Staff', Foci: 'Focus' }[c] || String(c || '').replace(/s$/, ''));
// pièces d'exemple du diagnostic, d'après le profil : attaques ou sorts (les sbires ne se calculent pas pièce par pièce)
function diagDefs(p) {
  const EL = { p: 'Physical', f: 'Fire', c: 'Cold', l: 'Lightning', x: 'Chaos' }, own = [...(p.el || '')].filter(x => x !== 'x'), flats = [...new Set([...own, ...'clpf'])], D = {}, lvl = p.proj ? [/level of all projectile/i] : p.melee ? [/level of all melee/i] : [];
  if (p.kind === 'a') {
    const R = flats.map(x => new RegExp(EL[x] + ' damage to Attacks', 'i'));
    if (WFILE[ONE(p.arme)]) D.arme = { cls: p.arme, c: ONE(p.arme), P: [/increased Physical Damage$/i, /^Adds .* Physical Damage$/i, /^Adds .* (Cold|Lightning|Fire) Damage$/i], S: [/increased Attack Speed/i, /Critical (Hit )?Chance/i] };
    // arme dans la main secondaire : pas si l'arme portée prend les deux mains
    const main = MN.clsOf((cfg.items || {}).arme); if (WFILE[ONE(p.off)] && MN.fits(main, p.off, (treeN() || {}).gb)) D.carquois = { ...D.arme, cls: p.off, c: ONE(p.off), P: [/increased Physical Damage$/i, /^Adds .* Physical Damage$/i, /^Adds .* (Cold|Lightning|Fire) Damage$/i], S: [/increased Attack Speed/i, /Critical (Hit )?Chance/i], w: 1 };
    if (p.off === 'Quivers') D.carquois = { cls: 'Quivers', c: 'Quiver', P: R, S: [/level of all projectile/i, /increased Attack Speed/i, /Critical/i] };
    D.gants = { cls: 'Gloves', c: 'Gloves', tag: 1, P: R, S: [/increased Attack Speed/i, /Critical/i] };
    D.anneau1 = { cls: 'Rings', c: 'Ring', P: [...R.slice(0, 2), ...own.map(x => new RegExp('increased ' + EL[x] + ' Damage', 'i'))], S: [/increased Attack Speed/i, /Critical/i, /Dexterity/i] };
    D.amulette = { cls: 'Amulets', c: 'Amulet', P: [/increased (Elemental|Projectile) Damage/i], S: [...lvl, /Critical/i, /Dexterity/i] };
  } else if (p.kind === 's') {
    const LV = [...own, ...(/x/.test(p.el) ? ['x'] : [])].map(x => new RegExp('Level of all ' + EL[x] + ' Spell', 'i')), sp = { spell: 1, P: [/more Spell Damage$/i], S: [/Level of all Spell Skills/i, ...LV, /increased Cast Speed/i] };
    if (/^(Wands|Staves)$/.test(p.arme)) D.arme = { cls: p.arme, c: ONE(p.arme), ...sp, no: own.map(x => 'no_' + EL[x].toLowerCase() + '_spell_mods') };
    if (p.off === 'Foci') D.carquois = { cls: 'Foci', c: 'Focus', ...sp };
    D.anneau1 = { cls: 'Rings', c: 'Ring', spell: 1, P: [...(p.el || '')].map(x => new RegExp('increased ' + EL[x] + ' Damage', 'i')), S: [/increased Cast Speed/i] };
    D.amulette = { cls: 'Amulets', c: 'Amulet', spell: 1, P: [/increased Spell Damage/i], S: [/Level of all Spell/i, /increased Cast Speed/i] };
  }
  return D;
}
const midVal = x => x.replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, (m, a, b) => { const v = (+a + +b) / 2; return String(/\./.test(a + b) ? Math.round(v * 10) / 10 : Math.round(v)); });
function diagItem(slot, lv, DF) {
  const D = DF[slot], DB = loadCraftDB();
  let base;
  if (D.tag) { const at = attrFor(slot) || {}, k = Object.keys(at).sort((a, b) => at[b] - at[a])[0]; D.tag = { S: 'str_armour', D: 'dex_armour', I: 'int_armour' }[k] || 'dex_armour'; }
  if ((slot === 'arme' || D.w) && !D.spell) { const st = lv < 55 ? 'camp' : cfg.stage || 'camp'; const all = weaponBases(D.c); const B = (st !== 'camp' && all.filter(b => /Obliterator|Warmonger/.test(b.n) && b.lv <= lv).sort((a, c) => c.dps - a.dps)[0]) || all.filter(b => b.lv <= lv).sort((a, c) => c.dps - a.dps)[0]; base = B && DB.bases.find(x => x.n === B.n); }
  else base = DB.bases.filter(b => b.c === D.c && (b.r || 0) <= lv && !/^Rune(forged|mastered)/.test(b.n) && (!D.tag || b.tg.includes(D.tag)) && !(D.no || []).some(x => b.tg.includes(x))).sort((a, c) => (c.r || 0) - (a.r || 0))[0];
  if (!base) return null;
  const wOf = m => { for (const [k, v] of m.w) if (base.tg.includes(k)) return v; return 0; };
  const pick = (side, res, max) => { const out = [], seen = new Set(); for (const re of res) { const C = Object.values(DB.mods).filter(m => m.t === side && m.l <= lv && !seen.has(m.g) && re.test(m.x) && !(D.spell ? /Minion|Allies|Totem/i : /Minion|Spell|Allies|Totem/i).test(m.x) && wOf(m)).sort((a, c) => c.l - a.l); if (!C.length) continue; const grp = C[0].g, T = C.filter(m => m.g === grp); const m = T[2] || T[1] || T[0]; seen.add(grp); out.push(midVal(m.x)); if (out.length >= max) break; } return out; };
  const mods = [...pick('P', D.P, 2), ...pick('S', D.S, 1)];   // un bon rare trouvable, pas un objet parfait
  const text = `Item Class: ${D.cls}\nRarity: Rare\nDiagnostic\n${base.n}\n--------\nItem Level: ${lv}\n--------\n${mods.join('\n')}\n`;
  return { slot, base: base.n, mods, text };
}
ipcMain.on('set-stage', (e, st) => { cfg.stage = ['camp', 'maps', 'end'].includes(st) ? st : 'camp'; save(); state.diag = null; dbg('étape du build : ' + cfg.stage); send(); });
const ALLYL = /minion|allies|companion|strength|dexterity|intelligence/, SQL = /strength|dexterity|intelligence|damage|attack speed|critical|level of all/;
async function diagAlly(pr) {
  const lv = state.charLevel || 1, gen = buildGen, out = [], DB = loadCraftDB(), sq = !!pr.sq, sp = sqProf(pr);
  state.diag = { busy: true, lv }; send();
  const jobs = [...(sq ? ['sq_arme', 'sq_gants', 'sq_casque', 'sq_torse', 'sq_bottes'] : []), 'amulette', 'gants', 'casque', 'torse', 'bottes', 'ceinture', 'anneau1', 'anneau2', ...(sq || !pr.arme ? [] : ['arme'])];
  for (const slot of jobs) {
    const s0 = sqOf(slot), P = isSq(slot) ? sp : pr, l = Math.max(1, lv - (isSq(slot) ? 1 : 0)); let text = '', base = '', mods = [];
    if (isSq(slot) && s0 === 'arme') { const d = P.arme && diagItem('arme', l, diagDefs(P)); if (!d) continue; ({ text, base, mods } = d); }
    else {
      const F = MX.lignes(s0, P, l, DB, {}, isSq(slot) ? SQL : ALLYL); if (!F || !F.L.length) continue;
      const Z = await askPob(slot, F.text('')); if (!Z) continue;
      const R = await Promise.all(F.L.map(x => askPob(slot, F.text(x.line)))), G = F.L.map((x, i) => ({ ...x, g: R[i] ? R[i].dps - Z.dps : 0 })).filter(x => x.g > 0.3).sort((a, b) => b.g - a.g);
      const pick = (k, n) => G.filter(x => x.side === k).filter((x, i, A) => A.findIndex(y => y.grp === x.grp) === i).slice(0, n).map(x => x.line);
      mods = [...pick('P', 2), ...pick('S', 1)]; if (!mods.length) continue; base = F.base; text = F.text(mods.join('\n'));
    }
    const r = await askPob(slot, text); if (gen !== buildGen) return; if (r) out.push({ slot, base, mods, dps: r.dps, ehp: r.ehp, cur: !!wornOf(slot) });
  }
  if (gen !== buildGen) return;
  out.sort((a, c) => c.dps - a.dps); state.diag = { lv, at: Date.now(), ally: 1, list: out, dps: ((state.pob || {}).base || {}).CombinedDPS || 0 }; dbg('diag allié ' + out.map(x => x.slot + ' ' + x.dps.toFixed(0) + '%').join(', ')); send();
}
ipcMain.on('diag', (e, pr) => {
  if (pobBuilt && pr && (pr.sq || pr.kind === 'm') && (state.pob || {}).ally > 0) { profOf(pr); diagAlly(pr).catch(x => { dbg('diag allié erreur ' + x.message); state.diag = { err: 'Le calcul n\'a pas abouti, réessaie.' }; send(); }); return; }
  const lv = state.charLevel || 1, DF = diagDefs(profOf(pr));
  if (!pobBuilt) { state.diag = { err: 'PoB pas encore prêt, réessaie dans quelques secondes.' }; send(); return; }
  const list = Object.keys(DF).map(sl => diagItem(sl, lv, DF)).filter(d => d && d.mods.length); if (!list.length) { state.diag = { lv, at: Date.now(), list: [] }; send(); return; }
  state.diag = { busy: true, lv }; send();
  const gen = buildGen, out = []; let n = list.length;
  for (const d of list) cmpPob(d.slot, d.text, r => {
    if (r.ok) { const b = r.base || {}, nw = r.new || {}; out.push({ ...d, text: undefined, dps: b.CombinedDPS ? (nw.CombinedDPS / b.CombinedDPS - 1) * 100 : 0, ehp: b.TotalEHP ? (nw.TotalEHP / b.TotalEHP - 1) * 100 : 0, cur: !!cfg.items[d.slot] }); }
    else dbg('diag erreur ' + d.slot + ' ' + r.err);
    if (--n === 0 && gen === buildGen) { out.sort((a, c) => c.dps - a.dps); state.diag = { lv, at: Date.now(), list: out, dps: (state.pob && state.pob.base && state.pob.base.CombinedDPS) || 0 }; dbg('diag ' + out.map(x => x.slot + ' ' + x.dps.toFixed(0) + '%').join(', ')); send(); }
  });
});
setInterval(() => { const f = path.join(OV_ROOT, 'test-diag.txt'); if (fs.existsSync(f)) { try { fs.unlinkSync(f); } catch (e) {} dbg('TEST diag'); ipcMain.emit('diag', {}); } }, 2000);
let pobGuide = [], pobSupReq = '';
ipcMain.on('pob-guide', (e, g) => { pobGuide = g || []; });
// la fenêtre de l'autre mode garde d'anciennes données : ses demandes feraient recalculer le moteur en boucle
const fromActive = e => !!win && !win.isDestroyed() && e.sender === win.webContents;
ipcMain.on('pob-supports', (e, req) => {
  if (!fromActive(e)) return;
  const k = JSON.stringify(req); if (k === pobSupReq || !pobBuilt) return; pobSupReq = k;
  req.build.cmd = 'build'; req.build.level = state.charLevel || 1; req.build.passives = state.passives || [];
  req.build.class = state.charClass && state.charClass !== 'Ranger' ? state.charClass : ((state.passives || []).some(p => /^Ascendancy/i.test(p)) ? 'Deadeye' : 'Ranger');
  pobSupports(req, r => { state.pobSup = r.ok ? { list: r.list, skill: req.skill, at: Date.now() } : null; if (!r.ok) dbg('PoB supports erreur ' + r.err); send(); });
});
ipcMain.on('pob-build', (e, req) => {
  if (!fromActive(e)) return;
  req.cmd = 'build'; req.level = state.charLevel || 1; req.passives = state.passives || [];
  req.class = state.charClass && state.charClass !== 'Ranger' ? state.charClass : ((state.passives || []).some(p => /^Ascendancy/i.test(p)) ? 'Deadeye' : 'Ranger');
  if (pobRest && !pobReady) return;   // relance voulue : on garde les dernières valeurs à l'écran, le calcul est redemandé dès qu'il est prêt
  const key = JSON.stringify(req); if (key === pobLastBuild && (pobBuilt || !pobReady && state.pob && !state.pob.ok || Object.values(pobQ).some(w => w.cmd === 'build' && !w.trial))) return;   // moteur pas prêt : on le redemande quand il l'est
  pobDrop(); const gen = pobGen; pobBase = { ...req }; pobLastBuild = key; pobAll = Array.isArray(req.cmp) ? req.cmp : true; const who = cfg.curChar;
  dbg('calcul demandé · préférés : ' + (req.prefs || []).join(', ') + ' · pièces : ' + Object.keys(req.items || {}).join(', ') + ' · sorts : ' + (req.skills || []).map(g => g.replace(/\s+1(?=\n|$)/g, '').replace(/\n/g, ' + ')).join(' | ') + ' · lus : ' + Object.entries(cfg.gems || {}).map(([n, t]) => n + ' [' + ((String(t).match(/^Level: .*$/m) || [])[0] || '?') + ']').join(', '));
  pobCall(req, r => { dbg('PoB build ' + (r.ok ? 'ok ' + (r.main || 'sans sort') + ' DPS=' + Math.round((r.base || {}).CombinedDPS || 0) + ' vie=' + (r.base || {}).Life + ' nœuds manquants=' + (r.missing || []).length + (r.squire ? ' Squire ' + (r.squire.skills || []).map(x => x.n.slice(9) + '=' + Math.round(x.dps)).join(' ') : r.ally ? ' (allié)' : '') : 'ERREUR ' + r.err)); pobBuilt = !!r.ok; if (r.ok && r.base) { r.base.WS = r.set || 1; const N = ND.read(r.tree); if (N) r.base.N = N; } if (r.ok && who === cfg.curChar) snapPob(r.base, r.main && (req.sk || []).some(x => x.n === r.main && x.est) ? r.main + ' (supposé)' : r.main); if (who !== cfg.curChar) return; state.pob = { ok: r.ok, base: r.base, err: r.err, main: r.main, ally: r.ally || 0, squire: r.squire || null, allyLost: r.allyLost || [], sqEst: !!req.sqEst, boss: req.boss || '', all: r.all || [], sk: req.sk || [], at: Date.now(), missing: (r.missing || []).length }; send(); if (lastItem && lastItem.compare) pobCompare(); if (r.ok && gen === pobGen) pobCall({ cmd: 'nodes', guide: pobGuide }, n => { if (gen !== pobGen) return; state.pobNodes = n.ok ? n : null; send(); }, true); });
});

// ---- un jeu de données par personnage (stuff, gemmes, quêtes cochées, étape) ----
const CHAR_KEYS = ['items', 'gems', 'setup', 'done', 'stage', 'baseAttr', 'squire'];
// perso dont le nom finit par « iceshot » = Ice Shot Deadeye
function guessBuild(name) { cfg.charBuild = cfg.charBuild || {}; if (cfg.charBuild[name] === undefined && /iceshot$/i.test(name || '')) { cfg.charBuild[name] = 'iceshot'; save(); dbg('build reconnu : ' + name + ' = iceshot'); } return cfg.charBuild[name]; }
function charSwitch(name, cls) {
  cfg.chars = cfg.chars || {}; cfg.charBuild = cfg.charBuild || {};
  if (!cfg.curChar) { cfg.curChar = name; guessBuild(name); }
  else if (cfg.curChar === NEWC && !cfg.chars[name]) { // le perso neuf a enfin un nom : il garde ce qui a été noté
    cfg.curChar = name; if (cfg.charBuild[NEWC] !== undefined) cfg.charBuild[name] = cfg.charBuild[NEWC]; delete cfg.charBuild[NEWC]; delete cfg.chars[NEWC]; guessBuild(name);
  }
  else {
    const old = {}; CHAR_KEYS.forEach(k => { old[k] = cfg[k]; }); cfg.chars[cfg.curChar] = old;
    if (cfg.curChar === NEWC) { delete cfg.chars[NEWC]; delete cfg.charBuild[NEWC]; }
    const c = cfg.chars[name] || {};
    cfg.items = c.items || {}; cfg.gems = c.gems || {}; cfg.setup = c.setup || {}; cfg.done = c.done || {}; cfg.stage = c.stage || 'camp'; cfg.baseAttr = c.baseAttr; cfg.squire = c.squire || {};
    cfg.curChar = name; lastItem = null; state.wset = 1; state.sync = null; syncWait = null; buildReset(); state.pob = null; state.pobNodes = null; state.pobSup = null; pobLastBuild = ''; pobBuilt = false; pobDrop();
  }
  if (cfg.charBuild[name] === undefined) state.newChar = { name, cls }; else state.newChar = null;
  save(); dbg('perso actif : ' + name + ' (' + cls + ') build=' + (cfg.charBuild[name] ?? '?'));
}
ipcMain.on('set-build', (e, name, id) => { cfg.charBuild = cfg.charBuild || {}; const who = name || cfg.curChar; if (who === cfg.curChar && cfg.charBuild[who] !== id) buildReset(); cfg.charBuild[who] = id; state.newChar = null; save(); dbg('build choisi : ' + id); send(); });
// ---- builds ajoutés par la personne : elle télécharge le fichier du guide, l'overlay le lit et le range dans %APPDATA% ----
const BST = new BF.Store(path.join(app.getPath('userData'), 'builds'));
// ce que le build demande de poser dans le dossier du jeu (Build Planner, filtre) : poser.js n'écrit que nos propres fichiers
let pzr = null; const PZ = () => pzr = pzr || new (require(path.join(BASE, 'poser.js')).Poser)({ dir: path.join(app.getPath('documents'), 'My Games', 'Path of Exile 2'), live: BASE, mem: () => cfg.posed = cfg.posed || {}, bases: () => loadCraftDB().bases || [], dbg }), lastSpec = {};
// filtre de loot : couleurs, prix, légende, rappel de rechargement (filtre.js)
const FI = require(path.join(BASE, 'filtre.js')); let flt = null, fltCur = '';
const FL = () => flt = flt || new FI.Filtre({ cfg: () => cfg, pz: PZ, file: path.join(app.getPath('userData'), 'filtre-prix.json'), league: LEAGUE, cur: () => fltCur, save, dbg, out: m => { for (const w of [gameWin, appWin]) if (w && !w.isDestroyed()) w.webContents.send('filtre', m); } });
ipcMain.on('filtre', (e, a, v) => { try { if (a === 'cur') { if (!fromActive(e)) return; fltCur = String(v || '').slice(0, 90); return FL().send(); }
  if (a === 'std' && lastSpec[v]) { const o = PZ().mem()[v]; if (o) o.key = ''; if (FL().apply(lastSpec[v], cfg.filtBase, 'build')) { save(); bsend({}); } return FL().send(); }   // nouvel essai après un échec, ou fichier effacé
  FL().on(a, v); if (a === 'std') bsend({}); } catch (err) { dbg('filtre : ' + err.message); } });
// le jeu relit son filtre à chaque lancement : son journal le dit
function filtStart(text) { const i = text.lastIndexOf('LOG FILE OPENING'); if (i < 0) return; const m = /(\d{4})\/(\d\d)\/(\d\d) (\d\d):(\d\d):(\d\d)[^\n]*$/.exec(text.slice(Math.max(0, i - 80), i)); if (m) fltStart = +new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]); }
let fltStart = 0; setInterval(() => { if (closing || !fltCur) return; try { const f = (PZ().mem()[fltCur] || {}).filt; if (f && f.lu !== f.h && fltStart > (f.at || 0) && FL().ini().sel === f.f) return FL().loaded(); FL().check(); } catch (e) {} }, 15000);
const bview = () => { try { return { posed: PZ().view(), fact: PZ().active(), fbase: cfg.filtBase || '', roles: cfg.gRole || {}, fstd: cfg.filtStd || {} }; } catch (e) { dbg('état des fichiers posés : ' + e.message); return {}; } };
const bsend = m => { const P = { list: BST.list(), ...bview(), ...m }; for (const w of [gameWin, appWin, peek]) if (w && !w.isDestroyed()) w.webContents.send('builds', w === win ? P : { list: P.list, posed: P.posed, fact: P.fact, fbase: P.fbase, roles: P.roles, fstd: P.fstd }); };
let bWait = null;
const bDirs = () => [app.getPath('downloads'), path.join(app.getPath('documents'), 'My Games', 'Path of Exile 2', 'BuildPlanner')];
function bStop() { if (bWait) { clearInterval(bWait.t); bWait = null; } }
function bAdd(file, loud) {
  let E = null; try { E = BF.read(file); } catch (e) { dbg('build illisible : ' + e.message); }
  if (!E) { if (loud) bsend({ st: 'bad' }); return false; }
  try { BST.add(E); } catch (e) { dbg('build non enregistré : ' + e.message); bsend({ st: 'bad' }); return true; }
  bStop(); dbg('build ajouté : ' + E.id + ' (' + E.files.length + ' variante(s))'); bsend({ st: 'ok', id: E.id }); if (appMode && appWin && !appWin.isDestroyed()) { if (appWin.isMinimized()) appWin.restore(); appWin.show(); } return true;
}
ipcMain.on('builds', async (e, a, v) => {
  if (a === 'list') return bsend({});
  if (a === 'open') {
    const u = BF.mobaLink(v); if (!u) return bsend({ st: 'badlink' });
    bStop(); const seen = {}, since = Date.now() - 2000, W = bWait = { t: setInterval(() => { if (Date.now() - since > 20 * 60000) { bStop(); return bsend({ st: 'late' }); } for (const f of BF.fresh(bDirs(), since, seen)) if (bWait === W && !(/BuildPlanner$/.test(path.dirname(f)) && PZ().ours(path.basename(f))) && bAdd(f)) return; }, 1500) };
    shell.openExternal(u); return bsend({ st: 'wait' });
  }
  if (a === 'pick') { const r = await dialog.showOpenDialog(win, { title: 'Fichier du build', defaultPath: app.getPath('downloads'), filters: [{ name: 'Build Path of Exile 2', extensions: ['build', 'zip'] }], properties: ['openFile'] }); if (!r.canceled && r.filePaths[0]) bAdd(r.filePaths[0], true); return; }
  if (a === 'apply' || a === 'redo' || a === 'base') {
    if (a === 'apply' && !fromActive(e)) return;
    if (a === 'apply') lastSpec[v && v.id] = v; else if (a === 'base') cfg.filtBase = v && v.mode === 'ns' ? 'ns' : ''; const D = a === 'apply' ? v : lastSpec[v && v.id]; if (!D) return;
    try { if (a !== 'apply') { const o = PZ().mem()[D.id]; if (o) { o.key = ''; if (o.filt) o.filt.mode = 'ns'; } } if (a === 'apply') fltCur = D.id; if (FL().apply(D, cfg.filtBase, 'build')) { save(); bsend({}); } FL().send(); } catch (e) { dbg('build non posé : ' + e.message); } return;
  }
  if (a === 'role') { const id = String(v && v.id || ''), n = String(v && v.n || '').slice(0, 60), r = v && v.role === 'boss' ? 'boss' : 'main'; if (!/^g-[a-z0-9.-]+$/.test(id)) return; const R = cfg.gRole = cfg.gRole || {}; R[id] = { ...(R[id] || {}) }; if (n) R[id][r] = n; else delete R[id][r]; for (const k in cfg.setup || {}) delete cfg.setup[k][r]; buildReset(); save(); bsend({}); return send(); }
  // étape d'un guide découpé (Act 1, Act 2…) choisie à la main ; i = -1 : suivre de nouveau la progression
  if (a === 'stage') { const id = String(v && v.id || ''), i = +(v && v.i), n = cfg.curChar; if (!n || (cfg.charBuild || {})[n] !== id || !/^g-[a-z0-9.-]+$/.test(id) || !(i >= -1 && i < 60)) return; const T = cfg.gStep = cfg.gStep || {}; if (i < 0) delete T[weapKey(n)]; else T[weapKey(n)] = { i, at: Math.max(0, +v.at || 0) }; buildReset(); save(); dbg('étape du build : ' + (i < 0 ? 'automatique' : i + 1)); return send(); }
  // guide autrefois suivi acte par acte : les persos passent sur la fiche réunie, avec leurs choix
  if (a === 'move') { const f = String(v && v.from || ''), t = String(v && v.to || ''); if (!fromActive(e) || !/^g-[a-z0-9.-]+$/.test(t) || !f.startsWith(t + '.v-')) return; cfg.charBuild = cfg.charBuild || {}; cfg.weap = cfg.weap || {};
    for (const n in cfg.charBuild) if (cfg.charBuild[n] === f) { const w = cfg.weap[n + '|' + f]; if (w && !cfg.weap[n + '|' + t]) cfg.weap[n + '|' + t] = w; cfg.charBuild[n] = t; if (n === cfg.curChar) buildReset(); }
    const R = cfg.gRole || {}; if (R[f] && !R[t]) R[t] = R[f]; save(); dbg('build réuni : ' + f + ' → ' + t); bsend({}); return send(); }
  if (a === 'pob') {      // le code déjà copié, sauf si c'est celui du perso ; sinon on attend le prochain
    let t = ''; try { t = clipboard.readText(); } catch (x) {} const x = PC.decode(t); if (x && (v === 'again' || codeId(x) !== cfg.lastCode)) return goalFrom(x);
    bStop(); const W = goalWait = Date.now() + 10 * 60000; setTimeout(() => { if (goalWait === W) { goalWait = 0; bsend({ st: 'latepob' }); } }, W - Date.now()); return bsend({ st: x ? 'pobsame' : 'pobwait' });
  }
  if (a === 'stop') { goalWait = 0; bStop(); return bsend({ st: '' }); }
  if (a === 'del') { const id = String(v || ''); BST.del(id); for (const o of [cfg.charBuild || {}]) for (const n in o) if (o[n] === id || String(o[n]).startsWith(id + '.')) { o[n] = 'none'; if (n === cfg.curChar) buildReset(); } save(); bsend({ st: '' }); send(); }
});
// ---- fiche instantanée : Alt en jeu → copie de l'objet survolé → bulle à côté de la souris ----
let peek = null, peekTimer = null, altOther = false, clipBefore = null, peekHover = false, peekHideT = null;
// la page mesure la carte, puis la bulle se montre à sa vraie taille (calcul de la place : bulle.js)
let peekMode = 'peek', peekH = { k: '', h: 420 }, peekWant = null, peekPos = null, drag = null;
const PW = { peek: 380, cmp: 620 }, peekKey = () => lastItem ? lastItem.at + (peekMode === 'cmp' ? 'c' : '') : '';
function peekOpen(mode) {
  if (!peek || peek.isDestroyed()) return;
  dragEnd(); clearTimeout(peekHideT); peekMode = mode; const k = peekKey(), p = screen.getCursorScreenPoint();
  clearTimeout(peekWant && peekWant.t); peekWant = { k, p, t: setTimeout(() => peekPut(k), 250) };   // la page tarde : on montre quand même
  if (peekH.k === k) peekPut(k);
}
function peekPlace(p) {
  const D = screen.getDisplayNearestPoint(p), wa = D.workArea, w = PW[peekMode], h = peekH.h;
  let r, side = 't', K = peekMode === 'cmp' ? cfg.cmpAt : cfg.peekFix ? cfg.peekAt || PL.DEF : null;
  if (K) { r = PL.fixed(K, wa, w, h); side = K.side; if (peekMode === 'peek' && PL.inside(r, p, 10)) K = null; }   // jamais sous la souris, sinon elle cache l'objet
  if (!K) { side = 't'; r = peekMode === 'cmp' ? PL.fixed({ fx: 0.5, side, fy: 0.12 }, wa, w, h) : PL.auto(p, D.bounds, wa, w, h); }
  peekPos = { r, side, wa, p }; peek.setBounds(r);
}
function peekPut(k) {
  if (!peekWant || peekWant.k !== k) return; const p = peekWant.p; clearTimeout(peekWant.t); peekWant = null;
  if (!peek || peek.isDestroyed() || peekMode === 'peek' && !altDown) return;
  peekPlace(p); peek.setIgnoreMouseEvents(true, { forward: true }); peekHover = false; peek.showInactive(); peek.setAlwaysOnTop(true, 'screen-saver');
}
function peekShow() { peekOpen('peek'); }
function cmpShow() { if (lastItem) lastItem = { ...lastItem, cmpPop: true }; peekOpen('cmp'); send(); }
function peekHide(force) { clearTimeout(peekHideT); if (!peek || peek.isDestroyed()) return; if (!force && peekHover) return; dragEnd(); clearTimeout(peekWant && peekWant.t); peekWant = null; peek.hide(); }
// glisser la bulle par son titre : elle suit la souris, et sa place est gardée
function dragEnd() {
  if (!drag) return; clearInterval(drag.t); const moved = drag.moved; drag = null; if (!moved || !peekPos) return;
  const k = PL.keep(peekPos.r, peekPos.wa); peekPos.side = k.side;
  if (peekMode === 'cmp') cfg.cmpAt = k; else { cfg.peekAt = k; cfg.peekFix = true; }
  save(); send(); dbg('bulle déplacée : ' + JSON.stringify(k));
}
ipcMain.on('peek-drag', (e, on) => {
  if (!on) return dragEnd(); if (drag || !peek || peek.isDestroyed() || !peek.isVisible() || !peekPos) return;
  const c = screen.getCursorScreenPoint(), dx = c.x - peekPos.r.x, dy = c.y - peekPos.r.y;
  drag = { moved: false, t: setInterval(() => {
    if (!peek || peek.isDestroyed()) return dragEnd(); const q = screen.getCursorScreenPoint(); if (!drag.moved && Math.hypot(q.x - c.x, q.y - c.y) < 4) return;
    drag.moved = true; const wa = screen.getDisplayNearestPoint(q).workArea, r = PL.fit({ ...peekPos.r, x: q.x - dx, y: q.y - dy }, wa);
    if (r.x !== peekPos.r.x || r.y !== peekPos.r.y) { peekPos = { ...peekPos, r, wa }; peek.setBounds(r); } }, 16) };
});
// réglages F8 : près de la souris, place fixe, ou tout remettre comme à l'origine
ipcMain.on('peek-set', (e, m) => { cfg.peekFix = m === 'fixed'; if (m === 'reset') { delete cfg.peekAt; delete cfg.cmpAt; } save(); send(); });
ipcMain.on('peek-size', (e, h, k) => {
  h = Math.ceil(+h || 0) + 4; if (h < 40) return; peekH = { k, h };
  if (peekWant) return peekPut(k);
  if (!peek || peek.isDestroyed() || !peek.isVisible() || !peekPos || k !== peekKey()) return;
  peekPos.r = PL.grow(peekPos.r, h, peekPos.side, peekPos.wa); peek.setBounds(peekPos.r);
});
ipcMain.on('peek-hover', (e, on) => { peekHover = !!on; if (peek && !peek.isDestroyed()) peek.setIgnoreMouseEvents(!on, { forward: true }); });
ipcMain.on('peek-act', (e, a, arg) => {
  if (!lastItem) return;
  if (a === 'equip' || a === 'equip2') { if (a === 'equip') pin(false, true, cfg.items && typeof arg === 'string' && TPOB[arg] ? arg : undefined); else pin(true); if (peekMode === 'cmp') setTimeout(() => peekHide(true), 1200); }
  else if (a === 'compare') { lastItem = { ...lastItem, compare: true }; send(); pobCompare(); cmpShow(); }
  else if (a === 'squire') ipcMain.emit('squire', {}, 'wear');
  else if (a === 'price') tradeFor(lastItem);
  else if (a === 'market') openMarket(lastItem);
  else if (a === 'craft') craftGo();
  else if (a === 'auto') { if (peekMode === 'cmp') delete cfg.cmpAt; else cfg.peekFix = false; save(); if (peekPos) peekPlace(peekPos.p); send(); }
  else if (a === 'url' && /^https:\/\/(poe2db\.tw|www\.poe2wiki\.net|poe2wiki\.net|www\.pathofexile\.com)\//.test(String(arg))) shell.openExternal(String(arg));
  else if (a === 'close') peekHide(true);
});
const PSL = Object.fromEntries(Object.entries(TPOB).map(([a, b]) => [b, a]));
function pobCompare() {
  if (!lastItem || !pobBuilt) return;
  const cls = (lastItem.text.match(/^Item Class: (.+)$/m) || [])[1]?.trim() || ''; let slots = POBSLOT[cls]; if (!slots) return;
  if (MN.hand(SLOT[cls])) slots = MN.slots(cfg.items, cls, wset(), (treeN() || {}).gb).map(k => TPOB[k]);   // deux armes, ou un deuxième set : on compare avec chacune
  const it = lastItem, out = [], L = slots.map(s => [s, '']);
  if ((state.pob || {}).squire && SQCLS.test(cls)) L.push([POBSLOT[cls][0], 'SQ ']);
  if (L.some(x => x[1]) && POBSLOT[cls][0] === 'Weapon 1' && !TWOH.test(cls) && /^Item Class: (?!Shields|Bucklers)/m.test(wornOf('sq_carquois'))) L.push(['Weapon 2', 'SQ ']);   // deux armes : on essaie aussi la deuxième main
  let n = L.length;
  L.forEach(([sl, q]) => { const k = (q ? 'sq_' : '') + PSL[sl], worn = wornOf(k); cmpPob(k, it.text, r => {
      if (r.ok) out.push({ slot: q + sl, with: r.with, base: r.base, new: r.new, skills: r.skills || [], ex: { nw: { ...TC.extras(it.text), q: BRUT.quality(it.text) }, cur: { ...TC.extras(worn), q: BRUT.quality(worn) }, worn: !!worn } });
      else dbg('PoB compare erreur ' + r.err);
      if (--n === 0 && lastItem && lastItem.at === it.at) { lastItem = { ...lastItem, pob: out }; send(); } }); });
}
// ---- mise à jour du perso depuis un code Path of Building copié ----
let syncWait = null;
// un code copié peut aussi être un build à suivre : il est rangé avec les guides (pobbuild.js)
let goalWait = 0; const codeId = x => require('crypto').createHash('sha1').update(x).digest('hex').slice(0, 12);
function goalFrom(xml) {
  goalWait = 0; syncWait = null; state.sync = null; let R = null; try { R = PB.read(xml, BASE); if (R) BST.add(R.E); } catch (e) { R = null; dbg('code PoB pris comme build : ' + e.message); }
  if (!R) { bsend({ st: 'badpob' }); return send(); }
  cfg.lastCode = codeId(xml); const G = cfg.gRole = cfg.gRole || {}; if (R.main && !G[R.E.id]) G[R.E.id] = { main: R.main }; save();
  dbg('build ajouté depuis un code PoB : ' + R.E.id + ', ' + R.cls + ' niv ' + R.lv + ', ' + R.steps + ' étape(s)'); bsend({ st: 'ok', id: R.E.id }); send();
}
const passOf = (name, c) => taken((cfg.passFix || {})[name], c.passives, c.pAt);
function syncFrom(text, manual) {
  const say = o => { state.sync = { at: Date.now(), ...o }; send(); };
  const xml = PC.decode(text), h = xml ? require('crypto').createHash('sha1').update(xml).digest('hex').slice(0, 12) : '';
  if (xml && goalWait > Date.now()) return goalFrom(xml);      // la personne vient de dire « c'est le build que je suis »
  if (!manual && (!xml || h === cfg.lastCode)) return;      // code déjà pris (redémarrage) : on ne réécrit pas le perso
  if (!manual && !pobReady) { lastClip = ''; return; }       // moteur pas encore prêt : on réessaie tout seul
  if (!xml) { if (manual) say({ kind: 'help', link: PC.looksLikeLink(text), planner: PC.looksLikePlanner(text) }); return; }
  if (!pobReady) return say({ kind: 'err', err: 'Le calcul démarre à peine : réessaie dans quelques secondes.' });
  if (!cfg.curChar) return say({ kind: 'err', err: 'L\'overlay ne sait pas encore quel perso tu joues.' });
  const who = cfg.curChar; syncWait = null; cfg.lastCode = h; save(); say({ kind: 'busy' });
  pobBuilt = false; pobLastBuild = ''; pobDrop(); pobBase = null;
  pobCall({ cmd: 'import', xml }, r => {
    pobBuilt = false; pobLastBuild = ''; setTimeout(() => send(), 1700);      // le moteur reprend ton perso
    if (who !== cfg.curChar) return say({ kind: 'err', err: 'Tu as changé de perso pendant la lecture : recommence.' });
    if (!r.ok) { dbg('code PoB illisible'); return say({ kind: 'err', err: 'Ce code n\'est pas lisible.' }); }
    if (!Object.keys(r.items || {}).length && !(r.skills || []).length) return say({ kind: 'err', err: 'Ce code ne contient ni stuff ni sorts.' });
    const M = PC.matches(r, { cls: state.charClass, lv: state.charLevel, passives: state.passives });
    dbg('code PoB lu : ' + (r.asc || r.class) + ' niv ' + r.level + ', ' + Object.keys(r.items || {}).length + ' pièces, ' + (r.skills || []).length + ' sorts, ' + (r.passives || []).length + ' passifs' + (M.ok ? '' : ' · différent : ' + M.why.join(', ')));
    if (M.ok) return syncApply(r, who);
    syncWait = { r, who, xml }; say({ kind: 'ask', at: Date.now(), cls: r.asc && r.asc !== 'None' ? r.asc : r.class, lv: r.level, me: { cls: state.charClass, lv: state.charLevel }, why: M.why });
  });
}
function syncApply(r, who) {
  const N = PC.convert(r, loadCraftDB(), Date.now(), r.level || state.charLevel || 1), old = cfg.setup || {};
  cfg.passFix = cfg.passFix || {}; const C = LC.chars[who] && LC.view(who) || {}, log = C.passives || [];
  cfg.syncOld = { who, at: Date.now(), items: cfg.items, gems: cfg.gems, setup: cfg.setup, fix: cfg.passFix[who] || null };
  if (Object.keys(N.items).length) cfg.items = N.items;
  if (Object.keys(N.setup).length) { cfg.gems = { ...cfg.gems, ...N.gems }; cfg.setup = N.setup; for (const n in N.setup) delete HID()[n]; for (const n in old) for (const r of ['main', 'boss']) if (old[n][r] && cfg.setup[n]) cfg.setup[n][r] = true; }
  const P = r.passives || [], same = P.length === log.length && P.every(p => log.includes(p));
  if (P.length && !same) cfg.passFix[who] = { list: P, base: log, at: codeAt(C.lvT, r.level, Date.now()) }; else delete cfg.passFix[who];
  (cfg.syncLv = cfg.syncLv || {})[who] = state.charLevel || r.level;
  state.diag = null; syncChar(); save();
  state.sync = { kind: 'ok', at: Date.now(), lv: r.level, me: state.charLevel, items: Object.keys(N.items).length, skills: Object.keys(N.setup).length, sup: Object.values(N.setup).reduce((a, x) => a + x.sup.length, 0), pass: P.length };
  send();
}
ipcMain.on('sync-char', (e, a) => {
  if (a === 'yes') { if (syncWait && syncWait.who === cfg.curChar) { const w = syncWait; syncWait = null; syncApply(w.r, w.who); } else { state.sync = null; send(); } }
  else if (a === 'goal') { if (syncWait && syncWait.xml) goalFrom(syncWait.xml); }
  else if (a === 'close') { syncWait = null; state.sync = null; send(); }
  else if (a === 'undo') { const O = cfg.syncOld; if (O && O.who === cfg.curChar) { cfg.items = O.items; cfg.gems = O.gems; cfg.setup = O.setup; if (O.fix) cfg.passFix[O.who] = O.fix; else if (cfg.passFix) delete cfg.passFix[O.who]; delete cfg.syncOld; state.diag = null; syncChar(); save(); state.sync = { kind: 'undone', at: Date.now() }; } else state.sync = null; send(); }
  else if (a === 'again') { let t = ''; try { t = clipboard.readText(); } catch (x) {} syncFrom(t, true); }
  else { goalWait = 0;  // code tout juste copié : on le lit ; sinon on ouvre la page du perso, la personne y copie son code elle-même
    let t = ''; try { t = clipboard.readText(); } catch (x) {}
    const xml = PC.decode(t); if (xml && require('crypto').createHash('sha1').update(xml).digest('hex').slice(0, 12) !== cfg.lastCode) return syncFrom(t, true);
    const ok = (cfg.ninja || {})[cfg.curChar]; shell.openExternal(PC.ninjaUrl(ok, cfg.curChar));
    state.sync = { kind: 'help', opened: true, known: !!ok, used: !!xml, at: Date.now() }; send();
  }
});
// potentiel d'un objet : on fait calculer par PoB plusieurs versions complétées au hasard
ipcMain.on('craft-sim', (e, q) => {
  if (!q || !lastItem || lastItem.at !== q.at || !pobBuilt || !(q.texts || []).length || lastItem.simK === q.k) return;
  lastItem = { ...lastItem, simK: q.k, sim: null }; const R = [], t0 = Date.now(); let n = q.texts.length;
  const pct = (a, b) => b ? (a / b - 1) * 100 : 0, mid = a => a.sort((x, y) => x - y)[a.length >> 1];
  const sk = (/^SQ /.test(q.slot) ? 'sq_' : '') + PSL[String(q.slot).replace(/^SQ /, '')];
  for (const text of q.texts) cmpPob(sk, text, r => {
    if (r.ok) R.push([pct(r.new.CombinedDPS || 0, r.base.CombinedDPS || 0), pct(r.new.TotalEHP || 0, r.base.TotalEHP || 0)]);
    if (--n || !lastItem || lastItem.at !== q.at || lastItem.simK !== q.k) return;
    lastItem = { ...lastItem, sim: R.length ? { p: R.filter(x => x[0] + x[1] > 1).length / R.length, dps: mid(R.map(x => x[0])), ehp: mid(R.map(x => x[1])), n: R.length } : { err: 1 } };
    dbg('potentiel ' + R.length + ' essais en ' + (Date.now() - t0) + ' ms'); send();
  });
});
// ---- perso en jeu : d'après logchars.js ----
let LC = new LogChars(), logRest = Buffer.alloc(0), lastLv = 0;
const NEWC = '~nouveau';   // perso tout neuf : le jeu ne donne son nom qu'au niveau 2
function syncChar() {
  const u = LC.cur, name = u.fresh ? NEWC : u.name || (state.charName ? null : LC.chars[cfg.curChar] ? cfg.curChar : null);
  state.charSure = u.sure; state.charFresh = u.fresh; state.charAsk = !u.fresh && !u.name && u.cand.length ? u.cand.slice(0, 6) : null;
  if (!name) return;      // on ne sait pas encore : on garde l'affichage, l'overlay demande qui joue
  const c = u.fresh ? { name: '', cls: '', lv: 1, lvT: [], deaths: [], passives: [], sp: {} } : LC.view(name);
  if (!c) return;
  if (name !== cfg.curChar) charSwitch(name, c.cls);
  else if (guessBuild(name) === undefined && !state.newChar) state.newChar = { name, cls: c.cls };
  state.charName = u.fresh ? 'Nouveau perso' : name; state.charClass = c.cls; state.charLevel = c.lv;
  const ps = passOf(name, c); state.passives = ps; state.alloc = ps.filter(p => !/^Ascendancy/i.test(p)).length;
  state.zones = Object.keys(c.zones || {}); state.top = c.maps > 0 ? Math.max(65, c.top || 0) : c.top || 0;   // jusqu'où le perso est allé
  state.lvT = c.lvT.slice(-30); state.speakers = c.sp; state.pts = c.pts || []; state.born = !!c.lvT.length && c.lvT[0][0] === 2;
  cfg.deaths = Object.fromEntries(c.deaths.slice(-200).map(d => [d.t + '|' + name, { t: d.t, who: state.charName, zone: d.zone, lvl: d.lvl, by: d.by }]));
  if (c.lv !== lastLv) { lastLv = c.lv; dbg('niveau ' + c.lv); }
}
ipcMain.on('set-char', (e, name) => { if (!LC.chars[name]) return; LC.setManual(name); cfg.manual = LC.manual; save(); dbg('perso choisi à la main : ' + name); syncChar(); send(); });
// résumé de chaque perso pour le tableau de bord (ce que le journal et l'overlay savent vraiment)
function charList() {
  const out = [];
  for (const n of Object.keys(LC.chars)) {
    const c = LC.view(n) || LC.chars[n], act = n === cfg.curChar, d = act ? cfg : (cfg.chars || {})[n] || {};
    out.push({ name: n, cls: c.cls, lv: c.lv, lvT: c.lvT, first: c.first, last: c.last, ms: c.ms, actMs: c.actMs, maps: c.maps, pts: c.pts || [], born: !!c.lvT.length && c.lvT[0][0] === 2, zone: c.zone, areaLevel: c.areaLevel, deaths: c.deaths, passives: passOf(n, c), sp: c.sp, active: act, build: (cfg.charBuild || {})[n] ?? null,
      wref: (k => k && !act ? { [k]: weaponRef(k, c.lv) } : null)(((/^Item Class: (.+)$/m.exec((d.items || {}).arme || '') || [])[1] || '').trim()), items: d.items || {}, gems: d.gems || {}, setup: d.setup || {}, weap: weapOf(n), done: d.done || {}, stage: d.stage || 'camp', squire: d.squire || {}, pob: (cfg.charPob || {})[n] || null, hist: (cfg.hist || {})[n] || {} });
  }
  if (cfg.curChar === NEWC) out.push({ name: 'Nouveau perso', cls: '', lv: 1, lvT: [], first: Date.now(), last: Date.now(), ms: 0, actMs: {}, maps: 0, zone: state.zone || '', deaths: [], passives: [], sp: {}, active: true, fresh: true, build: (cfg.charBuild || {})[NEWC] ?? null, items: cfg.items || {}, gems: {}, setup: {}, done: cfg.done || {}, stage: 'camp', pob: null, hist: {} });
  return out.sort((a, b) => b.active - a.active || b.last - a.last);
}
// une photo des chiffres PoB par niveau, pour les courbes
function snapPob(b, main) {
  const n = cfg.curChar; if (!n || n === NEWC || !b || !Object.keys(cfg.items || {}).length) return;
  const keep = {}; for (const k of ['N', 'WS', 'CombinedDPS', 'Life', 'EnergyShield', 'Evasion', 'Armour', 'TotalEHP', 'FireResist', 'ColdResist', 'LightningResist', 'ChaosResist', 'Str', 'Dex', 'Int', 'Spirit', 'Mana']) keep[k] = b[k];
  cfg.charPob = cfg.charPob || {}; cfg.charPob[n] = { base: keep, main, lv: state.charLevel, at: Date.now() };
  cfg.hist = cfg.hist || {}; const H = cfg.hist[n] = cfg.hist[n] || {}; H[state.charLevel || 1] = [Math.round(b.CombinedDPS || 0), Math.round(b.Life || 0), Math.round(b.TotalEHP || 0)];
  dirty = true;
}
let logJob = 0, logBusy = false, logDone = false;   // logDone : premier journal lu, la fenêtre peut s'afficher
function readLog(initial) {
  if (logBusy && !initial) return;
  try {
    const st = fs.statSync(cfg.logPath);
    state.logOk = true;
    if (st.size < pos || (pos <= 0 && st.size)) initial = true;
    if (initial) { readAll(st.size); return; }
    if (st.size > pos) {
      const fd = fs.openSync(cfg.logPath, 'r');
      const buf = Buffer.alloc(st.size - pos);
      fs.readSync(fd, buf, 0, buf.length, pos);
      fs.closeSync(fd);
      pos = st.size;
      // on ne traite que des lignes complètes : la fin coupée attend la lecture suivante
      const all = Buffer.concat([logRest, buf]), cut = all.lastIndexOf(10) + 1; logRest = all.subarray(cut);
      const text = all.subarray(0, cut).toString('utf8'), L = text.split(/\r?\n/);
      filtStart(text); parse(L); for (const l of L) LC.line(l);
      syncChar();
      send('log');
    }
  } catch (e) { logFail(initial); }
}
function logFail(tell) { logJob++; logBusy = false; logDone = true; const was = state.logOk; state.logOk = false; if (was || tell) send(); }
// journal entier (40 derniers Mo au plus), par morceaux : entre deux, l'overlay répond
async function readAll(size) {
  const job = ++logJob, rest = () => new Promise(setImmediate), t0 = Date.now(), man = cfg.manual; logBusy = true; let fh = null;
  try {
    const C = new LogChars(man), S = { ...state }, parts = []; let at = Math.max(0, size - 40 * 1024 * 1024), tail = Buffer.alloc(0);
    fh = await fs.promises.open(cfg.logPath, 'r');
    while (at < size) {
      const buf = Buffer.alloc(Math.min(262144, size - at)), { bytesRead } = await fh.read(buf, 0, buf.length, at); if (job !== logJob) return; if (!bytesRead) break; at += bytesRead;
      const all = Buffer.concat([tail, buf.subarray(0, bytesRead)]), cut = all.lastIndexOf(10) + 1; tail = all.subarray(cut); if (!cut) continue;
      const text = all.subarray(0, cut).toString('utf8'); parts.push(text); C.scan(text.split(/\r?\n/));
      await rest(); if (job !== logJob) return;
    }
    C.scanned();
    for (const text of parts) { const L = text.split(/\r?\n/); filtStart(text); parse(L, S); for (const l of L) C.line(l); await rest(); if (job !== logJob) return; }
    if (cfg.manual !== man) return readAll(size);   // perso choisi à la main pendant la lecture
    LC = C; logRest = tail; pos = at; for (const k of ['zone', 'areaLevel', 'areaId', 'inMap']) state[k] = S[k];
    logBusy = false; logDone = true; syncChar();
    dbg('journal relu en ' + (Date.now() - t0) + ' ms : ' + (state.charName || '?') + ' niv ' + state.charLevel + ', ' + state.alloc + ' points, derniers : ' + (state.passives || []).slice(-4).join(', '));
    send();
  } catch (e) { if (job === logJob) { if (pos >= 0) dbg('journal illisible : ' + e.message); logFail(pos >= 0); pos = -1; } }
  finally { if (fh) fh.close().catch(() => {}); }
}

// touche du pavé : demande au jeu de copier l'objet survolé, puis regarde le presse-papiers de près au lieu d'attendre le prochain tour (0,5 s)
// l'ancien objet est effacé avant : sinon il pouvait être pris pour le nouveau
let heldClip = '', heldT = null;   // ancien objet à remettre si le jeu ne copie rien
function takeClip() { clearTimeout(heldT); let t = ''; try { t = clipboard.readText(); } catch (e) {} t = t || heldClip || clipBefore || ''; heldClip = ''; clipBefore = null; return t; }
function askCopy(mods) {
  const old = takeClip(), item = /^Item Class: /m.test(old);
  lastClip = item ? '' : old; if (item) try { clipboard.clear(); } catch (e) {}
  const { uIOhook, UiohookKey } = (global.OV_REQUIRE || require)('uiohook-napi');
  setTimeout(() => { try { uIOhook.keyTap(UiohookKey.C, mods); } catch (e) {} for (const ms of [30, 50, 70, 100, 150, 250]) setTimeout(pollClip, ms); }, 30);
  if (item) { heldClip = old; heldT = setTimeout(() => { heldClip = ''; try { if (!clipboard.readText()) { clipboard.writeText(old); lastClip = old; } } catch (e) {} }, 800); }   // rien copié : on remet l'ancien
}
let altDown = false, ctrlDown = false, priceOnly = 0, numMode = null;
function interactive() { return moveMode || altDown || appMode; }
function applyMouse() { if (!gameWin || appMode) return; gameWin.setIgnoreMouseEvents(!interactive(), { forward: true }); }
// choix d'une touche dans les réglages : la prochaine touche appuyée est retenue, et aucun raccourci ne part pendant ce temps
let keyAsk = null, keyAskT = null, keyUp = null;
// la touche choisie ne sert qu'une fois relâchée (ou après 2 s, si Windows n'a pas dit qu'elle l'était)
function keyFree(code) { keyUp = code; setTimeout(() => { if (keyUp === code) { keyUp = null; registerKeys(fgLvl() < 2); } }, 2000); }
function keyEnd(ask) { clearTimeout(keyAskT); keyAsk = ask || null; if (!keyUp) registerKeys(fgLvl() < 2); send(); }
function keyTake(name, e, code) {
  const id = keyAsk.id;
  if (name === 'Escape') return keyEnd();
  let r = { key: '' }; if (!/^(Backspace|Delete)$/.test(name || '') || TOUCHES.FIXE.includes(id)) r = TOUCHES.check(id, name, e.ctrlKey, e.shiftKey, cfg.keys);
  if (r.err) { keyFree(code); return keyEnd({ id, err: r.err }); }
  cfg.keys = { ...cfg.keys, [id]: r.key }; for (const a in fkeyFallback) delete fkeyFallback[a];
  dbg('raccourci choisi : ' + id + ' = ' + (r.key || 'aucun')); save(); keyFree(code); keyEnd();
}
ipcMain.on('key-ask', (e, id) => {
  if (id === '#reset') { cfg.keys = { ...TOUCHES.DEF }; for (const a in fkeyFallback) delete fkeyFallback[a]; save(); keyUp = null; return keyEnd(); }
  if (!(id in TOUCHES.DEF)) return;
  clearTimeout(keyAskT); keyUp = null; keyAsk = { id, wait: true }; globalShortcut.unregisterAll(); send();
  keyAskT = setTimeout(() => keyEnd({ id, err: 'Aucune touche reçue.' }), 10000);
});
function setupAlt() {
  try {
    const { uIOhook, UiohookKey } = (global.OV_REQUIRE || require)('uiohook-napi');
    const isAlt = e => e.keycode === UiohookKey.Alt || e.keycode === UiohookKey.AltRight;
    const isCtrl = e => e.keycode === UiohookKey.Ctrl || e.keycode === UiohookKey.CtrlRight;
    const NAME = {}; for (const n in UiohookKey) NAME[UiohookKey[n]] = NAME[UiohookKey[n]] || n;
    let altGr = false;   // AltGr envoie aussi Ctrl : écrire @ ou € ne doit rien déclencher
    const downAt = {};   // touche gardée enfoncée : Windows la répète, une seule copie suffit
    uIOhook.on('keydown', e => {
      const rep = Date.now() - (downAt[e.keycode] || 0) < 1100; downAt[e.keycode] = Date.now();
      if (keyAsk && keyAsk.wait) { if (!isAlt(e) && !isCtrl(e) && !/^(Shift|Meta)/.test(NAME[e.keycode] || '')) keyTake(NAME[e.keycode], e, e.keycode); return; }
      if (keyUp === e.keycode) return;   // touche tout juste choisie, encore enfoncée
      if (e.keycode === UiohookKey.AltRight) altGr = true;
      if (isAlt(e) && !altDown) { altDown = true; applyMouse(); send(); altOther = false; clearTimeout(peekTimer);
        peekTimer = setTimeout(() => { if (!altDown || altOther || !poeFront() || fgName == null && appMode && win && win.isFocused()) return; clipBefore = takeClip(); numMode = { kind: 'peek', at: Date.now() }; lastClip = ''; if (/^Item Class: /m.test(clipBefore || '')) try { clipboard.clear(); } catch (err) {} try { uIOhook.keyTap(UiohookKey.C, [UiohookKey.Ctrl]); } catch (err) {} for (const ms of [30, 50, 70]) setTimeout(clipSoon, ms); setTimeout(pollClip, 90); setTimeout(pollClip, 220); heldT = setTimeout(() => { if (numMode && numMode.kind === 'peek') { numMode = null; try { if (clipBefore && !clipboard.readText()) { clipboard.writeText(clipBefore); lastClip = clipBefore; } } catch (err) {} clipBefore = null; } }, 700); }, 160); }
      else if (altDown && !isAlt(e)) altOther = true;
      if (isCtrl(e)) ctrlDown = true;
      // Les touches et leurs actions sont dans app/touches.js. Le pavé demande Verr. Num.
      { const fk = NAME[e.keycode]; if (/^F\d+$/.test(fk || '')) { const acc = (e.ctrlKey ? 'Ctrl+' : '') + (e.shiftKey ? 'Shift+' : '') + fk; if (fkeyFallback[acc] && (acc === cfg.keys.toggle || hotOk())) { fkeyFallback[acc](); return; } } }
      if (!hotOk()) return;   // pas dans Path of Exile : seul F6 marche
      if (appMode && win && win.isFocused()) return;
      const act = TOUCHES.find(cfg.keys, NAME[e.keycode], (ctrlDown || e.ctrlKey) && !altGr, e.shiftKey);
      if (!act || rep && /^(equip|compare|price|craft)/.test(act)) return;
      // bulle Alt affichée : 3 = prix chez les vendeurs, 4 = le marché s'ouvre quand Alt est relâché
      if (altDown && peekMode === 'peek' && peek && peek.isVisible() && lastItem && lastItem.peek && (act === 'price' || act === 'equip2')) {
        if (act === 'price') { if (!lastItem.trade || !/^(wait|trade|exch)$/.test(lastItem.trade.kind)) { dbg('touche bulle : prix'); tradeFor(lastItem); } }
        else if (!openOnUp) { dbg('touche bulle : marché'); openOnUp = true; lastItem = { ...lastItem, mkt: true }; send(); }
        return;
      }
      if (/^(equip2?|compare|price)$/.test(act)) { dbg('touche ' + act); numMode = { kind: act, at: Date.now() }; askCopy([UiohookKey.Ctrl]); }
      else if (act === 'craft' && altDown && peekMode === 'peek' && peek && peek.isVisible() && lastItem && lastItem.peek) { dbg('touche bulle : craft'); craftGo(); }
      else if (act === 'craft') { dbg('touche craft'); const held = altDown; numMode = { kind: 'craft', at: Date.now() }; askCopy(held ? [UiohookKey.Ctrl] : [UiohookKey.Ctrl, UiohookKey.Alt]); }
      else if (act === 'next') { if (win) win.webContents.send('tab'); }
      else if (act === 'hide') toggleWin();
      else if (act === 'done') { if (win) win.webContents.send('show-tab', '#markzone'); }
      else if (act === 'stuff') { if (win) { reveal(); win.webContents.send('show-tab', 'stuff'); } }
      else if (act === 'set') setMove(!moveMode);
      else if (act === 'app') setAppMode(!appMode);
      else if (act === 'price2') {
        // on demande au jeu de copier l'objet survolé (Ctrl+C), puis on affiche son prix
        priceOnly = Date.now(); askCopy([UiohookKey.Ctrl]);
      }
    });
    uIOhook.on('keyup', e => {
      delete downAt[e.keycode]; if (e.keycode === UiohookKey.AltRight) altGr = false;
      if (keyUp === e.keycode) { keyUp = null; registerKeys(fgLvl() < 2); }
      if (isAlt(e) && altDown) { altDown = false; applyMouse(); send(); clearTimeout(peekTimer); if (openOnUp) { openOnUp = false; const it = lastItem; lastItem = { ...lastItem, mkt: false }; if (it) setTimeout(() => openMarket(it), 80); }
        // un prix demandé reste affiché quelques secondes après avoir relâché Alt
        if (peekMode === 'peek') { dragEnd(); const T = lastItem && lastItem.peek && !lastItem.craft && lastItem.trade; if (T) { const t0 = Date.now(), chk = () => { if (altDown || peekMode !== 'peek') return; const k = lastItem && lastItem.trade && lastItem.trade.kind; if (k === 'wait' && Date.now() - t0 < 15000) return setTimeout(chk, 400); peekHideT = setTimeout(() => { if (!altDown && peekMode === 'peek') peekHide(); }, 5000); }; chk(); } else peekHide(true); } }
      if (isCtrl(e)) ctrlDown = false;
    });
    uIOhook.start();
  } catch (e) { console.error('Alt hook indisponible', e); }
}
// réglages + déplacement (F8) : marche aussi depuis l'appli, qui revient quand on a fini
let moveFromApp = false;
function setMove(on) {
  if (!win) return;
  dbg('réglages ' + (on ? 'ouverts' : 'fermés'));
  if (on && appMode) { moveFromApp = true; setAppMode(false); }
  moveMode = on;
  if (on) {
    const b = win.getBounds(), wa = screen.getDisplayMatching(b).workArea;
    if (b.width > wa.width * 0.7 && b.height > wa.height * 0.7) { win.setBounds({ x: wa.x + wa.width - 360, y: wa.y + 80, width: 340, height: 380 }); keepB(); } // taille de l'appli gardée par erreur
  }
  win.setFocusable(on || appMode);
  if (on) { win.showInactive(); win.focus(); }
  applyMouse(); send();
  if (!on && moveFromApp) { moveFromApp = false; setAppMode(true); }
}
const keepB = () => { if (wide || appMode || !gameWin || gameWin.isMinimized()) return; const b = gameWin.getBounds(); cfg.x = b.x; cfg.y = b.y; cfg.w = b.width; cfg.h = b.height; save(); };
ipcMain.on('move-on', () => setMove(true));
ipcMain.on('set-zoom', (e, z) => { cfg.zoom = Math.max(0.8, Math.min(1.6, +z || 1)); save(); send(); });
// coin de l'écran où se trouve l'overlay, ou taille et place d'origine
ipcMain.on('place', (e, c) => {
  if (!win || appMode || wide) return; const wa = screen.getDisplayMatching(win.getBounds()).workArea, b = win.getBounds(), m = 12;
  if (c === 'reset') { cfg.zoom = 1; win.setBounds({ x: wa.x + wa.width - 360, y: wa.y + 80, width: 340, height: 380 }); }
  else win.setBounds({ x: /l/.test(c) ? wa.x + m : wa.x + wa.width - b.width - m, y: /t/.test(c) ? wa.y + m : wa.y + wa.height - b.height - m, width: b.width, height: b.height });
  keepB(); send();
});

const fkeyFallback = {};

// ---- fenêtre active : les raccourcis ne marchent que dans Path of Exile (ou dans l'overlay) ----
let fgName = null, fgProc = null, fgMiss = 0;
function fgWatch() {
  if (closing || process.platform !== 'win32') return;
  const ps = 'Add-Type -TypeDefinition \'using System;using System.Runtime.InteropServices;public class FG{[DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();[DllImport("user32.dll")]public static extern uint GetWindowThreadProcessId(IntPtr h,out uint p);}\';try{$par=[Diagnostics.Process]::GetProcessById(' + process.pid + ')}catch{exit};$last="";$lp=-1;while($true){if($par.HasExited){exit};$p=0;[void][FG]::GetWindowThreadProcessId([FG]::GetForegroundWindow(),[ref]$p);if($p -ne $lp){$n="";try{$n=(Get-Process -Id $p -ErrorAction Stop).ProcessName;$lp=$p}catch{};if($n -ne $last){[Console]::Out.WriteLine($n);[Console]::Out.Flush();$last=$n}};Start-Sleep -Milliseconds 400}';
  try {
    const cp = fgProc = require('child_process').spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { windowsHide: true });
    cp.on('error', e => { fgName = null; dbg('fenêtre active indisponible : ' + e.message); });
    let buf = '';
    cp.stdout.on('data', d => { fgMiss = 0; buf += d.toString(); let i; while ((i = buf.indexOf('\n')) >= 0) { const n = buf.slice(0, i).trim(); buf = buf.slice(i + 1); const was = fgLvl(); fgName = n; const now = fgLvl(); if (was !== now) registerKeys(now < 2); } });
    cp.on('exit', () => { fgName = null; if (!closing) setTimeout(fgWatch, Math.min(300000, 5000 * 2 ** fgMiss++)); });
    dbg('surveillance de la fenêtre active lancée');
  } catch (e) { dbg('fenêtre active indisponible : ' + e.message); }
}
const poeFront = () => fgName == null || /pathofexile/i.test(fgName);       // inconnu = on laisse marcher
const hotOk = () => poeFront() || /overlay deadeye|electron/i.test(fgName || '');
const fgLvl = () => poeFront() ? 2 : hotOk() ? 1 : 0;
function registerKeys(onlyToggle) {
  globalShortcut.unregisterAll(); if (keyAsk && keyAsk.wait || keyUp) return;
  const k = cfg.keys;
  // après un redémarrage auto, l'ancienne instance peut encore tenir la touche : on réessaie
  // si Windows refuse la touche (déjà prise), on l'écoute quand même via le hook clavier
  const reg = (acc, fn) => { if (!acc) return; let ok = false; try { ok = globalShortcut.register(acc, fn); } catch (e) {} if (!ok) fkeyFallback[acc] = fn; else delete fkeyFallback[acc]; dbg('raccourci ' + acc + (ok ? ' ok' : ' → hook clavier')); };
  reg(k.toggle, toggleWin);
  if (hotOk()) reg(k.move, () => setMove(!moveMode));   // dans le jeu et dans l'overlay
  if (onlyToggle) return;   // ailleurs : seul F6 (masquer / afficher) reste actif
  reg(k.tab, () => { if (win) win.webContents.send('tab'); });
  reg(k.pin, () => pin(false, lastItem && /^Item Class: Rings/m.test(lastItem.text) ? false : true));
  reg(k.pin2, () => pin(true));
}

app.whenReady().then(() => {
  if (cfgFrom === CFGB) dbg('réglages abîmés : copie du dernier lancement reprise');
  if (cfg.iconsV !== 2) { cfg.icons = {}; cfg.iconsV = 2; save(); }
  setTimeout(pobStart, 1500);
  const wa = screen.getPrimaryDisplay().workArea;
  win = gameWin = new BrowserWindow({
    width: cfg.w, height: cfg.h,
    x: cfg.x ?? wa.x + wa.width - cfg.w - 20, y: cfg.y ?? wa.y + 80,
    frame: false, transparent: true, alwaysOnTop: true, skipTaskbar: false,
    resizable: true, focusable: false, hasShadow: false,
    title: 'Overlay Deadeye',
    webPreferences: { preload: path.join(BASE, 'preload.js'), contextIsolation: true },
  });
  // croix, Alt+F4 ou barre des tâches : la fiche objet cachée gardait l'appli ouverte, avec des erreurs à la chaîne
  win.on('closed', () => { win = gameWin = null; setImmediate(quit, 'fenêtre fermée'); });
  win.on('session-end', () => shutdown('arrêt de Windows'));
  makeAppWin();
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.setOpacity(cfg.alpha ? 1 : cfg.opacity);
  win.loadFile(path.join(BASE, 'app', 'index.html'));
  // mise à jour automatique : vérifie les dates des fichiers toutes les 2 s
  const stamp = f => { try { return fs.statSync(path.join(BASE, f)).mtimeMs; } catch (e) { return 0; } };
  const uiFiles = () => { try { return fs.readdirSync(path.join(BASE, 'app')).map(f => 'app/' + f); } catch (e) { return []; } };
  let pendingSig = 0, coreSig = stamp('core.js') + stamp('preload.js'), uiSig = uiFiles().map(stamp).join(',');
  setInterval(() => {
    const c = stamp('core.js') + stamp('preload.js');
    // on attend que le fichier ne bouge plus (copie terminée) avant de redémarrer, et on libère les touches
    if (c !== coreSig) { if (c !== pendingSig) { pendingSig = c; return; } app.relaunch({ args: process.argv.slice(1).filter(a => !/^--reprise=/.test(a)).concat('--reprise=' + (!appMode ? 'jeu' : win && win.isFocused() ? 'devant' : 'calme')) }); quit('redémarrage après mise à jour'); return; }
    pendingSig = 0;
    const u = uiFiles().map(stamp).join(',');
    if (u !== uiSig) { uiSig = u; for (const w of [gameWin, appWin]) if (w && !w.isDestroyed()) w.webContents.reloadIgnoringCache(); if (peek && !peek.isDestroyed()) peek.webContents.reloadIgnoringCache(); }
  }, 2000);
  win.setIgnoreMouseEvents(true, { forward: true });
  win.on('moved', keepB); win.on('resized', keepB);
  let firstLoad = true;
  win.webContents.on('did-finish-load', () => { bsend({}); if (firstLoad) readLog(true); else send(); if (firstLoad) { firstLoad = false; const rp = (process.argv.find(a => /^--reprise=/.test(a)) || '').slice(10); if (rp ? rp !== 'jeu' : cfg.startMode !== 'game') setTimeout(() => setAppMode(true, rp === 'calme'), 300); } });
  peek = new BrowserWindow({ width: 380, height: 560, show: false, frame: false, transparent: true, alwaysOnTop: true, skipTaskbar: true, resizable: false, focusable: false, hasShadow: false, title: 'Fiche objet', webPreferences: { backgroundThrottling: false, preload: path.join(BASE, 'preload.js'), contextIsolation: true } });
  peek.on('closed', () => { peek = null; });
  peek.setAlwaysOnTop(true, 'screen-saver'); peek.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  peek.loadFile(path.join(BASE, 'app', 'index.html'), { search: 'peek=1' });
  peek.webContents.on('did-finish-load', () => { bsend({}); send(); });
  registerKeys();
  setupAlt();
  fgWatch();
  setInterval(() => readLog(false), 700);
  setInterval(pollClip, 500);
  refreshPrices(); setInterval(refreshPrices, 30 * 60 * 1000);
  // remet l'overlay au-dessus du jeu régulièrement
  setInterval(() => { if (win && !appMode && win.isVisible()) win.setAlwaysOnTop(true, 'screen-saver'); }, 3000);
});

ipcMain.on('set-step', (e, s) => { cfg.step = Math.max(0, Math.min(99, s | 0)); save(); send(); });
setInterval(() => { if (!state.logOk) { const f = findLog(); if (f && f !== cfg.logPath) { cfg.logPath = f; save(); pos = 0; readLog(true); } } }, 20000);
ipcMain.on('set-league', (e, n) => { cfg.league = String(n || '').trim().slice(0, 60); save(); priceTry = 0; refreshPrices(); send(); });
ipcMain.on('set-log', (e, p) => { cfg.logPath = String(p || '').trim().replace(/^"|"$/g, ''); save(); pos = 0; readLog(true); });
ipcMain.on('copy-text', (e, t) => { try { lastClip = String(t); clipboard.writeText(String(t)); } catch (err) {} });
ipcMain.on('set-alpha', (e, a) => { cfg.alpha = { bg: Math.max(0, Math.min(1, +a.bg)), tx: Math.max(0.3, Math.min(1, +a.tx)) }; cfg.opacity = 1; if (win) win.setOpacity(1); save(); send(); });
ipcMain.on('set-opacity', (e, o) => { cfg.opacity = Math.max(0.3, Math.min(1, +o || 0.9)); if (!wide) win.setOpacity(cfg.opacity); save(); });
ipcMain.on('move-off', () => setMove(false));
// Mode appli : souris et clavier actifs (planifier stuff, gemmes, arbre)
// en mode appli c'est une fenêtre normale : les autres passent devant, elle est dans la barre des tâches
// Mode appli : une vraie fenêtre Windows à part (se tire par le haut, s'agrandit, s'ancre avec Win + flèches).
// La fenêtre du jeu est transparente, et Windows ne sait pas ancrer une fenêtre transparente : d'où les deux.
const APP_MIN = { w: 720, h: 480 };
let appPlaced = false, appMaxLater = false, appTab = null, appSaveT = null, appFitT = null;
const appLive = () => !!appWin && !appWin.isDestroyed();
// assez du haut de la fenêtre est-il visible pour pouvoir l'attraper ?
function grabbable(b) { return screen.getAllDisplays().some(({ workArea: a }) => Math.min(b.x + b.width, a.x + a.width) - Math.max(b.x, a.x) >= 160 && b.y >= a.y - 12 && b.y + 40 <= a.y + a.height); }
function fitIn(b, a) { const width = Math.min(b.width, a.width), height = Math.min(b.height, a.height); return { x: Math.round(Math.max(a.x, Math.min(b.x, a.x + a.width - width))), y: Math.round(Math.max(a.y, Math.min(b.y, a.y + a.height - height))), width: Math.round(width), height: Math.round(height) }; }
function centered(a, b) { const width = Math.min(b ? b.width : 1280, a.width - 40), height = Math.min(b ? b.height : 800, a.height - 40); return { x: Math.round(a.x + (a.width - width) / 2), y: Math.round(a.y + (a.height - height) / 2), width, height }; }
function setAppB(b) { appWin.setBounds(b); const g = appWin.getBounds(); if (Math.abs(g.width - b.width) > 2 || Math.abs(g.height - b.height) > 2) appWin.setBounds(b); }   // écrans à zoom différent : la 2e fois est la bonne
function placeApp(calm) {   // première ouverture : là où elle était, sinon agrandie sur son écran comme avant
  if (appPlaced) return fitApp(); appPlaced = true;
  const ds = screen.getAllDisplays(), s = cfg.appB, ok = s && [s.x, s.y, s.width, s.height].every(Number.isFinite), max = ok ? !!cfg.appMax : true;
  let d = ds.find(x => x.id === cfg.appDisp);
  let b = ok ? { x: s.x, y: s.y, width: Math.max(APP_MIN.w, s.width), height: Math.max(APP_MIN.h, s.height) } : null;
  if (!b) b = centered((d || screen.getDisplayMatching(gameWin.getBounds())).workArea);
  else if (max && d && screen.getDisplayMatching(b).id !== d.id) b = centered(d.workArea, b);
  else if (!grabbable(b)) b = fitIn(b, screen.getDisplayMatching(b).workArea);
  setAppB(b);
  if (max) { if (calm) appMaxLater = true; else appWin.maximize(); }
}
function fitApp() {   // écran débranché ou changé : la fenêtre revient à un endroit visible
  if (!appLive() || !appPlaced || appWin.isMinimized() || appWin.isMaximized()) return;
  const b = appWin.getBounds(); if (!grabbable(b)) { setAppB(fitIn(b, screen.getDisplayMatching(b).workArea)); dbg('appli ramenée sur un écran visible'); keepApp(); }
}
function keepApp(now) {
  clearTimeout(appSaveT); if (!now) { appSaveT = setTimeout(keepApp, 400, true); return; }
  if (closing || !appLive() || !appMode || !appPlaced || appMaxLater || !appWin.isVisible() || appWin.isMinimized()) return;
  const b = appWin.getNormalBounds(), d = screen.getDisplayMatching(appWin.getBounds()).id, max = appWin.isMaximized(), o = cfg.appB;
  if (o && o.x === b.x && o.y === b.y && o.width === b.width && o.height === b.height && cfg.appMax === max && cfg.appDisp === d) return;
  cfg.appB = { x: b.x, y: b.y, width: b.width, height: b.height }; cfg.appMax = max; cfg.appDisp = d; save();
}
function makeAppWin() {
  appWin = new BrowserWindow({ width: 1280, height: 800, minWidth: APP_MIN.w, minHeight: APP_MIN.h, show: false, frame: false, backgroundColor: '#0b0b0d', title: 'Overlay Deadeye', webPreferences: { preload: path.join(BASE, 'preload.js'), contextIsolation: true } });
  appWin.on('closed', () => { appWin = null; if (appMode) win = null; setImmediate(quit, 'fenêtre fermée'); });
  appWin.on('session-end', () => shutdown('arrêt de Windows'));
  appWin.on('move', () => keepApp()); appWin.on('resize', () => keepApp());
  for (const ev of ['maximize', 'unmaximize']) appWin.on(ev, () => { keepApp(); if (appMode && !closing) send(); });
  appWin.on('restore', () => { if (appMaxLater) { setTimeout(() => { appMaxLater = false; if (appLive() && !appWin.isMinimized()) appWin.maximize(); }, 60); } else fitApp(); });
  for (const ev of ['display-removed', 'display-added', 'display-metrics-changed']) screen.on(ev, () => { clearTimeout(appFitT); appFitT = setTimeout(() => { if (!closing) fitApp(); }, 800); });   // après que Windows a fini de ranger
  appWin.loadFile(path.join(BASE, 'app', 'index.html'));
  appWin.webContents.on('did-finish-load', () => { bsend({}); if (appMode) { send(); appGoTab(); } });
}
function appGoTab() { if (!appTab || !appLive() || appWin.webContents.isLoading()) return; appWin.webContents.send('show-tab', appTab); appTab = null; }
ipcMain.on('app-max', () => { if (appMode && appLive()) { if (appWin.isMaximized()) appWin.unmaximize(); else appWin.maximize(); } });
function front() {   // la ramener devant, seulement quand on le demande (touche ou bouton)
  if (!win) return; if (win.isMinimized()) win.restore();
  win.setAlwaysOnTop(true, 'screen-saver'); win.show(); win.focus();   // Windows refuse parfois de passer devant le jeu : on force, puis on relâche
  setTimeout(() => { if (win && !win.isDestroyed() && appMode) { win.setAlwaysOnTop(false); dbg('mode appli, toujours devant : ' + win.isAlwaysOnTop()); } }, 200);
}
function reveal() { if (win && !appMode) win.showInactive(); }   // une mise à jour ne fait jamais remonter l'appli
function toggleWin() {
  if (!win) return;
  if (appMode) { if (win.isFocused() && !win.isMinimized()) win.minimize(); else front(); return; }
  if (win.isVisible()) win.hide(); else win.showInactive();
}
function setAppMode(on, calm) {
  if (!win || on === appMode) return;
  if (on) {
    if (!appLive()) return;
    appPrevB = wide && normalB ? normalB : gameWin.getBounds();
    appMode = true; wide = false; win = appWin;
    placeApp(calm);
    if (calm) win.minimize(); else front();
    gameWin.hide();
  } else {
    keepApp(true); appMode = false; appWin.setAlwaysOnTop(false); appWin.hide(); win = gameWin; if (win.isMinimized()) win.restore();
    if (appPrevB) win.setBounds(appPrevB);
    win.setFocusable(moveMode); win.setOpacity(cfg.alpha ? 1 : cfg.opacity); wide = false;
    win.setAlwaysOnTop(true, 'screen-saver'); win.showInactive();
  }
  applyMouse(); send(); if (!appMode) win.webContents.send('show-tab', '#retour'); else appGoTab();
}
ipcMain.on('app-mode', (e, on, t) => { if (t) appTab = String(t); setAppMode(on === undefined ? !appMode : !!on); if (appMode) appGoTab(); });
ipcMain.on('wide', (e, on) => {
  if (appMode || appWin && e.sender === appWin.webContents) return;
  // on : false = taille normale · 'left' = grand à gauche (Stuff) · 'center' = grand au centre (Gemmes)
  if (on === true) on = 'left';
  if (on && win) win.setOpacity(1);
  if (!win || on === wide) return;
  if (on) {
    if (!wide) normalB = win.getBounds();
    const wa = screen.getDisplayMatching(normalB || win.getBounds()).workArea;
    // 'side' = colonne étroite collée à gauche (Gemmes : ne cache pas la fenêtre de taille du jeu)
    const W = on === 'center' ? Math.min(Math.round(wa.width * 0.4), 780) : on === 'side' ? Math.min(Math.round(wa.width * 0.25), 480) : Math.min(Math.round(wa.width * 0.32), 600);
    const H = Math.min(wa.height - 40, Math.max(680, (normalB || {}).height || 680));
    const x = on === 'center' ? Math.round(wa.x + (wa.width - W) / 2) : on === 'side' ? wa.x + wa.width - W - 10 : wa.x + 10;
    win.setBounds({ x, y: Math.round(wa.y + (wa.height - H) / 2), width: W, height: H }); win.setOpacity(1);
  } else { if (normalB) win.setBounds(normalB); win.setOpacity(cfg.alpha ? 1 : cfg.opacity); }
  wide = on;
  send();
});
ipcMain.on('hide', () => { if (!win) return; if (appMode) win.minimize(); else win.hide(); });
ipcMain.on('toggle-done', (e, k, v) => { cfg.done = cfg.done || {}; if (v !== undefined) cfg.done[k] = v; else if (cfg.done[k]) delete cfg.done[k]; else cfg.done[k] = Date.now(); save(); send(); });
ipcMain.on('pin-now', (e, second) => pin(!!second));
ipcMain.on('unpin', (e, slot) => { delete cfg.items[slot]; save(); send(); });
ipcMain.on('clear-gems', () => { cfg.gems = {}; cfg.setup = {}; save(); send(); });
ipcMain.on('main-skill', (e, n, role) => { const S = cfg.setup || {}, r = role === 'boss' ? 'boss' : 'main'; if (!S[n]) return; const on = !S[n][r]; for (const k in S) delete S[k][r]; if (on) S[n][r] = true; save(); send(); });
ipcMain.on('hide-skill', (e, n, on) => { const H = HID(), S = cfg.setup = cfg.setup || {}; if (on) { H[n] = S[n] || {}; delete S[n]; } else { if (!S[n] && H[n] && H[n].at) { const k = H[n]; for (const r of ['main', 'boss']) if (Object.values(S).some(x => x[r])) delete k[r]; S[n] = k; } delete H[n]; } save(); send(); });
ipcMain.on('drop-skill', (e, n) => { if (cfg.setup) delete cfg.setup[n]; save(); send(); });
ipcMain.on('set-base', (e, b) => { cfg.baseAttr = b; save(); send(); });
// ---- fermeture : même sortie pour les boutons, Alt+F4 et le redémarrage après une mise à jour ----
let closing = false;
for (const m of [1, 10]) setTimeout(() => { if (closing) return; const M = app.getAppMetrics(); dbg('santé à ' + m + ' min : ' + M.length + ' processus, ' + Math.round(M.reduce((a, x) => a + x.memory.workingSetSize, 0) / 1024) + ' Mo, ' + M.reduce((a, x) => a + (x.cpu.cumulativeCPUUsage || 0), 0).toFixed(1) + ' s de processeur, calculs en attente ' + Object.keys(pobQ).length + ', envois ' + sends); }, m * 60000);
function shutdown(why) {
  if (closing) return; keepApp(true); closing = true;
  save(); dbg('fermeture : ' + why);
  win = gameWin = appWin = peek = null;   // plus rien n'écrit dans une fenêtre fermée
  const safe = f => { try { f(); } catch (e) { dbg('fermeture, erreur : ' + e.message); } };
  bStop();
  safe(() => session.defaultSession.flushStorageData());
  safe(() => globalShortcut.unregisterAll());
  safe(() => (global.OV_REQUIRE || require)('uiohook-napi').uIOhook.stop());
  for (const p of [pob, fgProc]) if (p) safe(() => p.kill());
}
function quit(why) { shutdown(why); app.exit(0); }   // exit : aucune minuterie ni recherche en cours ne continue
process.on('uncaughtExceptionMonitor', e => dbg('ERREUR ' + (e && e.stack || e)));   // garde la trace dans debug.txt
ipcMain.on('quit', () => quit('bouton'));
app.on('will-quit', () => shutdown('système'));
app.on('window-all-closed', () => quit('fenêtres fermées'));
