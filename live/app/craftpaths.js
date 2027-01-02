// Plusieurs façons de crafter un objet précis (surtout un drop bleu) : étapes, coût, chances, risque, quand s'arrêter.
// Les poids des lignes viennent de note.js (window.NOTE) : rien n'est recopié ici.
// Le jeu ne publie pas la fréquence des lignes : toutes celles que la base accepte ont ici la même chance. C'est une estimation, affichée comme telle.
// Règles 1.0 : essences Lesser / normale / Greater = objet magique → rare ; 1 ligne d'essence et 1 ligne désacralisée par objet ;
// forgemark = objet rare sans ligne forgée, une seule reforge par objet, on choisit la ligne retirée, pas celle qui arrive.
(function () {
  const DB = window.CRAFT, U = window.CRAFTUI; if (!DB || !U) return;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nf = v => v >= 10 ? Math.round(v).toLocaleString('fr-FR') : v >= 1 ? String(Math.round(v * 10) / 10).replace('.', ',') : v >= 0.1 ? v.toFixed(1).replace('.', ',') : 'moins de 0,1';
  const ESSC = { 'Tower Shield': 'TowerShield', 'Crest Shield': 'CrestShield', Quarterstaff: 'Warstaff', Trap: 'TrapTool' };
  const X = window.CRAFTX || { des: [], blood: [], alloy: {}, runes: {} };
  const baseBy = {}; for (const b of DB.bases) baseBy[b.n.toLowerCase()] = b;
  const strip = l => l.replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, '').replace(/\s*\((?:implicit|rune|enchant|crafted|desecrated|fractured|augmented)\)$/i, '').trim();
  const shape = t => String(t).replace(/(-?[\d.]+)\((-?[\d.]+)-(-?[\d.]+)\)/g, '#').replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, '#').replace(/\s*\((?:crafted|desecrated|fractured)\)/gi, '').replace(/-?\d+(?:\.\d+)?/g, '#').replace(/\s+/g, ' ').trim().toLowerCase().replace(/^\+/, '');
  function findBase(text) {
    const L = String(text).replace(/\r/g, '').split('\n').slice(2, 5).map(l => l.trim().toLowerCase().replace(/^superior /, ''));
    for (const l of L) if (baseBy[l]) return baseBy[l];
    let best = null; for (const l of L) for (const n in baseBy) if ((' ' + l + ' ').includes(' ' + n + ' ') && (!best || n.length > best.length)) best = n;
    return best ? baseBy[best] : null;
  }
  const boneOf = c => /Ring|Amulet|Belt/.test(c) ? 'Collarbone' : /Bow|Quiver|Sword|Axe|Mace|Dagger|Claw|Spear|Flail|Wand|Staff|Sceptre|Quarterstaff|Talisman|Trap/.test(c) ? 'Jawbone' : 'Rib';
  const markOf = c => /Ring|Amulet/.test(c) ? 'Vermilion Gold' : /Bow|Quiver|Sword|Axe|Mace|Dagger|Claw|Spear|Flail|Wand|Staff|Sceptre|Quarterstaff|Talisman|Trap/.test(c) ? 'Crimson Iron' : 'Scarlet Hide';
  // prix de secours en exalts, seulement si poe.ninja n'a rien ; marqués « ~ » à l'écran
  const DEF = [[/^Omen of/, 50], [/^(Sanguine Iron|Incurable Hide|Auric Gold)/, 15], [/^(Sovereign Iron|Undying Hide|Eternal Gold)/, 60], [/^Perfect Essence/, 30], [/^Essence of (Hyst|Deli|Horr|Insa|the Abyss|the Breach)/, 50], [/^(Transcendent|The Rune)/, 200], [/^(Sovereign|Celestial) Alloy/, 20], [/Alloy$/, 5], [/^Ancient (Jaw|Coll|Rib)/, 30], [/^Fracturing/, 50], [/^Orb of Annul/, 10], [/^Perfect .*(Trans|Aug|Regal|Exalt|Chaos)/, 60], [/^Greater Chaos/, 10], [/^Chaos/, 3], [/^Greater Orb/, 3], [/^Sanguar/, 3], [/^Orb of (Trans|Aug)/, 0.05], [/^Regal/, 0.25], [/^Orb of Alch/, 1], [/^Exalted/, 1], [/^Greater (Regal)/, 2], [/^Greater Exalted/, 8], [/^Lesser Essence/, 0.5], [/^Essence/, 1], [/^Greater Essence/, 4], [/^Gnawed Jaw/, 6], [/^Gnawed/, 11], [/^Preserved Coll/, 20], [/^Preserved/, 3], [/^(Crimson|Scarlet|Vermilion)/, 5]];
  const priceIn = P => n => { const v = P && P[n.toLowerCase()]; if (v != null) return { v, ok: true }; const d = DEF.find(x => x[0].test(n)); return { v: d ? d[1] : 1, ok: false }; };
  // budget raisonnable (en exalts) pour une pièce, selon le niveau : en campagne elle sera vite remplacée
  const budgetOf = lv => lv < 30 ? 3 : lv < 50 ? 8 : lv < 65 ? 20 : lv < 80 ? 60 : 150;
  const isAtk = t => /^Attacks per Second/m.test(t) && /^(?:Physical|Fire|Cold|Lightning|Elemental|Chaos) Damage: /m.test(t);

  // hasard toujours identique pour un même objet : les chiffres ne bougent pas à chaque affichage
  function rng(seed) { let a = 2166136261; for (const c of seed) a = Math.imul(a ^ c.charCodeAt(0), 16777619); return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // tout ce qu'il faut savoir de la base : groupes de lignes, poids, tiers accessibles
  function baseInfo(b, ilvl) {
    const T = window.NOTE && window.NOTE.table(b.n); if (!T) return null;
    const G = [], by = {};
    for (const s of ['P', 'S']) for (const e of T[s]) { const L = e.L.filter(m => m.l <= ilvl); const o = { s, g: e.g, w: e.w, fr: e.fr, all: e.L, L }; by[s + e.g] = o; if (L.length) G.push(o); }
    for (const o of G) o.L.forEach((m, i) => { m.__top = null; });
    return { G, by, b };
  }
  // lignes qui ne viennent pas du tirage normal (désacralisées, alliages, essences parfaites) : même poids que dans la note des objets
  const solo = (s, x, l, a, b, src) => { const m = { x, l, a: a || '', tier: 1 }; return { o: { s, g: '~' + shape(x), w: Math.min(10, window.NOTE.weight(x, window.NOTE.table(b.n).slot)), fr: window.NOTE.label(x), L: [m], all: [m], src }, m }; };
  const wtOf = (w, b) => { for (const [k, v] of w) if (b.tg.includes(k)) return v; return 0; };
  const desOf = (b, ilvl) => X.des.filter(d => d.l <= ilvl && wtOf(d.w, b)).map(d => ({ ...solo(d.s, d.x, d.l, d.a, b, 'des'), lich: /Ulaman/.test(d.a) ? 'U' : /Amanamu/.test(d.a) ? 'A' : 'K' }));
  // une ligne est utile si le build la veut et que son tier n'est pas dans le bas de ce que l'objet permet
  const WMIN = 4;
  const good = (o, m) => o.w >= WMIN && (o.L.length < 3 || o.L.findIndex(x => x.l <= m.l) < Math.ceil(o.L.length * 0.67));
  const rollTxt = (x, r) => x.replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, (_, lo, hi) => { const d = /\./.test(lo + hi) ? 1 : 0; return (+lo + r * (hi - lo)).toFixed(d); });

  function readLines(text, I, ok = good) {
    const out = [], A = U.affixes(text), raw = String(text).replace(/\r/g, '').split('\n').map(l => l.trim());
    for (const a of A) {
      const head = raw.slice(0, a.end).reverse().find(l => /^\{/.test(l)) || '', sh = shape(a.lines.join(' / ')); let hit = null;
      for (const o of Object.values(I.by)) if (o.s === a.s) { const c = o.all.filter(m => shape(m.x) === sh); if (c.length) { const tr = +((/\(Tier: (\d+)\)/.exec(head) || [])[1] || 0); hit = { o, m: c.find(m => m.a === a.a) || c.find(m => m.tier === tr) || c[c.length - 1] }; if (c.some(m => m.a === a.a)) break; } }
      const txt = a.lines.map(strip).join(' / ');
      if (!hit && I.b) { hit = solo(a.s, a.lines.map(l => l.replace(/-?[\d.]+\((-?[\d.]+-[\d.]+)\)/g, '($1)').replace(/\s*\((?:crafted|desecrated|fractured)\)$/i, '')).join(' / '), 1, a.a, I.b, 'sp'); }
      out.push({ s: a.s, o: hit && hit.o, m: hit && hit.m, r: 0.5, txt, fixed: true, frac: /Fractured/i.test(head) || a.lines.some(l => /\(fractured\)$/i.test(l)), ess: /Crafted/i.test(head) || a.lines.some(l => /\(crafted\)$/i.test(l)), des: /Desecrated/i.test(head) || a.lines.some(l => /\(desecrated\)$/i.test(l)), good: !!hit && ok(hit.o, hit.m), a });
    }
    return out;
  }
  // valeur d'un objet : vrais dégâts pour une arme d'attaque, points de la note pour le reste
  function valuer(text) {
    if (!isAtk(text)) return L => L.reduce((a, l) => a + (l.o ? l.o.w * window.NOTE.q(l.o.all, l.m.tier, l.r) : 0), 0);
    const g = re => +((re.exec(text) || [])[1] || 0), d = /^Physical Damage: (\d+)-(\d+)/m.exec(text), q = g(/^Quality: \+?(\d+)/m), runes = String(text).split('\n').filter(l => /\(rune\)\s*$/i.test(l.trim())).map(l => strip(l.trim())), mods = U.affixes(text).flatMap(a => a.lines.map(strip));
    const sum = Z => { const o = { inc: 0, flat: 0, ele: 0, ex: 0, as: 0, cc: 0, cb: 0, lv: 0 }; for (const x of Z) { let m;
      if ((m = /^([\d.]+)% increased Physical Damage$/.exec(x))) o.inc += +m[1]; else if ((m = /^Adds ([\d.]+) to ([\d.]+) (\w+) Damage$/.exec(x))) o[m[3] === 'Physical' ? 'flat' : 'ele'] += (+m[1] + +m[2]) / 2;
      else if ((m = /^([\d.]+)% increased Attack Speed$/.exec(x))) o.as += +m[1]; else if ((m = /^([\d.]+)% increased Critical Hit Chance$/.exec(x))) o.cc += +m[1]; else if ((m = /^\+?([\d.]+)% (?:to|increased) Critical Damage Bonus$/.exec(x))) o.cb += +m[1]; else if ((m = /^Gain ([\d.]+)% of Damage as Extra \w+ Damage$/.exec(x))) o.ex += +m[1]; else if ((m = /^\+([\d.]+) to Level of all .*Skills$/.exec(x))) o.lv += +m[1]; } return o; };
    const M0 = sum(mods), R = sum(runes), aps0 = g(/^Attacks per Second: ([\d.]+)/m) / (1 + (M0.as + R.as) / 100), cc0 = (g(/^Critical Hit Chance: ([\d.]+)/m) || 5) / (1 + (M0.cc + R.cc) / 100);
    const phys0 = d ? Math.max(0, (+d[1] + +d[2]) / 2 / (1 + (M0.inc + R.inc + q) / 100) - M0.flat - R.flat) : 0;
    let eleBase = 0; for (const m of text.matchAll(/^(?:Fire|Cold|Lightning|Elemental|Chaos) Damage: (.+)$/gm)) for (const z of m[1].matchAll(/(\d+)-(\d+)/g)) eleBase += (+z[1] + +z[2]) / 2; eleBase = Math.max(0, eleBase - M0.ele - R.ele);
    return L => { const S = sum(L.flatMap(l => (l.fixed ? l.txt : rollTxt(l.m.x, l.r)).split(' / ')));
      return ((phys0 + S.flat + R.flat) * (1 + (S.inc + R.inc + q) / 100) + eleBase + S.ele + R.ele) * aps0 * (1 + (S.as + R.as) / 100) * (1 + cc0 / 100 * (1 + (S.cc + R.cc) / 100) * (1 + (S.cb + R.cb) / 100)) * (1 + 0.08 * S.lv) * (1 + S.ex / 100); };
  }
  function essFor(b, ilvl, I, ok) {
    const cls = ESSC[b.c] || b.c, out = [];
    for (const e of DB.ess) { if (/^Perfect|Hysteria|Delirium|Horror|Insanity|Abyss|Breach/.test(e.n)) continue; const m0 = DB.mods[e.m[cls]]; if (!m0 || m0.l > ilvl) continue; const o = I.by[m0.t + m0.g]; const m = o && o.all.find(x => x.x === m0.x); if (m && (ok ? ok(o, m) : o.w >= WMIN)) out.push({ n: e.n, o, m }); }
    return out;
  }

  // prix en « enlève 1 ligne au hasard, ajoute celle-ci » : objet rare seulement
  function strongFor(b, ilvl) {
    const cls = ESSC[b.c] || b.c, out = [];
    for (const e of DB.ess) { if (!/^Perfect|Hysteria|Horror/.test(e.n)) continue; const m = DB.mods[e.m[cls]]; if (m && m.l <= ilvl) out.push({ n: e.n, ...solo(m.t, m.x, m.l, m.a, b, 'ess') }); }
    for (const n in X.alloy) { const m = X.alloy[n][b.c]; if (m && m.l <= ilvl) out.push({ n, ...solo(m.s, m.x, m.l, '', b, 'ess') }); }
    return out.filter(e => e.o.w >= WMIN);
  }

  const cache = new Map();
  const keyOf = (text, o) => [text, o.worn || '', o.lv, o.slot, window.OV_STAGE, window.BUILD_CUR, (o.pk || ''), o.market || '', o.soon || '', o.want ? JSON.stringify(o.want) : '', o.cap ?? '', o.total ?? '', o.manual ? 1 : 0, o.limit || 0, o.first || ''].join('\u0001');
  const keep = (key, r) => { if (cache.size >= 12) cache.delete(cache.keys().next().value); cache.set(key, r); return r; };
  function plan(text, o) {
    o = o || {}; const key = keyOf(text, o); if (cache.has(key)) return cache.get(key);
    let r = null; try { const G = compute(text, o, o.prices || null); let x = G.next(); while (!x.done) x = G.next(); r = x.value; } catch (e) { if (window.__cpDebug) throw e; }
    return keep(key, r);
  }
  // le même calcul par tranches de 8 ms, pour ne pas figer la fenêtre ; ok() faux : plus besoin, on abandonne
  async function planAsync(text, o, ok) {
    o = o || {}; const key = keyOf(text, o); if (cache.has(key)) return cache.get(key);
    let r = null; try { const G = compute(text, o, o.prices || null); let x, end = performance.now() + 8; while (!(x = G.next()).done) if (performance.now() > end) { await new Promise(f => setTimeout(f)); if (!ok()) return null; end = performance.now() + 8; } r = x.value; } catch (e) { if (window.__cpDebug) throw e; }
    return keyOf(text, o) === key ? keep(key, r) : r;
  }
  function* compute(text, o, P) {   // « yield » : endroits où planAsync peut rendre la main
    const rar = (/^Rarity: (\w+)/m.exec(text) || [])[1], b = findBase(text); if (!b || !/^(Normal|Magic|Rare)$/.test(rar) || !window.NOTE) return null;
    if (/^Unidentified/m.test(text)) return { no: 1, title: 'Identifie-le d\'abord', why: '', paths: [], lines: [] };
    if (/^(Corrupted|Mirrored|Sanctified)$/m.test(text)) return { no: 1, title: 'Craft normal terminé', why: 'Un objet corrompu, sanctifié ou copié au miroir ne se modifie presque plus.', paths: [], lines: (i => i ? readLines(text, i) : [])(baseInfo(b, 100)), base: b, rar };
    const lv = o.lv || 1, ilvl = +((/^Item Level: (\d+)/m.exec(text) || [])[1] || 1), I = baseInfo(b, ilvl); if (!I || !I.G.length) return null;
    // stats visées dans « Craft en cours » : choisies à la main, elles seules comptent ; sinon les lignes utiles au build comptent aussi
    const want = o.want || {}, man = !!o.manual, wn = Object.keys(want).length, isW = (g, m) => { const w = want[g.s + '|' + g.g]; return w != null && m.tier <= w; }, fine = (g, m) => isW(g, m) || (!man && good(g, m));
    const start = readLines(text, I, fine); if (rar !== 'Normal' && !start.length) return { no: 1, title: 'Copie l\'objet avec les touches de l\'overlay', why: 'Il manque le détail préfixe / suffixe.', paths: [], lines: [] };
    if (/Unrevealed/i.test(text)) return { no: 1, title: 'Révèle d\'abord la ligne désacralisée', why: 'Au Puits des âmes (acte 2), tu choisis la meilleure des 3. La suite dépend d\'elle.', paths: [], lines: start, base: b, rar };
    const val = man ? L => L.reduce((a, l) => a + (l.o ? (isW(l.o, l.m) ? Math.max(l.o.w, 7) : l.o.w * 0.1) * window.NOTE.q(l.o.all, l.m.tier, l.r) : 0), 0) : valuer(text), atk = isAtk(text), price = priceIn(P), cap = o.cap == null ? Infinity : Math.max(0, o.cap), bud = isFinite(cap) ? Math.max(cap, 0.01) : budgetOf(lv) / (o.soon ? 3 : 1), rnd = rng(text);
    // ce qu'il faut battre
    let goal = 0; const worn = o.worn && !/^Rarity: Unique/m.test(o.worn) && o.worn !== text ? o.worn : null;
    if (worn) { const wb = findBase(worn), wi = wb && baseInfo(wb, 100); if (!man && wi && isAtk(worn) === atk) goal = valuer(worn)(readLines(worn, wi)) * 1.03; }
    // s'il fait déjà mieux (ou si c'est la pièce portée), on vise un vrai gain de 25 %
    const v0 = val(start), mine = o.worn === text, ahead = !man && (mine || (goal > 0 && v0 >= goal)); if (ahead) goal = v0 * 1.25;
    const have0 = start.filter(l => l.good).length, big = o.total != null && o.total >= budgetOf(lv) * 5, need = man ? (big ? wn : Math.min(wn, Math.max(3, have0 + 1))) : big ? 4 : 3;

    // le côté qui compte le plus (Craft en cours seulement) : somme des poids des stats visées qui manquent, ou le choix de la personne
    const todo = Object.keys(want).map(k => I.by[k[0] + k.slice(2)]).filter(x => x && !start.some(l => l.o === x && isW(l.o, l.m))), imp = s => todo.filter(x => x.s === s).reduce((a, x) => a + (man ? Math.max(x.w, 7) : x.w), 0);
    const key = !todo.length ? '' : todo.some(x => x.s === o.first) ? o.first : imp('S') >= imp('P') ? 'S' : 'P', kt = todo.filter(x => x.s === key), isK = (S, x) => S.L.some(l => (l.o === x && isW(l.o, l.m)) || (l.ess && l.s === x.s && l.good && l.o.fr === x.fr));

    // ---- simulation ----
    const room = S => S.rar === 'Magic' ? 1 : 3, cnt = (S, s) => S.L.filter(l => l.s === s).length;
    const has = (S, x) => S.L.some(l => l.o && l.o.g === x.g && l.s === x.s);
    function pick(S, sides, floor) { const Z = []; for (const g of I.G) if (sides.includes(g.s) && !has(S, g)) for (const m of g.L) if (m.l >= floor) Z.push([g, m]); if (!Z.length) return null; const [g, m] = Z[rnd() * Z.length | 0]; return { s: g.s, o: g, m, r: rnd(), good: fine(g, m) }; }
    const open = (S, side) => ['P', 'S'].filter(s => cnt(S, s) < room(S) && (!side || s === side));
    const add = (S, side, floor) => { let z = open(S, side); if (!z.length) z = open(S); const l = z.length && pick(S, z, floor || 0); if (l) S.L.push(l); };
    const bad = S => S.L.filter(l => !l.good).length;
    const off = (S, side) => S.L.filter(l => !l.frac && (!side || l.s === side)), drop = (S, Z) => { if (!Z.length) return null; const l = Z[rnd() * Z.length | 0]; S.L.splice(S.L.indexOf(l), 1); return l; };
    const desP = desOf(b, ilvl).map(d => ({ ...d, good: fine(d.o, d.m) }));
    const DO = {
      annul: (S, t) => { drop(S, t.des ? S.L.filter(l => l.des) : off(S, t.side)); if (S.rar === 'Magic' && !S.L.length) S.L = []; },
      chaos: (S, t) => { let Z = off(S, t.side); if (t.wh && Z.length) { const lo = Math.min(...Z.map(l => l.m ? l.m.l : 1)); Z = Z.filter(l => (l.m ? l.m.l : 1) === lo); } if (drop(S, Z)) add(S, null, t.floor); },
      strong: (S, t) => { const sd = t.e.o.s, full = cnt(S, sd) >= 3; if (S.L.some(l => l.ess) || S.L.some(l => l.o && l.o.g === t.e.o.g)) return; let Z = off(S, t.side); if (full) Z = Z.filter(l => l.s === sd); if (drop(S, Z)) S.L.push({ s: sd, o: t.e.o, m: t.e.m, r: rnd(), good: fine(t.e.o, t.e.m), ess: true }); },
      lock: S => { const Z = S.L.filter(l => !l.des && !l.frac); if (Z.length) { const l = Z[rnd() * Z.length | 0]; S.L[S.L.indexOf(l)] = { ...l, frac: true }; } },
      up: (S, t, q) => { S.L = S.L.map(l => { const n = upOk(l) && q-- > 0 && l.o.L.find(m => m.tier === l.m.tier - 1); return n ? { ...l, fixed: false, m: n, frac: true } : l; }); },
      trans: (S, t) => { S.rar = 'Magic'; add(S, null, t.floor); }, aug: (S, t) => { if (S.L.length < 2) add(S, null, t.floor); }, regal: (S, t) => { S.rar = 'Rare'; add(S, null, t.floor); },
      ess: (S, t) => { S.rar = 'Rare'; const c = S.L.findIndex(l => l.o === t.e.o); if (c >= 0 || cnt(S, t.e.o.s) >= 3) return; S.L.push({ s: t.e.o.s, o: t.e.o, m: t.e.m, r: rnd(), good: true, ess: true }); },
      alch: S => { S.L = []; S.rar = 'Rare'; for (let i = 0; i < 4; i++) add(S); },
      exalt: (S, t) => add(S, t.side, t.floor),
      bone: (S, t) => { let z = open(S, t.side); if (!z.length) { const l = drop(S, off(S, t.side)); if (!l) return; z = [l.s]; } const sd = [z[rnd() * z.length | 0]], D = desP.filter(d => d.o.s === sd[0] && !has(S, d.o)), one = lich => { const Q = lich ? D.filter(d => d.lich === lich) : rnd() < 0.5 ? D : []; if (!Q.length) return pick(S, sd, t.floor); const d = Q[rnd() * Q.length | 0]; return { s: sd[0], o: d.o, m: d.m, r: rnd(), good: d.good }; };
        const three = () => [one(t.lich), one(), one()].filter(Boolean); let C = three(); if (t.echo && !C.some(c => c.good)) C = three(); if (!C.length) return; const l = C.map(c => [val([...S.L, c]), c]).sort((a, c) => c[1].good - a[1].good || c[0] - a[0])[0][1]; S.L.push({ ...l, des: true }); },
      forge: (S, t, n) => { for (const l of S.L.filter(l => !l.good && !l.des && !l.ess).sort((a, c) => (a.o ? a.o.w : 0) - (c.o ? c.o.w : 0)).slice(0, n)) { S.L.splice(S.L.indexOf(l), 1); const n = pick(S, [l.s], t.floor || 0); S.L.push(n ? { ...n, frac: true } : l); } },
    };
    const N = 500, upOk = l => l.good && l.m && !l.des && !l.ess && l.o.L.some(m => m.tier === l.m.tier - 1);
    // nombre d'exemplaires qu'une étape consomme ; une étape qui ferait dépasser le budget n'est jamais jouée
    const qty = (S, t, left) => { const q = t.k === 'forge' ? S.L.filter(l => !l.good && !l.des && !l.ess).length : t.k === 'up' ? S.L.filter(upOk).length : t.k === 'exalt' && !open(S).length ? 0 : 1; return q && isFinite(left) ? t.k === 'forge' || t.k === 'up' ? Math.min(q, Math.floor((left + 1e-9) / t.top)) || -1 : t.top <= left + 1e-9 ? 1 : -1 : q; };
    function* run(T) {
      let win = 0, cost = 0, g = 0, lost = 0, kg = 0; const fin = [], use = T.map(() => 0);
      for (let i = 0; i < N; i++) {
        if (i % 25 === 24) yield;
        const S = { rar, L: start.slice() }; let left = cap;
        for (let k = 0; k < T.length; k++) {
          const t = T[k]; if (t.stop && t.stop(S)) { if (t.hard) break; continue; }
          const q = qty(S, t, left); if (!q) continue; if (q < 0) break;
          use[k]++; cost += q * t.cost; left -= q * t.top; DO[t.k](S, t, q);
        }
        const v = val(S.L), n = S.L.filter(l => l.good).length; g += n; if (goal ? v >= goal : n >= need) win++; if (start.some(l => l.good && !S.L.some(x => x.a === l.a))) lost++; kg += kt.filter(x => isK(S, x)).length; fin.push([v, S.L]);
      }
      return { win: win / N, cost: cost / N, good: g / N, lose: lost / N, kg: kg / N, use: use.map(u => u / N), fin };
    }

    // ---- étapes ----
    const unk = new Set(), C = n => { const p = price(n); if (!p.ok) unk.add(n); return p.v; };
    // prix estimé : on garde une marge de moitié pour ne pas dépasser le budget par surprise
    const topOf = n => { const p = price(n); return p.ok ? p.v : p.v * 1.5; };
    const st = (k, name, why, x) => ({ k, c: name, why, cost: C(name) + (x && x.omen ? C(x.omen) : 0), top: topOf(name) + (x && x.omen ? topOf(x.omen) : 0), est: !price(name).ok || !!(x && x.omen && !price(x.omen).ok), ...(x || {}) });
    const GR = { Regal: [['Regal Orb', 0], ['Greater Regal Orb', 35], ['Perfect Regal Orb', 50]], Exalted: [['Exalted Orb', 0], ['Greater Exalted Orb', 35], ['Perfect Exalted Orb', 50]], Chaos: [['Chaos Orb', 0], ['Greater Chaos Orb', 35], ['Perfect Chaos Orb', 50]], Trans: [['Orb of Transmutation', 0], ['Greater Orb of Transmutation', 44], ['Perfect Orb of Transmutation', 70]], Aug: [['Orb of Augmentation', 0], ['Greater Orb of Augmentation', 44], ['Perfect Orb of Augmentation', 70]], Mark: [[markOf(b.c), 0], [{ 'Crimson Iron': 'Sanguine Iron', 'Scarlet Hide': 'Incurable Hide', 'Vermilion Gold': 'Auric Gold' }[markOf(b.c)], 35], [{ 'Crimson Iron': 'Sovereign Iron', 'Scarlet Hide': 'Undying Hide', 'Vermilion Gold': 'Eternal Gold' }[markOf(b.c)], 50]] };
    // la meilleure version permise par l'objet, si elle reste une petite part du budget
    const gr = k => { const Z = GR[k].filter(([n, f], i) => !i || (ilvl >= f && price(n).ok && price(n).v <= bud * 0.1)), z = Z[Z.length - 1]; return { c: z[0], floor: z[1] }; };
    const sname = s => s === 'P' ? 'préfixe' : 'suffixe';
    const shareOf = (S, sides, floor) => { let a = 0, n = 0; for (const g of I.G) if (sides.includes(g.s) && !has(S, g)) for (const m of g.L) if (m.l >= (floor || 0)) { n++; if (fine(g, m)) a++; } return n ? [a / n, a, n] : [0, 0, 0]; };
    const S0 = { rar: 'Rare', L: start }, k0 = start.length, g0 = start.filter(l => l.good).length, b0 = k0 - g0;
    const tooBad = n => S => bad(S) >= n;
    const limit = o.limit || Math.max(2, b0 + 1);
    const EX = (n, x) => Array.from({ length: n }, () => st('exalt', 'Exalted Orb', 'ajoute une ligne au hasard', { stop: tooBad(limit), hard: 1, ...x }));
    const opening = () => rar === 'Normal' ? [st('trans', gr('Trans').c, 'une première ligne', { floor: gr('Trans').floor }), st('aug', gr('Aug').c, 'une deuxième ligne', { floor: gr('Aug').floor })] : rar === 'Magic' && k0 < 2 ? [st('aug', gr('Aug').c, `remplit le ${sname(start[0].s === 'P' ? 'S' : 'P')} libre`, { floor: gr('Aug').floor })] : [];
    // meilleure essence : gain réel sur l'objet contre son prix
    const E = rar === 'Rare' || start.some(l => l.ess) ? [] : essFor(b, ilvl, I, man ? isW : null).filter(e => !has(S0, e.o)).map(e => { const nv = val([...start, { s: e.o.s, o: e.o, m: e.m, r: 0.5, good: true }]); return { ...e, gain: (nv - v0) / Math.max(goal, nv, 1e-9) + (!man && isW(e.o, e.m) ? 0.15 : 0), p: C(e.n) }; }).filter(e => e.gain > 0 && topOf(e.n) <= cap).sort((a, c) => (c.gain - 0.25 * c.p / bud) - (a.gain - 0.25 * a.p / bud));
    unk.clear();
    const best = E[0], paths = [], free = 6 - k0;
    const push = (id, name, steps, risk, keep) => { if (steps.length) paths.push({ id, name, steps, risk, keep }); };
    const loseNone = 'Tes lignes actuelles restent. Tu ne risques que les orbes.';
    const stopTxt = b0 >= limit ? 'Si ça ne répare rien, relis l\'objet : je te dis s\'il vaut encore le coup.' : `Arrête dès que l'objet a ${limit} lignes inutiles.`;
    const sideBest = ['P', 'S'].filter(s => cnt(S0, s) < 3).sort((a, c) => shareOf(S0, [c])[0] - shareOf(S0, [a])[0])[0];
    const gE = gr('Exalted'), gR = gr('Regal'), hi = gE.floor > 0, gEx = { floor: gE.floor }, exN = gE.c;
    const exS = s => st('exalt', exN, `ajoute un ${sname(s)}${hi ? ', jamais un petit tier' : ''}`, { omen: `Omen of ${s === 'P' ? 'Sinistral' : 'Dextral'} Exaltation`, side: s, ...gEx, stop: tooBad(limit), hard: 1 });
    const bone = [...(ilvl <= 64 ? ['Gnawed'] : []), 'Preserved'].map(x => `${x} ${boneOf(b.c)}`).sort((x, y) => price(x).v - price(y).v)[0];
    const mark = gr('Mark').c, canForge = !start.some(l => l.frac), canBone = !start.some(l => l.des) && lv >= 25;
    const bn = x => st('bone', bone, `au Puits des âmes (acte 2), tu choisis 1 ligne parmi 3${free ? '' : ' ; une ligne au hasard saute'}`, { floor: 0, stop: S => bad(S) >= limit + 1 && open(S).length, ...x });
    // versions plus fortes de la désécration, comparées au simple os
    const LN = { U: 'Omen of the Sovereign', A: 'Omen of the Liege', K: 'Omen of the Blackblooded' };
    const boneX = () => { const V = [{}]; const sd = ['P', 'S'].filter(s => cnt(S0, s) < 3); if (sd.length > 1) for (const s of sd) V.push({ side: s, omen: `Omen of ${s === 'P' ? 'Sinistral' : 'Dextral'} Necromancy` }); V.push({ echo: 1, omen: 'Omen of Abyssal Echoes' });
      if (/Jaw|Coll/.test(bone)) for (const k in LN) if (desP.some(d => d.lich === k && d.good)) V.push({ lich: k, omen: LN[k] }); return V.filter(v => !v.omen || price(v.omen).v <= bud * 0.5); };
    const fg = () => st('forge', mark, 'une marque par ligne inutile, puis reforge chez Varric (acte 1) : chacune devient une autre ligne au hasard, fixée pour toujours', { floor: gr('Mark').floor, stop: S => !S.L.some(l => !l.good && !l.des && !l.ess) });
    // commencer par le côté le plus important : sans omen (essence), puis avec des omens qui choisissent le côté
    const KN = key === 'P' ? 'Préfixes' : 'Suffixes', OS = (s, k) => `Omen of ${s === 'P' ? 'Sinistral' : 'Dextral'} ${k}`, kOk = S => cnt(S, key) >= 3 || kt.every(x => isK(S, x));
    const exK = () => ({ ...exS(key), stop: S => kOk(S) || tooBad(limit)(S), hard: 0 }), bK = () => bn({ side: key, omen: OS(key, 'Necromancy'), stop: S => cnt(S, key) < 3 && (kOk(S) || bad(S) >= limit + 1) });
    const pushK = (id, steps, risk) => push(id, `${KN} d'abord${id === 'omen' ? ', avec omens' : ''}`, steps, risk, stopTxt), sideOnly = 'L\'omen choisit le côté, pas la ligne : elle peut être inutile.';
    if (rar === 'Magic' || rar === 'Normal') {
      if (key) {
        const KE = start.some(l => l.ess) ? null : essFor(b, ilvl, I, isW).filter(e => kt.includes(e.o) && !has(S0, e.o) && topOf(e.n) <= cap && price(e.n).v <= bud).sort((a, c) => c.o.w - a.o.w || a.m.tier - c.m.tier)[0];
        const sec = () => KE ? st('ess', KE.n, `passe en rare avec « ${KE.o.fr.toLowerCase()} » à coup sûr, un des ${KN.toLowerCase()} visés`, { e: KE }) : st('regal', gR.c, 'passe en rare, +1 ligne', { floor: gR.floor });
        if (KE) pushK('prio', [...opening(), sec(), ...EX(3)], loseNone);
        pushK('omen', [...opening(), sec(), exK(), exK(), ...EX(2)], `${loseNone} ${sideOnly}`);
        if (canBone) pushK('omen', [...opening(), sec(), bK(), exK(), ...EX(2)], `${loseNone} ${sideOnly}`);
      }
      push('eco', 'Pas cher', [...opening(), st('regal', 'Regal Orb', 'passe en rare, +1 ligne'), ...EX(1)], loseNone, 'Arrête après la Regal Orb si moins de 2 lignes sur 3 sont utiles.');
      if (best) push('sur', 'Ligne garantie', [...opening(), st('ess', best.n, `passe en rare avec « ${best.o.fr.toLowerCase()} » à coup sûr`, { e: best }), ...EX(3)], loseNone, stopTxt);
      const amb = [...opening(), best ? st('ess', best.n, `passe en rare avec « ${best.o.fr.toLowerCase()} » à coup sûr`, { e: best }) : st('regal', gR.c, 'passe en rare, +1 ligne', { floor: gR.floor }), ...(canBone ? [bn()] : []), ...(sideBest && (hi || lv >= 60) && (!isFinite(cap) || topOf(exS(sideBest).omen) <= cap * 0.35) ? [exS(sideBest)] : EX(1)), ...EX(1, { stop: tooBad(limit) }), ...(canForge ? [fg()] : [])];
      push('amb', 'Ambitieux', amb, canForge ? 'La reforge ne marche qu\'une fois par objet, et tu ne choisis pas ce qui arrive.' : loseNone, `${stopTxt}${canForge ? ' Ne reforge que s\'il reste 1 ou 2 lignes à changer.' : ''}`);
      // à haut niveau : la Regal laisse libre la place de la ligne craftée, prise ensuite par une ligne bien plus forte qu'une essence normale
      if (ilvl >= 60 && lv >= 60 && !start.some(l => l.ess)) { const z = strongFor(b, ilvl).filter(e => (!man || want[e.o.s + '|' + e.o.g] != null) && !has(S0, e.o) && !start.some(l => l.o && l.o.fr === e.o.fr)).map(e => ({ e, g: val([...start, { s: e.o.s, o: e.o, m: e.m, r: 0.5, good: true }]) - v0, p: price(e.n).v })).filter(z => z.g > 0 && z.p <= bud).sort((a, c) => c.g / (c.p + bud * 0.2) - a.g / (a.p + bud * 0.2))[0];
        if (z) push('haut', 'Viser le maximum', [...opening(), st('regal', gR.c, 'passe en rare, +1 ligne, sans prendre la place de la ligne craftée', { floor: gR.floor }), st('exalt', exN, 'ajoute une ligne au hasard', { ...gEx, stop: tooBad(limit) }), st('strong', z.e.n, `enlève une ligne au hasard et ajoute « ${z.e.o.fr.toLowerCase()} »`, { e: z.e, stop: S => off(S).every(l => l.good) && !open(S).length }), ...(canBone ? [bn()] : []), ...[1, 2].map(() => st('exalt', exN, 'remplit une place libre', { ...gEx, stop: S => !open(S).length || tooBad(limit)(S) })), ...(canForge ? [fg()] : [])], 'La ligne forte enlève une ligne au hasard, même une bonne. Une seule reforge par objet.', stopTxt); }
      if (rar === 'Magic' && g0 === 1 && b0 === 1) push('tri', 'Refaire la mauvaise ligne', [st('annul', 'Orb of Annulment', 'enlève 1 des 2 lignes au hasard'), st('aug', gr('Aug').c, 'remet une ligne', { floor: gr('Aug').floor }), best ? st('ess', best.n, `passe en rare avec « ${best.o.fr.toLowerCase()} » à coup sûr`, { e: best }) : st('regal', gR.c, 'passe en rare, +1 ligne', { floor: gR.floor }), ...EX(2)], 'Une chance sur deux de perdre la bonne ligne.', stopTxt);
      if (g0 === 0) push('zero', 'Repartir de zéro', [st('alch', 'Orb of Alchemy', 'passe en rare avec 4 lignes neuves'), ...EX(1)], rar === 'Magic' ? 'Les lignes actuelles sont perdues. Ici ce n\'est pas grave.' : loseNone, 'Arrête si moins de 2 lignes sur 4 sont utiles.');
    } else {
      if (free && b0 < limit) push('eco', 'Pas cher', EX(1, { stop: null }), loseNone, 'Une seule orbe, puis compare avant de continuer.');
      if (free > 1 && b0 < limit) push('plein', 'Le remplir', EX(free), loseNone, stopTxt);
      if (b0 && canForge) push('forge', 'Changer les mauvaises lignes', [fg(), ...(free ? EX(Math.min(free, 2)) : [])], 'Une seule reforge par objet, et la ligne qui arrive peut être aussi mauvaise.', 'Marque seulement les lignes inutiles, jamais une bonne.');
      const sb = ['P', 'S'].map(s => { const L = start.filter(l => l.s === s && !l.frac); return { s, n: L.length, b: L.filter(l => !l.good).length }; }), all = sb[0].n + sb[1].n, bAll = sb[0].b + sb[1].b, side = sb.filter(x => x.b && x.b / x.n > bAll / all + 0.1).sort((a, c) => c.b / c.n - a.b / a.n)[0];
      const OM = k => side && { side: side.s, omen: `Omen of ${side.s === 'P' ? 'Sinistral' : 'Dextral'} ${k}` }, both = k => [null, OM(k)].filter((o, i) => !i || (o && price(o.omen).v <= bud * 0.5));
      // on n'enlève une ligne que si la chance de toucher une mauvaise est bonne
      const risky = sd => S => { const Z = off(S, sd), n = Z.filter(l => !l.good).length; return !n || n / Z.length < 0.5; }, sN = side ? `un ${sname(side.s)}` : 'une ligne', keepR = 'Arrête dès que tes bonnes lignes sont plus nombreuses que les mauvaises.';
      if (key) {
        const kb = sb.find(x => x.s === key), ot = key === 'P' ? 'S' : 'P', obad = start.some(l => l.s === ot && !l.frac && !l.good), fr = 3 - cnt(S0, key), fill = () => free ? EX(Math.min(free, 2), { stop: S => !open(S).length || tooBad(limit)(S) }) : [], risk1 = 'Une ligne du côté choisi saute au hasard, même une bonne.';
        const SK = man || start.some(l => l.ess) ? null : strongFor(b, ilvl).filter(e => kt.some(x => x.fr === e.o.fr) && price(e.n).v <= bud && topOf(e.n) <= cap).sort((a, c) => c.o.w - a.o.w || price(a.n).v - price(c.n).v)[0];
        const sS = x => st('strong', SK.n, `enlève ${x ? `un ${sname(x.side)}` : 'une ligne'} au hasard et ajoute « ${SK.o.fr.toLowerCase()} », un ${sname(key)}`, { ...x, e: SK });
        if (SK) pushK('prio', [sS(), ...fill()], 'La ligne enlevée est au hasard, même une bonne.');
        if (fr && b0 < limit) pushK('omen', [...Array.from({ length: Math.min(2, fr) }, exK), ...fill()], `${loseNone} ${sideOnly}`);
        if (canBone && (fr ? b0 < limit : !risky(key)({ L: start }))) pushK('omen', [bK(), ...(fr > 1 ? [exK()] : []), ...fill()], fr ? `${loseNone} ${sideOnly}` : risk1);
        if (kb.b && !risky(key)({ L: start })) { const H = () => st('chaos', gr('Chaos').c, `remplace un ${sname(key)} au hasard`, { side: key, omen: OS(key, 'Erasure'), floor: gr('Chaos').floor, stop: risky(key) }); pushK('omen', [H(), H(), ...(fr ? [exK()] : []), ...fill()], risk1); }
        if (SK && fr && obad) pushK('omen', [sS({ side: ot, omen: OS(ot, 'Crystallisation') }), ...(fr > 1 ? [exK()] : []), ...fill()], `Un ${sname(ot)} saute au hasard, même un bon. Tes ${KN.toLowerCase()} ne risquent rien.`);
      }
      // plus de stat à viser mais de mauvaises lignes : un omen pour n'échanger que le côté le plus raté
      if (!key && wn && bAll) { const ws = sb.filter(x => x.b && x.b / x.n >= 0.5).sort((a, c) => c.b / c.n - a.b / a.n)[0]; if (ws) push('omen', 'Avec des omens', [1, 2].map(() => st('chaos', gr('Chaos').c, `remplace un ${sname(ws.s)} au hasard`, { side: ws.s, omen: OS(ws.s, 'Erasure'), floor: gr('Chaos').floor, stop: risky(ws.s) })), ws.b === ws.n ? 'Seul le côté raté est touché, mais la nouvelle ligne est au hasard.' : `Un ${sname(ws.s)} saute au hasard, même un bon.`, keepR); }
      if (bAll) {
        for (const o of both('Annulment')) { const A = () => st('annul', 'Orb of Annulment', `enlève ${o ? sN : 'une ligne'} au hasard`, { ...o, stop: risky(o && o.side) }), E1 = () => st('exalt', exN, 'remplace par une ligne au hasard', { ...gEx, stop: S => !open(S).length || S.L.length >= Math.max(k0, 4) }); push('annul', 'Enlever puis remplacer', [A(), E1(), A(), E1()], 'L\'Annulment peut enlever une bonne ligne.', keepR); }
        const cg = gr('Chaos'), low = Math.min(...start.filter(l => !l.frac).map(l => l.m ? l.m.l : 1)), lowBad = start.filter(l => !l.frac && (l.m ? l.m.l : 1) === low).every(l => !l.good);
        for (const o of [...both('Erasure'), ...(lowBad && price('Omen of Whittling').v <= bud * 0.5 ? [{ wh: 1, omen: 'Omen of Whittling' }] : [])]) { const H = k => st('chaos', cg.c, o && o.wh ? 'remplace la ligne du plus bas niveau, ici une inutile' : `remplace ${o ? sN : 'une ligne'} au hasard`, { ...o, floor: cg.floor, stop: o && o.wh ? S => { const Z = off(S), lo = Math.min(...Z.map(l => l.m ? l.m.l : 1)); return !Z.some(l => !l.good && (l.m ? l.m.l : 1) === lo); } : risky(o && o.side) }); push('chaos', 'Échanger une mauvaise ligne', [H(), H(), H()], o && o.wh ? 'La nouvelle ligne est au hasard.' : 'Le Chaos peut enlever une bonne ligne.', keepR); }
        if (start.some(l => l.des && !l.good)) push('light', 'Refaire la ligne désacralisée', [st('annul', 'Orb of Annulment', 'enlève seulement la ligne désacralisée', { omen: 'Omen of Light', des: 1, stop: S => !S.L.some(l => l.des && !l.good) }), bn()], 'Aucun pour tes autres lignes : l\'omen ne vise que celle-là.', 'Arrête dès que la ligne désacralisée te va.');
      }
      if (!start.some(l => l.ess)) { const Z = strongFor(b, ilvl).filter(e => (!man || want[e.o.s + '|' + e.o.g] != null) && !has(S0, e.o) && !start.some(l => l.o && l.o.fr === e.o.fr)).map(e => ({ e, g: val([...start, { s: e.o.s, o: e.o, m: e.m, r: 0.5, good: true }]) - v0, p: price(e.n).v })).filter(z => z.g > 0 && z.p <= bud).sort((a, c) => c.g / (c.p + bud * 0.2) - a.g / (a.p + bud * 0.2)).slice(0, 2);
        for (const { e } of Z) for (const o of both('Crystallisation')) push('fort', 'Ligne forte garantie', [st('strong', e.n, `enlève ${o ? sN : 'une ligne'} au hasard et ajoute « ${e.o.fr.toLowerCase()} »`, { ...o, e, stop: S => off(S).length && off(S, o && o.side).every(l => l.good) && !free }), ...(free ? EX(1) : [])], 'La ligne enlevée est au hasard, même une bonne.', stopTxt); }
      if (canForge && ilvl <= 35 && start.some(l => l.good && l.m && !l.des && !l.ess && l.m.tier > 1)) push('tiers', 'Monter tes bonnes lignes', [...(free ? EX(1) : []), st('up', /Ring|Amulet/.test(b.c) ? 'Sanguar Oil' : mark === 'Scarlet Hide' || /Hide/.test(mark) ? 'Sanguar Thread' : 'Sanguar Resin', 'une par bonne ligne, puis reforge chez Varric (acte 1) : chacune gagne un tier', { stop: S => !S.L.some(l => l.good) })], 'Aucun pour tes lignes, mais une seule reforge par objet.', 'Fais-le en dernier, juste avant de le porter.');
      if (canForge && ilvl >= 65 && lv >= 65 && start.filter(l => !l.des).length >= 4 && start.some(l => l.good && l.m && l.m.tier <= 2)) push('fixe', 'Fixer une ligne puis relancer', [st('lock', 'Fracturing Orb', `fixe une ligne au hasard (1 chance sur ${start.filter(l => !l.des).length})`), ...[1, 2, 3, 4].map(() => st('chaos', gr('Chaos').c, 'remplace une ligne au hasard, jamais la fixée', { floor: gr('Chaos').floor, stop: S => !S.L.some(l => l.frac && l.good) || risky()(S) }))], 'Si une mauvaise ligne est fixée, l\'objet est perdu.', 'Si la ligne fixée est inutile, arrête tout.');
      if (free && sideBest && price(exS(sideBest).omen).v <= bud * 0.5) push('cote', 'Viser le bon côté', [exS(sideBest), ...(free > 1 ? EX(1) : [])], loseNone, stopTxt);
      if (canBone && (free || b0)) for (const v of boneX()) push('os', 'Choisir parmi 3', [bn(v), ...(free > 1 ? EX(1) : [])], free ? loseNone : 'L\'objet est plein : une ligne au hasard saute, même une bonne.', stopTxt + (lv >= 65 && canForge ? ' Si tu veux utiliser une Fracturing Orb, fais-le avant : la ligne désacralisée ne compte pas dans les 4.' : ''));
    }
    for (const p of paths) {
      const r = yield* run(p.steps); Object.assign(p, r); p.approx = p.steps.some((t, i) => r.use[i] > 0 && (unk.has(t.c) || unk.has(t.omen) || !price(t.c).ok));
      // regroupe les étapes identiques
      const M = []; p.steps.forEach((t, i) => { const q = M[M.length - 1]; if (q && q.c === t.c && q.omen === t.omen) { q.max++; q.avg += r.use[i]; } else M.push({ ...t, max: 1, avg: r.use[i] }); }); p.show = M.filter(t => t.avg > 0.02); if (p.show[0]) p.show[0].q = Math.max(1, qty({ ...S0, rar }, p.show[0], cap));
      p.util = p.win + (big ? 1.2 : 0.3) * p.good / (man ? Math.max(1, wn) : 6) - (man ? 0.12 : 0.3) * p.cost / bud + (kt.length ? 0.15 * p.kg / kt.length : 0);
    }
    // avec omens : gardé si un omen sert vraiment et si le prix reste raisonnable quand aucun budget n'est donné
    const keepK = p => p.id !== 'omen' || (p.show.some(t => t.omen) && (isFinite(cap) || p.cost <= bud * 3));
    const byId = {}; for (const p of paths) if (p.show.length && keepK(p) && (!byId[p.id] || p.util > byId[p.id].util)) byId[p.id] = p;
    // mêmes étapes sous deux noms : une seule fois ; les deux chemins « côté important d'abord » restent toujours dans la liste
    const seen = new Set(), own = p => p.id === 'prio' || p.id === 'omen', uniq = paths.filter(p => byId[p.id] === p).sort((a, c) => own(c) - own(a)).filter(p => { const k = p.show.map(t => t.c + t.max + (t.omen || '')).join(); if (seen.has(k)) return false; seen.add(k); return true; });
    const rest = uniq.filter(p => !own(p)).sort((a, c) => c.util - a.util).slice(0, 5 - uniq.filter(own).length), good1 = paths.filter(p => uniq.includes(p) && (own(p) || rest.includes(p)));
    // prix du premier omen, seulement si c'est bien le prix qui empêche ce chemin
    const omK = paths.filter(p => p.id === 'omen'), om1 = Math.min(Infinity, ...omK.map(p => (p.steps.find(t => t.omen) || { top: Infinity }).top)), dear = isFinite(cap) ? om1 > cap : omK.some(p => p.show.some(t => t.omen) && p.cost > bud * 3), omenNeed = dear && !good1.some(p => p.show.some(t => t.omen)) ? om1 : 0;
    const rec = good1.slice().sort((a, c) => c.util - a.util)[0];
    // ---- verdict ----
    const bw = worn && atk ? U.baseDps(worn) : 0, bn0 = atk ? U.baseDps(text) : 0, weak = bw && bn0 && bn0 < bw * 0.9 ? Math.round((1 - bn0 / bw) * 100) : 0;
    const mk = o.market || 0, per = rec ? rec.cost / Math.max(rec.win, 0.02) : 0, allBad = rar === 'Magic' && g0 === 0;
    let no = 0, title, why, broke = 0, needEx = 0;
    // rien ne rentre dans le budget alors qu'un chemin existe sans lui
    if (isFinite(cap) && !(man && g0 >= wn)) { const poor = !rec || (rec.win < 0.03 && rec.good < g0 + 0.25), F = poor && (yield* compute(text, { ...o, cap: null, total: null }, P)); if (F && F.rec && !F.no) { broke = 1; needEx = F.rec.cost; } }
    if (man && g0 >= wn) { no = 1; title = wn ? 'Toutes tes stats sont là' : 'Choisis au moins une stat'; why = wn ? 'Tu peux t\'arrêter.' : ''; }
    else if (broke) { no = 1; title = o.cap < o.total - 1e-6 ? 'Budget atteint' : 'Ton budget est trop court'; why = 'Rien d\'utile ne rentre dans ce qui reste.'; }
    else if (!rec && b0 >= limit) { no = 1; title = 'Arrête ici'; why = `Déjà ${b0} lignes inutiles : y mettre plus d'orbes serait du gâchis.`; }
    else if (!rec) { no = 1; title = 'Rien à faire de rentable'; why = 'Toutes ses lignes sont prises et aucune n\'est vraiment mauvaise.'; }
    else if (mine && o.soon) { no = 1; title = 'Garde tes orbes'; why = `Ton guide change d'arme au niveau ${o.soon}.`; }
    else if (weak && rec.win < 0.35) { no = 1; title = 'Ne le craft pas'; why = `Sa base fait ${weak} % de dégâts en moins que celle de ton arme.`; }
    else if (man && !big && Math.max(...good1.map(p => p.win)) < 0.07) { no = 1; title = 'Presque aucune chance'; why = `Même avec le meilleur chemin, tu obtiens rarement ${need} de ces stats. Vises-en moins, ou accepte un tier plus bas.`; }
    else if (rec.win < 0.15 && ahead) { no = 1; title = mine ? 'Garde-le comme ça' : 'Porte-le comme ça'; why = 'Le crafter apporterait rarement un vrai gain.'; }
    else if (!man && rec.win < (big ? 0.03 : 0.15)) { no = 1; title = 'Ne le craft pas'; why = allBad ? 'Aucune de ses lignes n\'aide ton build : repars d\'une autre base.' : goal ? 'Même bien crafté, il passe rarement devant ta pièce.' : `Même bien crafté, il a rarement ${need} lignes utiles.`; if (isFinite(cap) && !allBad) why = why.replace('Même bien crafté', 'Avec ce budget'); }
    else if (mk && per > mk * 1.3) { no = 1; title = 'Achète plutôt'; why = `Il faut en moyenne ${nf(per)} ex pour réussir, et le marché propose mieux dès ${nf(mk)} ex.`; }
    else if (rec.cost > bud * 1.5) { no = 1; title = 'Trop cher pour ton niveau'; why = `Compte ${nf(rec.cost)} ex pour une pièce que tu vas vite remplacer${o.soon ? ` (ton guide change d'arme au niveau ${o.soon})` : ''}.`; }
    else if (rec.win >= 0.45 || (ahead && !mine)) { title = ahead && !mine ? 'Il bat déjà ta pièce, et il peut monter' : 'Il vaut le coup'; why = `${g0 ? `${g0} ligne${g0 > 1 ? 's' : ''} ${man ? 'voulue' : 'utile'}${g0 > 1 ? 's' : ''} sur ${k0}` : 'Bonne base'}. Chemin conseillé : ${rec.name.toLowerCase()}.`; }
    else { title = 'Pari possible'; why = `Chemin conseillé : ${rec.name.toLowerCase()}.${isFinite(cap) ? '' : ` Ne dépasse pas ${nf(Math.max(1, rec.cost * 1.5))} ex.`}`; }
    if (!no && start.some(l => l.frac && !l.good)) why += ' Une ligne inutile y est fixée pour toujours : il ne sera jamais parfait.';
    const sh = shareOf(S0, ['P', 'S'].filter(s => cnt(S0, s) < 3));
    // un plan gardé pèserait jusqu'à 1 Mo : on lâche les objets simulés des autres chemins, et les fonctions des étapes qui les retiennent
    for (const p of paths) { if (p !== rec) p.fin = null; for (const t of [...p.steps, ...(p.show || [])]) t.stop = null; }
    return { no, title, why, broke, needEx, key, kn: kt.length, capped: isFinite(cap), omenNeed: isFinite(omenNeed) ? omenNeed : 0, rar, ilvl, lines: start, g0, k0, paths: good1.map(p => ({ ...p, rec: p === rec })), rec, share: sh, goal: goal > 0, man, need, wn, limit, b0, ahead, mine, per, wear: ahead || mine || (man && g0 >= wn) || g0 >= 3, market: mk, sell: atk && rar === 'Magic' && ilvl >= 75 && start.some(l => l.m && l.m.tier === 1 && /increased Physical Damage$/.test(l.txt)), base: b };
  }

  const odds = p => p >= 0.9 ? 'presque toujours' : p >= 0.6 ? `environ ${Math.round(p * 10)} fois sur 10` : p >= 0.42 ? 'environ 1 fois sur 2' : p >= 0.28 ? 'environ 1 fois sur 3' : p >= 0.17 ? 'environ 1 fois sur 5' : p >= 0.07 ? 'environ 1 fois sur 10' : 'presque jamais';
  const oddsOf = (R, p) => R.man ? `${R.need > 1 ? `Au moins ${R.need} de tes stats` : 'La stat voulue'} ${odds(p.win)} · ${String(Math.round(p.good * 10) / 10).replace('.', ',')} sur ${R.wn} en moyenne` : (R.ahead ? 'Gagne 25 % ou plus ' : R.goal ? 'Mieux que ta pièce ' : `Au moins ${R.need} lignes utiles `) + odds(p.win) + ` · ${String(Math.round(p.good * 10) / 10).replace('.', ',')} lignes utiles en moyenne`;
  const costOf = (p, f) => `${p.approx ? '~ ' : '≈ '}${f ? f(p.cost) : nf(p.cost) + ' ex'}`;
  function pathHtml(R, p, open) {
    return `<details class="cpath${p.rec && !R.no ? ' best' : ''}" ${open ? 'open' : ''}><summary><b>${esc(p.name)}</b>${p.rec && !R.no ? '<em>conseillé</em>' : ''}<i>${costOf(p)}</i><span>${oddsOf(R, p)}</span></summary>
      ${stepsHtml(p)}</details>`;
  }
  const stepsHtml = p => `<ol>${p.show.map(t => `<li><b>${t.max > 1 ? `1 à ${t.max} × ` : ''}${esc(t.c)}</b>${t.omen ? `<u>+ ${esc(t.omen)}</u>` : ''}<p>${esc(t.why)}</p></li>`).join('')}</ol>
      <p class="cstop"><b>Quand arrêter</b>${esc(p.keep)}</p><p class="crisk"><b>Risque</b>${esc(p.risk)}</p>`;
  // page Craft : une seule façon choisie à la fois, c'est elle qui allume les currencies du plan
  // risque mesuré sur les 500 essais : perdre une ligne déjà bonne
  const loseOf = (R, p) => !R.g0 ? ['ok', 'aucune bonne ligne à perdre'] : p.lose < 0.02 ? ['ok', 'tes bonnes lignes restent'] : [p.lose < 0.25 ? 'mid' : 'ko', `tu perds une bonne ligne ${p.lose < 0.07 ? 'moins d\'1 fois sur 10' : `environ ${Math.round(p.lose * 10)} fois sur 10`}`];
  const factsHtml = (R, p) => { const [c, t] = loseOf(R, p); return `<span class="cfacts"><u class="${c}">Risque : ${t}</u>${R.kn ? `<u>${R.key === 'P' ? 'Préfixes' : 'Suffixes'} visés : ${String(Math.round(p.kg * 10) / 10).replace('.', ',')} sur ${R.kn} en moyenne</u>` : ''}${p.show.some(t => t.omen) ? '<u class="om">avec omens</u>' : ''}</span>`; };
  const waysHtml = (R, sel, f) => `<div class="cpaths ways">${verdict(R)}${(R.paths || []).map(p => `<div class="cpath${p === sel ? ' best' : ''}"><button data-cway="${p.id}" aria-pressed="${p === sel}"><b>${esc(p.name)}</b>${p.rec && !R.no ? '<em>conseillé</em>' : ''}<i>${costOf(p, f)}</i><span>${oddsOf(R, p)}</span>${factsHtml(R, p)}</button>${p === sel ? stepsHtml(p) : ''}</div>`).join('')}${R.omenNeed ? `<p class="cnote">Pas de chemin avec omens ici : il faudrait au moins ${f ? f(R.omenNeed) : nf(R.omenNeed) + ' ex'} pour le premier, c'est trop pour ton ${R.capped ? 'budget' : 'niveau'}.</p>` : ''}${footOf(R)}</div>`;
  const linesHtml = R => R.lines.length ? `<ul class="cplines">${R.lines.map(l => `<li class="${l.good ? 'ok' : 'ko'}"><i>${l.s === 'P' ? 'Préfixe' : 'Suffixe'}</i><span>${esc(l.txt)}</span><em>${l.good ? 'utile' : l.o && l.o.w >= WMIN ? 'trop petit' : 'inutile'}</em></li>`).join('')}</ul>` : '';
  const footOf = R => { const P = R.paths || []; return P.length ? `<p class="cfoot">${R.share && R.share[2] ? `${R.share[1]} tirages utiles sur ${R.share[2]} possibles pour la prochaine ligne. ` : ''}Le jeu ne publie pas les vraies chances : ici chaque ligne possible a la même, donc les meilleures sont en réalité plus rares.${P.some(p => p.approx) ? ' « ~ » : un prix manque, valeur approchée.' : ''}</p>` : ''; };
  const verdict = R => `<div class="adv2 ${R.no ? 'no' : R.rec && R.rec.win >= 0.45 ? 'go' : 'mid'}"><small>CRAFT</small><b>${esc(R.title)}</b>${R.why ? `<p>${esc(R.why)}</p>` : ''}${R.sell ? '<p>Une arme bleue avec ce préfixe au meilleur tier se vend parfois plus cher telle quelle : regarde son prix avant.</p>' : ''}</div>`;
  // mode : 'full' (Équipement > Améliorer) ou 'short' (sous le conseil de la comparaison)
  function html(R, mode) {
    if (!R) return '';
    const P = R.paths || [], short = mode === 'short', list = P.map(p => pathHtml(R, p, !short && p.rec && !R.no)).join('');
    const foot = footOf(R);
    const head = short ? '' : verdict(R) + linesHtml(R);
    if (!P.length) return `<div class="cpaths">${head}</div>`;
    return `<div class="cpaths">${head}${short || R.no ? `<details class="cpmore"><summary>${R.no ? 'Voir les façons de le crafter quand même' : `Voir ${P.length > 1 ? `les ${P.length} façons` : 'la façon'} de le crafter`}</summary>${list}${foot}</details>` : list + foot}</div>`;
  }
  // même forme que CRAFTUI.potential : versions complétées selon le chemin conseillé, à faire calculer par Path of Building
  function potential(text, o, n) {
    const R = plan(text, o); if (!R || !R.rec || R.rec.steps.some(t => t.k === 'forge' || t.k === 'alch')) return null;
    const A = U.affixes(text), at = A.length ? A[A.length - 1].end : 0, texts = R.rec.fin.slice(0, n).map(([, L]) => {
      const add = L.filter(l => !l.fixed).flatMap(l => [`{ ${l.s === 'P' ? 'Prefix' : 'Suffix'} Modifier "${l.m.a}" (Tier: ${l.m.tier}) }`, ...rollTxt(l.m.x, l.r).split(' / ')]), Z = String(text).replace(/\r/g, '').split('\n');
      if (at) Z.splice(at, 0, ...add); else { while (Z.length && !Z[Z.length - 1].trim()) Z.pop(); Z.push('--------', ...add); } return Z.join('\n'); });
    return { have: R.k0, target: Math.round(R.rec.fin.reduce((a, x) => a + x[1].length, 0) / R.rec.fin.length), steps: R.rec.show.map(t => [t.c, t.max]), texts, cost: R.rec.cost, approx: R.rec.approx, name: R.rec.name };
  }
  // ---- Craft en cours : les lignes à viser, sans rien demander ----
  const SLOTB = c => ({ Quiver: 'carquois', Shield: 'carquois', 'Tower Shield': 'carquois', 'Crest Shield': 'carquois', Buckler: 'carquois', Focus: 'carquois', Helmet: 'casque', 'Body Armour': 'torse', Gloves: 'gants', Boots: 'bottes', Belt: 'ceinture', Ring: 'anneau1', Amulet: 'amulette' }[c] || 'arme');
  const CLSN = { arme: 'Bows', carquois: 'Quivers', casque: 'Helmets', torse: 'Body Armours', gants: 'Gloves', bottes: 'Boots', ceinture: 'Belts', anneau1: 'Rings', amulette: 'Amulets' };
  // rang donné par le guide à une ligne : on la pose sur un objet vide et on regarde quelle case du guide se coche
  function guideRank(slot, lv) {
    const B = (window.BUILDS || {})[window.BUILD_CUR], I = window.ITEMS; if (!I || !B || window.BUILD_CUR === 'none' || (B.own && !(B.data.piece && B.data.piece(slot, window.OV_STAGE || 'camp', lv)))) return null;
    const f = (I.SLOTS.find(x => x[0] === slot) || [])[2]; if (!f) return null;
    const blank = x => I.parseItem(`Item Class: ${CLSN[slot]}\nRarity: Rare\nX\nY\n--------\nItem Level: 1\n--------\n${x}`), none = f(blank(''), lv).map(c => c[1]);
    return x => { const C = f(blank(rollTxt(x, 1).split(' / ').join('\n')), lv), i = C.findIndex((c, k) => c[1] && !none[k]); return i < 0 ? null : i + (C[i][2] ? 10 : 0); };
  }
  // o : { lv, text (objet en cours, facultatif), res (résistances du perso) } ; rend { want: { 'P|groupe': tier }, guide }
  function targets(baseName, ilvl, o) {
    const b = baseBy[String(baseName || '').toLowerCase()], I = b && window.NOTE && baseInfo(b, ilvl); if (!I) return null;
    const slot = SLOTB(b.c), lv = o.lv || 1, gr = guideRank(slot, lv), have = o.text ? readLines(o.text, I) : [], want = {}; let guide = false;
    const RK = { FireResistance: 'FireResist', ColdResistance: 'ColdResist', LightningResistance: 'LightningResist' };
    for (const s of ['P', 'S']) {
      const mine = have.filter(l => l.s === s && l.good), junk = have.filter(l => l.s === s && !l.good).length, seen = new Set(have.filter(l => l.s === s && l.o).map(l => l.o.g));
      for (const l of mine) want[s + '|' + l.o.g] = l.m.tier;
      const R = I.G.filter(g => g.s === s && !seen.has(g.g)).map(g => { const k = gr && gr(g.L[0].x), need = o.res && RK[g.g] != null && !(window.NOEUDS && window.NOEUDS.isDead(o.res.N, { FireResistance: 'fire', ColdResistance: 'cold', LightningResistance: 'light' }[g.g])) ? Math.max(0, 75 - (o.res[RK[g.g]] || 0)) / 1000 : 0; return { g, k: k == null ? null : k, v: g.w + need }; }).filter(x => x.k != null || x.g.w >= WMIN).sort((a, c) => (a.k == null ? 99 : a.k) - (c.k == null ? 99 : c.k) || c.v - a.v);
      // d'abord une ligne par case du guide, puis les autres lignes de la même case, puis les bonus, puis le barème
      const nth = {}; for (const x of R) { x.n = nth[x.k] = (nth[x.k] || 0) + 1; x.c = x.k == null ? 2 : x.k >= 10 ? 1 : 0; } R.sort((a, c) => a.c - c.c || a.n - c.n || a.k - c.k || c.v - a.v);
      for (const x of R.slice(0, Math.max(0, 3 - junk - mine.length))) { if (x.k != null) guide = true; const L = x.g.L; want[s + '|' + x.g.g] = L[Math.min(L.length - 1, Math.floor(L.length / 2))].tier; }
    }
    return { want, guide };
  }
  // ---- Finition, dans l'ordre : base runique, sockets, runes, qualité, valeurs, puis les étapes sans retour ----
  const CAT = { life: 'Flesh Catalyst', mana: 'Neural Catalyst', defences: 'Carapace Catalyst', attribute: 'Adaptive Catalyst', attack: 'Reaver Catalyst', caster: 'Sibilant Catalyst', speed: 'Skittering Catalyst', minion: 'Necrotic Catalyst', fire: 'Xoph\'s Catalyst', cold: 'Tul\'s Catalyst', lightning: 'Esh\'s Catalyst', physical: 'Uul-Netol\'s Catalyst', chaos: 'Chayula\'s Catalyst' };
  const ARM = /^(Helmet|Body Armour|Gloves|Boots|Focus|.*Shield|Targe|Buckler)$/, TWO = /^(Two Hand|Bow|Crossbow|Staff|Quarterstaff|Talisman|Body Armour)/, CAST = /^(Wand|Staff|Sceptre)$/;
  const runeSlot = c => ARM.test(c) ? 'armour' : c === 'Wand' ? 'wand' : c === 'Staff' ? 'staff' : c === 'Sceptre' ? 'sceptre' : /Ring|Amulet|Belt|Quiver/.test(c) ? '' : 'weapon';
  // effet d'une rune sur cette base, ou rien si elle n'y va pas
  const runeFx = (n, c) => { const R = X.runes[n]; if (!R) return null; const f = R.f, k = c.toLowerCase(), s = runeSlot(c); return f[k] || (/ (sword|mace|axe)$/.test(k) && f[k.split(' ').pop()]) || (/shield|targe|buckler/.test(k) && f.shield) || (/Wand|Staff|Sceptre|Focus/.test(c) && f.caster) || (s && f[s]) || ''; };
  function finish(text, R, o) {
    const b = R.base, lv = o.lv || 1, cap = o.cap == null ? Infinity : o.cap, bdg = isFinite(cap) ? cap : budgetOf(lv), P = priceIn(o.prices || null), out = [], opt = [], push = (c, why, x) => { const n = x && x.n || 1, a = P(c), m = x && x.omen ? P(x.omen) : { v: 0, ok: true }, est = !a.ok || !m.ok, cost = (a.v + m.v) * n; (x && x.opt ? opt : out).push({ c, why, ...x, q: n, cost, est, over: cost * (est ? 1.5 : 1) > cap + 1e-9 }); }, q = +((/^Quality(?: \([^)]*\))?: \+?(\d+)/m.exec(text) || [])[1] || 0), c = b.c;
    const rs = runeSlot(c), sk = ((/^Sockets: (.+)$/m.exec(text) || [])[1] || '').split(/[\s-]+/).filter(Boolean).length, mx = rs ? TWO.test(c) ? 2 : 1 : 0, rl = String(text).split('\n').filter(l => /\(rune\)\s*$/i.test(l.trim())).length;
    const rune = () => { if (rs && !rl) { const res = o.res || {}, noLife = window.NOEUDS && window.NOEUDS.isDead(res.N, 'life'), E = [['Desert Rune', 'FireResist', 'feu'], ['Glacial Rune', 'ColdResist', 'froid'], ['Storm Rune', 'LightningResist', 'foudre']].map(e => [...e, res[e[1]] == null ? 75 : res[e[1]]]).sort((a, z) => a[3] - z[3])[0];
      const [n0, w] = rs === 'armour' ? E[3] < 75 ? [E[0], `ta résistance ${E[2]} est la plus basse (${E[3]} %)`] : noLife ? [null] : ['Body Rune', 'tes résistances sont pleines, prends de la vie'] : rs === 'weapon' ? isAtk(text) && /^Physical Damage/m.test(text) ? ['Iron Rune', 'plus de dégâts physiques'] : ['Storm Rune', 'des dégâts en plus'] : rs === 'sceptre' ? [null] : ['Iron Rune', 'plus de dégâts de sorts'];
      if (n0) { const G = [['Perfect ', 50], ['Greater ', 30], ['', 15], ['Lesser ', 0]].filter(g => g[1] <= lv), z = G.find(g => P(g[0] + n0).ok && P(g[0] + n0).v <= bdg * 0.3) || G.find(g => g[0] === '' || g[0] === 'Lesser '); push(z[0] + n0, `dans la socket vide : ${w}`, { fx: runeFx(z[0] + n0, c) }); } } };
    if (/^(Corrupted|Mirrored|Sanctified)$/m.test(text)) {
      if (/^Corrupted$/m.test(text)) { if (sk) rune(); const e = /\(enchant\)/i.test(text); if (e && R.rar === 'Rare') push(/Ring|Amulet|Belt/.test(c) ? 'Kamasa\'s Orb of Sacrifice' : ARM.test(c) ? 'Kopec\'s Orb of Sacrifice' : 'Yaomac\'s Orb of Sacrifice', 'améliore l\'enchantement de corruption, mais enlève une ligne au hasard', { opt: 1, risk: 1 }); push('Architect\'s Orb', 'change encore l\'objet au hasard, et peut le détruire', { opt: 1, risk: 1 }); }
      return { out, opt };
    }
    const gE = R.lines.filter(l => l.good), rf = ARM.test(c) && !/^Rune(forged|mastered)/.test(b.n) && baseBy['runeforged ' + b.n.toLowerCase()];
    if (rf && lv >= 45 && (b.r || 0) <= 55) push('Verisium', 'à l\'enclume de Farrow (acte 4) : ajoute du Runic Ward sans rien perdre, les lignes restent', { tool: 1 });
    else if (rf && lv >= 45) push('Verisium', 'enclume de Farrow (acte 4) : ajoute du Runic Ward contre une part des défenses. Regarde l\'aperçu avant de payer', { opt: 1 });
    if (sk < mx) push('Artificer\'s Orb', `ajoute une socket (${sk} sur ${mx})`);
    if (sk || mx) rune();
    const J = /^(Ring|Amulet)$/.test(c), tool = ARM.test(c) ? 'Armourer\'s Scrap' : CAST.test(c) ? 'Arcanist\'s Etcher' : J ? '' : /Belt|Quiver/.test(c) ? '' : 'Blacksmith\'s Whetstone';
    if (tool && q < 20) push(tool, `qualité ${q} sur 20`, { many: 1, n: 20 - q });
    if (J && lv >= 60 && !q) { const T = {}; for (const l of gE) { const d = l.m && Object.values(DB.mods).find(m => m.x === l.m.x); for (const g of (d && d.tg) || []) if (CAT[g]) T[g] = (T[g] || 0) + l.o.w; } const k = Object.keys(T).sort((a, z) => T[z] - T[a])[0]; if (k) push(CAT[k], 'augmente tes meilleures lignes, jusqu\'à 20 de qualité', { many: 1, n: 20 }); }
    const rolls = gE.map(l => { const M = [...l.a.lines.join(' ').matchAll(/(-?[\d.]+)\((-?[\d.]+)-(-?[\d.]+)\)/g)].filter(m => +m[3] !== +m[2]); return M.length ? M.reduce((a, m) => a + (m[1] - m[2]) / (m[3] - m[2]), 0) / M.length : null; }).filter(x => x != null), av = rolls.length ? rolls.reduce((a, x) => a + x, 0) / rolls.length : 1;
    if (av < 0.4 && rolls.length > 1) push('Divine Orb', `relance les valeurs, les tiennes sont basses (${Math.round(av * 100)} % du maximum)`, { opt: P('Divine Orb').v > bdg * 0.5 ? 1 : 0 });
    if (lv >= 65) {
      const inf = ARM.test(c) ? 'Vaal Armourer\'s Infuser' : CAST.test(c) ? 'Vaal Arcanist\'s Infuser' : J ? 'Vaal Catalysing Infuser' : /Belt|Quiver/.test(c) ? '' : 'Vaal Blacksmith\'s Infuser';
      push('Hinekora\'s Lock', 'montre le résultat de la prochaine currency avant de l\'utiliser', { opt: 1 });
      if (inf && q >= 20) push(inf, 'jusqu\'à 10 de qualité en plus, avec un risque de corrompre l\'objet', { opt: 1, risk: 1 });
      if (R.rar === 'Rare') push('Divine Orb', 'multiplie chaque ligne par 0,78 à 1,22, puis bloque l\'objet', { omen: 'Omen of Sanctification', opt: 1, risk: 1 });
    }
    // corruption : toujours la toute dernière étape, jamais comptée dans les chemins ; résultats possibles selon le type d'objet
    push('Vaal Orb', 'corrompt l\'objet, résultat au hasard', { opt: 1, risk: 1, last: 1, outs: ['rien ne change', R.rar === 'Normal' ? '' : '1 à 3 lignes sont remplacées au hasard, même tes meilleures', 'un enchantement de corruption s\'ajoute', rs === 'armour' || rs === 'weapon' ? 'une socket s\'ajoute, même au-delà du maximum' : rs === 'wand' || rs === 'staff' ? 'la qualité monte' : ''].filter(Boolean) });
    return { out, opt };
  }
  window.CRAFTP = { price: (n, P) => priceIn(P || null)(n), finish, runeFx, strongFor, plan, planAsync, html, waysHtml, potential, targets, findBase, info: (n, ilvl) => { const b = baseBy[String(n || '').toLowerCase()]; return b && window.NOTE ? baseInfo(b, ilvl) : null; } };
})();
