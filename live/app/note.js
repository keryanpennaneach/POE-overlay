// Note /100 d'un objet : la qualité de ses lignes, pas les stats du perso à un instant donné.
// Chaque objet a 3 préfixes et 3 suffixes. Une ligne rapporte son poids pour le build × sa qualité (tier + position du jet dans l'intervalle).
// 100 = l'objet parfait du jeu. Une ligne sans intérêt perd ses points ; une place libre en garde une partie, le potentiel (r.pot), selon la base, le niveau de l'objet et les autres lignes. Le niveau du perso ne change que le repère « maximum à ton niveau ».
(() => {
  const C = window.CRAFT, D = window.NOTEDATA || { bases: {}, gems: {} }; if (!C) return;
  const CLS = { Bows: 'arme', Crossbows: 'arme', Wands: 'arme', Staves: 'arme', Sceptres: 'arme', Quarterstaves: 'arme', Spears: 'arme', Flails: 'arme', Talismans: 'arme', Daggers: 'arme', Claws: 'arme', Traps: 'arme', Quivers: 'carquois', Shields: 'carquois', Bucklers: 'carquois', Foci: 'carquois', Helmets: 'casque', 'Body Armours': 'torse', Gloves: 'gants', Boots: 'bottes', Amulets: 'amulette', Rings: 'anneau1', Belts: 'ceinture' };
  const slotOf = cls => CLS[cls] || (/Maces|Swords|Axes/.test(cls) ? 'arme' : /Shield|Targe/.test(cls) ? 'carquois' : '');
  const baseBy = {}; for (const b of C.bases) baseBy[b.n.toLowerCase()] = b;
  const stage = () => (window.OV_LV || window.OV_LEVEL || 100) < 55 ? 'camp' : window.OV_STAGE || 'camp';
  // texte d'une ligne sans ses nombres : « 12(11-13)% increased Attack Speed » → « #% increased attack speed »
  const bare = l => String(l).replace(/\s*\((?:implicit|rune|enchant|crafted|desecrated|fractured|augmented)\)\s*$/i, '').trim();
  const tpl = l => bare(l).replace(/(-?\d+(?:\.\d+)?)?\((-?[\d.]+)-(-?[\d.]+)\)/g, '#').replace(/-?\d+(?:\.\d+)?/g, '#').replace(/\s+/g, ' ').toLowerCase().replace(/^\+/, '').trim();

  // ---- profil du build : A attaque, S sort, M sbires ; éléments F C L P X ----
  const WK = { Wands: 'S', Staves: 'S', Sceptres: 'M', Bows: 'Ap', Crossbows: 'Ap', Spears: 'Ap' };
  const seen = new WeakMap();
  function codeOf(s) {
    if (s && s.noteCode) return s.noteCode; const AL = s && window.ALLY && window.ALLY.st(s); if (AL && AL.on) return 'MQ' + (AL.sturdy ? 'T' : '');
    const B = (window.BUILDS || {})[window.BUILD_CUR], g = B && B.data && B.data.gems; let n = '';
    if (B && B.note && B.note.main) n = B.note.main;
    else if (g && g.length) { const b = g[g.length - 1]; n = b.main || Object.keys(b.w || {})[0] || ''; }
    if (!D.gems[n] && s && s.pob && D.gems[s.pob.main]) n = s.pob.main;
    if (D.gems[n]) return D.gems[n];
    // pas de sort principal connu : ce que dit le profil du build (profil.js), sinon l'arme portée
    if (s && window.PROFIL) { let M = seen.get(s); if (!M || M.b !== window.BUILD_CUR) { let P = null; try { P = window.PROFIL.profil(s); } catch (e) {} M = { b: window.BUILD_CUR, c: P && P.kind ? P.kind.toUpperCase() + (P.melee ? 'm' : '') + (P.proj ? 'p' : '') + String(P.el || '').toUpperCase() : '' }; seen.set(s, M); } if (M.c) return M.c; }
    const c = ((((s && s.items) || {}).arme || '').match(/^Item Class: (.+)$/m) || [])[1]; return c ? WK[c.trim()] || 'Am' : 'A';
  }
  function profile(s) { s = s || (typeof S0 !== 'undefined' && S0) || null; const z = codeOf(s); return { N: /^AmP$/.test((s || {}).noteCode || '') ? null : s && s.pob ? (s.pob.base || {}).N || null : window.OV_N || null, code: z, A: z[0] === 'A', S: z[0] === 'S', M: z[0] === 'M', sq: /^MQ/.test(z), sturdy: /^MQT/.test(z), melee: /m/.test(z), proj: /p/.test(z), el: z.replace(/[^FCLPX]/g, '') }; }

  // ---- poids de chaque ligne (0 = inutile, 10 = la meilleure ; 14 pour la vitesse des bottes) ----
  const EL = { fire: 'F', cold: 'C', lightning: 'L', physical: 'P', chaos: 'X' }, FREL = { fire: 'feu', cold: 'froid', lightning: 'foudre', physical: 'physiques', chaos: 'chaos', elemental: 'élémentaires', armour: 'Armure', evasion: 'Évasion', 'energy shield': 'Bouclier' };
  const W = [   // [ligne, nom court, poids(profil, emplacement, étape, élément)]
    [/^allies in your presence/, 'Bonus aux alliés', p => p.M ? 6 : 0.3],
    [/level of all minion/, 'Niveaux de sbires', p => p.sq ? 2 : p.M ? 10 : 0],
    [/^minions.*(attack and cast speed)/, 'Vitesse des sbires', p => p.M ? 7 : 0], [/^minions deal/, 'Dégâts des sbires', p => p.M ? 8 : 0], [/^minions.*maximum life/, 'Vie des sbires', p => p.M ? 5 : 0], [/^minions.*critical/, 'Critique des sbires', p => p.M ? 5 : 0], [/^(minions|offering)/, 'Bonus aux sbires', p => p.M ? 3 : 0],
    [/level of all projectile/, 'Niveaux de projectiles', (p, s) => p.proj && !p.M ? s === 'arme' ? 8 : 10 : 0], [/level of all melee/, 'Niveaux de mêlée', (p, s) => p.A && p.melee ? s === 'arme' ? 8 : 10 : 0], [/level of all attack/, 'Niveaux d\'attaque', p => p.A ? 9 : 0],
    [/level of all (fire|cold|lightning|physical|chaos) spell/, 'Niveaux des sorts $', (p, s, t, e) => p.S && p.el.includes(EL[e]) ? 10 : 0], [/level of all spell/, 'Niveaux de sorts', p => p.S ? 10 : 0], [/level of all mark/, 'Niveaux de marque', p => p.proj ? 1.5 : 0], [/level of all|trap/, 'Bonus de piège', () => 0],
    [/extra (fire|cold|lightning|physical|chaos|elemental) damage/, 'Dégâts $ en plus', p => p.M ? 0 : 9],
    [/increased physical damage/, 'Dégâts physiques %', (p, s) => p.A ? s === 'arme' ? 10 : p.el.includes('P') ? 5 : 2 : 0],
    [/^adds # to # (fire|cold|lightning|physical|chaos) damage/, 'Dégâts $ plats', (p, s, t, e) => p.A ? 8 : 0],
    [/elemental damage with attacks/, 'Dégâts élémentaires', p => p.A ? 8 : 0], [/more spell damage/, 'Dégâts des sorts', p => p.S ? 10 : 0], [/spell damage during/, 'Dégâts des sorts (flask)', p => p.S ? 5 : 0], [/critical spell damage/, 'Dégâts critiques', p => p.S ? 6 : 0], [/increased spell damage/, 'Dégâts des sorts', p => p.S ? 8 : 0],
    [/^#% increased (fire|cold|lightning|chaos) damage/, 'Dégâts $ %', (p, s, t, e) => !p.M && p.el.includes(EL[e]) ? p.S ? 7 : 5 : 0], [/damage with bow/, 'Dégâts à l\'arc', p => p.A && p.proj ? 7 : 0], [/increased projectile damage/, 'Dégâts de projectiles', p => p.proj && !p.M ? 6 : 0], [/(projectile|arrow) speed/, 'Vitesse des projectiles', p => p.proj && !p.M ? 2.5 : 0],
    [/attack speed/, 'Vitesse d\'attaque', p => p.A ? 9 : 0], [/cast speed/, 'Vitesse d\'incantation', p => p.S ? 9 : 0],
    [/hits against you/, 'Critiques subis réduits', () => 2], [/critical hit chance for spells/, 'Chance de critique', p => p.S ? 6 : 0], [/critical hit chance for attacks/, 'Chance de critique', (p, s, t) => p.A ? t === 'camp' ? 4 : 6 : 0], [/critical hit chance/, 'Chance de critique', (p, s, t) => p.M ? 0 : t === 'camp' ? 4 : 6], [/critical damage bonus/, 'Dégâts critiques', (p, s, t) => p.M ? 0 : p.S && /attack/.test(s) ? 0 : t === 'camp' ? 4 : 6],
    [/accuracy/, 'Précision', p => p.A ? 2.5 : 0], [/fire (an |# )?additional projectile/, 'Projectile en plus', p => p.proj && !p.M ? 8 : 0], [/chain|pierce|fork/, 'Rebond ou perforation', p => p.proj && !p.M ? 3 : 0], [/additional bolt/, 'Carreaux en plus', p => p.A ? 5 : 0],
    [/maximum resist|maximum (fire|cold|lightning|chaos|elemental) resist|maximum elemental/, 'Résistance max', () => 8], [/all elemental resistances/, 'Toutes les résistances', () => 9], [/to (fire|cold|lightning) and chaos resist/, 'Rés. $ et chaos', () => 8], [/to chaos resist/, 'Rés. chaos', (p, s, t) => t === 'camp' ? 3 : 6], [/to (fire|cold|lightning) resist/, 'Rés. $', () => 7],
    [/movement speed while sprinting/, 'Vitesse de sprint', () => 2], [/reduced movement speed penalty/, 'Tirer en bougeant', p => p.proj ? 4 : 2], [/movement speed/, 'Vitesse de déplacement', () => 14],
    [/life recovery|flask life/, 'Récup. des flasks de vie', () => 3], [/mana recovery|flask mana/, 'Récup. des flasks de mana', () => 1.5], [/flask/, 'Charges de flask', () => 2.5], [/charm/, 'Bonus de charme', () => 1.5],
    [/increased maximum life/, 'Vie %', () => 9], [/maximum life/, 'Vie', () => 9], [/maximum mana/, 'Mana', p => p.S ? 4 : 2], [/mana regeneration/, 'Régén. de mana', p => p.S ? 5 : 1.5], [/mana cost/, 'Coût en mana', p => p.S ? 3 : 1], [/life regeneration|regenerate/, 'Régén. de vie', () => 2],
    [/to spirit/, 'Spirit', (p, s, t) => p.M ? 10 : t === 'camp' ? 6 : 9], [/increased spirit/, 'Spirit %', p => p.M ? 10 : 1],
    [/life per enemy hit/, 'Vie par ennemi touché', p => p.A ? 2 : 0], [/per enemy killed/, 'Vie ou mana par mort', () => 1], [/leech/, 'Vol de vie ou de mana', p => p.A ? 3 : 0], [/recouped/, 'Dégâts récupérés', () => 2],
    [/rarity of items/, 'Rareté', (p, s, t) => ({ camp: 1.5, maps: 4, end: 6 })[t]],
    [/all attributes/, 'Tous les attributs', () => 4], [/to strength/, 'Force', p => p.sturdy ? 9 : p.A && p.melee ? 3 : 1.5], [/to dexterity/, 'Dextérité', p => p.A && p.proj ? 3 : 1.5], [/to intelligence/, 'Intelligence', p => p.S || p.M ? 3 : 1.5], [/attribute requirements/, 'Exigences réduites', () => 0.5],
    [/also applies to elemental/, 'Armure contre les éléments', () => 4], [/deflection/, 'Déviation', () => 4], [/physical damage reduction/, 'Réduction physique', () => 3], [/taken as/, 'Dégâts physiques convertis', () => 3],
    [/stun threshold/, 'Seuil d\'étourdissement', () => 1], [/energy shield recharge/, 'Recharge du bouclier', () => 2], [/armour, evasion and energy shield/, 'Toutes les défenses %', () => 5], [/increased (?:global |maximum )?(armour|evasion|energy shield)/, '$ %', (p, s) => /^(casque|torse|gants|bottes|carquois)$/.test(s) ? 5 : 3], [/to (?:maximum )?(armour|evasion|energy shield)/, '$', (p, s) => /^(casque|torse|gants|bottes|carquois)$/.test(s) ? 4 : 3], [/block/, 'Blocage', () => 3],
    [/freeze buildup/, 'Accumulation de gel', p => p.el.includes('C') ? 3 : 0.3], [/chance to shock/, 'Chance d\'électrocuter', p => p.el.includes('L') ? 3 : 0.3], [/flammability|ignite magnitude/, 'Embrasement', p => p.el.includes('F') ? 3 : 0.3],
    [/presence area/, 'Zone de présence', p => p.M ? 3 : 0.3], [/(bleeding|poison|ignite|shock|chill|freeze|ailments).*on you|debuffs on you/, 'Altérations réduites', () => 1.5], [/thorns/, 'Épines', () => 0.3], [/light radius/, 'Lumière', () => 0], [/stun buildup/, 'Étourdissement', p => p.A && p.melee ? 2 : 0.5],
    [/of spells|^spell|arcane surge|infusion|curse|remnant/, 'Bonus de sorts', p => p.S ? 4 : 0.3], [/socketed augment/, 'Effet des runes', () => 4],
  ];
  const info = {};   // ce que dit le tableau pour un texte, sans le build
  function rowOf(t) { if (info[t]) return info[t]; for (const r of W) { const m = r[0].exec(t); if (m) return info[t] = { fr: r[1].replace('$', FREL[m[1]] || ''), f: r[2], e: m[1] }; } return info[t] = { fr: '', f: () => 0.5, e: '' }; }
  let wCache = {}, tCache = {}, kCache = '';
  const ctxKey = p => [window.NOEUDS ? window.NOEUDS.sig(p.N) : '', window.BUILD_CUR, p.code, stage(), ((window.BUILDS || {})[window.BUILD_CUR] || {}).own ? window.OV_LV : ''].join('|');
  function ctx(s) { const p = profile(s), k = ctxKey(p); if (k !== kCache) { kCache = k; wCache = {}; tCache = {}; } return p; }
  // poids d'une ligne simple ; la fiche du build passe devant (BUILDS[x].note, ou les stats listées par un guide importé)
  function w1(t, slot, p) {
    const k = slot + '|' + t; if (wCache[k] != null) return wCache[k];
    const st = stage(), r = rowOf(t); let w = r.f(p, slot, st, r.e); const B = (window.BUILDS || {})[window.BUILD_CUR] || {};
    for (const [stg, sl, re, v] of (B.note && B.note.w) || []) if (stg.includes(st) && (!sl || sl.includes(slot)) && re.test(t)) w = v;
    if (B.own && window.GUIDE_WANT) { const L = window.GUIDE_WANT(slot, { raw: t.replace(/#/g, '1') }) || [], i = L.findIndex(x => x[1]); if (i >= 0) w = Math.max(w, 9 - Math.min(3, i * 0.5)); }
    // ce que l'arbre rend inutile ne vaut plus rien, quoi que dise le guide
    const z = window.NOEUDS ? window.NOEUDS.factor(p.N, t) : { f: 1 }; if (z.f !== 1) w = z.f > 1 ? Math.max(w, Math.min(10, w * z.f)) : w * z.f;
    return wCache[k] = w;
  }
  const weight = (line, slotOrCls, s) => { const p = ctx(s), L = String(line).split(' / '); return Math.max(...L.map(l => w1(tpl(l), slotOf(slotOrCls) || slotOrCls, p))); };

  // ---- tiers possibles sur une base : T1 = le meilleur ----
  const ranges = x => (x.match(/\((-?[\d.]+)-(-?[\d.]+)\)|-?\d+(?:\.\d+)?/g) || []).map(z => { const m = /^\((-?[\d.]+)-(-?[\d.]+)\)$/.exec(z); return m ? [+m[1], +m[2]] : [+z, +z]; });
  const top = m => ranges(m.x).reduce((a, r) => a + r[1], 0);
  function poolsOf(b) {
    if (poolsOf.c[b.n]) return poolsOf.c[b.n];
    const G = { P: {}, S: {} }, wt = m => { for (const [k, v] of m.w) if (b.tg.includes(k)) return v; return 0; };
    for (const [id, m] of Object.entries(C.mods)) if (wt(m)) (G[m.t][m.g] = G[m.t][m.g] || []).push({ id, ...m });
    for (const s of ['P', 'S']) for (const g in G[s]) G[s][g].sort((a, c) => c.l - a.l).forEach((m, i) => m.tier = i + 1);
    return poolsOf.c[b.n] = G;
  }
  poolsOf.c = {};
  function table(name, s) {
    const b = baseBy[String(name).toLowerCase()]; if (!b) return null; const p = ctx(s); if (tCache[b.n]) return tCache[b.n];
    const G = poolsOf(b), slot = b.c === 'Ring' ? 'anneau1' : slotOf({ Bow: 'Bows', Staff: 'Staves', 'Body Armour': 'Body Armours', Focus: 'Foci', Boots: 'Boots', Gloves: 'Gloves', Quarterstaff: 'Quarterstaves' }[b.c] || (/Shield/.test(b.c) ? 'Shields' : b.c === 'Targe' ? 'Shields' : b.c + 's'));
    const pure = {}; for (const sd of ['P', 'S']) for (const L of Object.values(G[sd])) if (!/ \/ /.test(L[0].x)) { const t = tpl(L[0].x); pure[t] = Math.max(pure[t] || 0, top(L[0])); }
    const out = { P: [], S: [], slot, b };
    for (const sd of ['P', 'S']) for (const [g, L] of Object.entries(G[sd])) {
      const parts = L[0].x.split(' / ');
      // ligne double : chaque moitié compte à hauteur de ce qu'elle donne face à la ligne simple
      const w = parts.length < 2 ? w1(tpl(parts[0]), slot, p) : parts.reduce((a, x) => { const t = tpl(x), m = top({ x }); return a + w1(t, slot, p) * Math.min(1, pure[t] ? m / pure[t] : 0.4); }, 0);
      out[sd].push({ s: sd, g, w: Math.min(14, w), fr: label(L[0].x), L });
    }
    for (const sd of ['P', 'S']) out[sd].sort((a, c) => c.w - a.w);
    return tCache[b.n] = out;
  }
  const label = x => [...new Set(String(x).split(' / ').map(l => rowOf(tpl(l)).fr || bare(l).replace(/[-+]?\(?[\d.]+(-[\d.]+\))?%?\s*/g, '').slice(0, 42)))].join(' + ');
  // qualité 0 à 1 : chaque tier est une marche, le jet place la ligne dans la marche
  function q(L, tier, roll) { const n = L.length || 1, f = n <= 3 ? 0.4 : 0.1; return f + (1 - f) * Math.max(0, Math.min(1, (n - tier + roll) / n)); }

  // ---- base : dégâts ou défenses face à la meilleure du jeu, ou ligne implicite des bijoux ----
  const CASTER = /^(Wand|Staff|Sceptre|Trap)$/;
  const baseMax = b => CASTER.test(b.c) ? 0 : /^(Ring|Amulet|Belt|Quiver)$/.test(b.c) ? 10 : baseBy[b.n.toLowerCase()] && /Shield|Targe|Buckler|Focus|Helmet|Body|Gloves|Boots/.test(b.c) ? 10 : 20;
  const impW = (im, slot, p) => String(im || '').split('\n').reduce((a, l) => a + (/Charm Slot|Grants Skill|Modifiers? allowed/i.test(l) ? 0 : w1(tpl(l), slot, p)), 0);
  const impBest = {};
  function bestImp(b, slot, p, lv) { const k = kCache + '|' + b.c + '|' + lv; if (impBest[k] != null) return impBest[k]; let m = 0; for (const n in D.bases) { const x = D.bases[n]; if (x[5] === b.c && !x[3] && !x[4] && x[1] <= lv) m = Math.max(m, impW(x[2], slot, p)); } return impBest[k] = m; }
  function rollOf(line) { const R = [...String(line).matchAll(/(-?\d+(?:\.\d+)?)\((-?[\d.]+)-(-?[\d.]+)\)/g)].filter(m => +m[3] !== +m[2]).map(m => (m[1] - m[2]) / (m[3] - m[2])); return R.length ? Math.max(0, Math.min(1, R.reduce((a, v) => a + v, 0) / R.length)) : null; }
  function basePart(b, imp, slot, p) {
    const max = baseMax(b), d = D.bases[b.n]; if (!max) return { max, q: 0, name: b.n };
    if (d && d[0] != null) return { max, q: d[0], name: b.n };
    const best = bestImp(b, slot, p, 100) || 1, r = imp.map(rollOf).find(x => x != null); return { max, q: Math.min(1, impW(imp.join('\n'), slot, p) / best * (r == null ? 1 : 0.7 + 0.3 * r)), name: b.n, imp: 1 };
  }
  const bestBase = {};
  function baseCap(b, slot, p, lv) { const max = baseMax(b); if (!max) return 0; const k = b.c + '|' + b.s + '|' + lv, d = D.bases[b.n]; if (d && d[0] == null) return max * bestImp(b, slot, p, lv) / (bestImp(b, slot, p, 100) || 1); if (bestBase[k] == null) { let m = 0; for (const n in D.bases) { const x = D.bases[n], y = baseBy[n.toLowerCase()]; if (x[5] === b.c && !x[3] && !x[4] && x[1] <= lv && y && y.s === b.s) m = Math.max(m, x[0] || 0); } bestBase[k] = m; } return max * bestBase[k]; }

  // ---- lecture de l'objet copié ----
  function findBase(text) { const L = String(text).replace(/\r/g, '').split('\n').slice(0, 6).map(l => l.trim().toLowerCase().replace(/^(superior|exceptional) /, '')); for (let i = L.length - 1; i >= 0; i--) if (baseBy[L[i]]) return baseBy[L[i]]; let best = null; for (const l of L.slice(2)) for (const n in baseBy) if ((' ' + l + ' ').includes(' ' + n + ' ') && (!best || n.length > best.n.length)) best = baseBy[n]; return best; }
  function lines(text) {
    const L = String(text).replace(/\r/g, '').split('\n').map(l => l.trim()), A = [], imp = [], plain = []; let hd = false;
    for (let i = 0; i < L.length; i++) {
      const h = /^\{(.*)\}$/.exec(L[i]); if (!h) { if (!hd) plain.push(L[i]); continue; }
      const sd = /\bPrefix Modifier/.test(h[1]) ? 'P' : /\bSuffix Modifier/.test(h[1]) ? 'S' : '', out = []; while (L[i + 1] != null && L[i + 1] && !/^(\{|-{4,})/.test(L[i + 1])) out.push(L[++i]);
      if (sd) A.push({ s: sd, a: (/"([^"]*)"/.exec(h[1]) || [])[1] || '', tier: +((/\(Tier: (\d+)\)/.exec(h[1]) || [])[1] || 0), lines: out, forge: /Fractured/i.test(h[1]) || out.some(l => /\(fractured\)$/i.test(l)) }); else if (/Implicit/.test(h[1])) imp.push(...out);
    }
    return { A, imp: imp.length ? imp : plain.filter(l => /\(implicit\)$/i.test(l)), plain };
  }
  const nums = l => (bare(l).replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, '').match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
  function rollIn(m, ls) { const R = ranges(m.x), V = ls.flatMap(nums); let a = 0, n = 0; R.forEach((r, i) => { if (V[i] == null || r[1] === r[0]) return; a += Math.max(0, Math.min(1, (V[i] - r[0]) / (r[1] - r[0]))); n++; }); return n ? a / n : 1; }
  // retrouve la ligne dans les données : par son nom, sinon par son texte et sa valeur
  function match(G, T, a) {
    const t = a.lines.map(tpl).join(' / ');
    for (const e of T[a.s]) { let m = a.a && e.L.find(x => x.a === a.a && tplx(x) === t); if (!m) { const S = e.L.filter(x => tplx(x) === t); if (S.length) m = a.tier && S.find(x => x.tier === a.tier) || fit(S, a.lines); } if (m) return { e, m, L: e.L }; }
    return null;
  }
  const tplx = m => m._t || (m._t = m.x.split(' / ').map(tpl).join(' / '));
  const fit = (S, ls) => { const v = ls.flatMap(nums).reduce((a, x) => a + x, 0); return S.find(m => v >= ranges(m.x).reduce((a, r) => a + r[0], 0) - 0.01) || S[S.length - 1]; };
  let special = null;   // essence, désacralisation : lignes hors du tirage normal
  function other(a) { const t = a.lines.map(tpl).join(' / '); if (!special) { special = {}; for (const m of Object.values(C.mods)) (special[m.t + tplx(m)] = special[m.t + tplx(m)] || []).push(m); } const S = special[a.s + t]; if (!S) return null; const L = S.slice().sort((x, y) => y.l - x.l); return { m: a.a && L.find(x => x.a === a.a) || fit(L, a.lines), L }; }
  const val = ls => ls.map(l => { const c = bare(l), n = nums(l); return /^Adds/i.test(c) ? `${n[0]} à ${n[1]}` : /%/.test(c) ? n[0] + ' %' : n.length ? (/^[+\d]/.test(c) ? '+' : '') + n[0] : ''; }).filter(Boolean).join(' · ');

  function rate(text, o) {
    o = o || {}; if (!text || /^Unidentified/m.test(text)) return null;
    const rar = (/^Rarity: (\w+)/m.exec(text) || [])[1]; if (rar === 'Unique') return null;
    const b = findBase(text); if (!b) return null;
    const p = ctx(o.s), T = table(b.n, o.s), slot = T.slot, lv = Math.max(1, Math.min(100, o.lv || 100)), X = lines(text);
    let unk = 0;   // copie simple : lignes que le tirage normal ne connaît pas (désacralisation, essence), elles occupent quand même une place
    if (!X.A.length && rar !== 'Normal') for (const l of X.plain) {   // copie simple, sans les en-têtes de tiers
      if (!l || /\((rune|implicit|enchant)\)$/i.test(l) || /:/.test(l) || /^Requires/.test(l) || !/\d/.test(l)) continue; const a = { s: 'P', a: '', tier: 0, lines: [l] }; if (match(null, T, a)) X.A.push(a); else { a.s = 'S'; if (match(null, T, a)) X.A.push(a); else unk++; }
    }
    const ideal = { P: T.P.slice(0, 3).map(e => e.w), S: T.S.slice(0, 3).map(e => e.w) }, tot = [...ideal.P, ...ideal.S].reduce((a, v) => a + v, 0), off = slot === 'arme' && tot < 30, sum = Math.max(tot, off ? 30 : 1);   // arme d'un autre type que le build : elle ne peut pas monter à 100
    const B = basePart(b, X.imp, slot, p), k = (100 - B.max) / sum, rows = [];
    const room = { P: 3, S: 3 }; for (const m of X.imp.join('\n').matchAll(/([+-]\d) (Prefix|Suffix) Modifiers? allowed/g)) room[m[2][0]] += +m[1];
    for (const sd of ['P', 'S']) {
      const R = X.A.filter(a => a.s === sd).map(a => {
        const h = match(null, T, a); if (h) { const roll = rollIn(h.m, a.lines); return { s: sd, g: h.e.g, w: h.e.w, tier: h.m.tier, n: h.L.length, roll, q: q(h.L, h.m.tier, roll), fr: h.e.fr, val: val(a.lines), forge: a.forge, ls: a.lines }; }
        const z = other(a), w = Math.max(...a.lines.map(l => w1(tpl(l), slot, p))), i = z ? z.L.indexOf(z.m) : 0, roll = z ? rollIn(z.m, a.lines) : rollOf(a.lines.join(' ')) ?? 0.5;
        return { s: sd, g: z ? z.m.g : '', w, tier: a.tier || 0, n: z ? z.L.length : 1, roll, q: z ? q(z.L, i + 1, roll) : q([1], 1, roll), fr: label(a.lines.join(' / ')), val: val(a.lines), forge: a.forge, sp: 1, ls: a.lines };
      }).sort((x, y) => y.w - x.w);
      for (let i = 0; i < Math.max(3, R.length); i++) { const r = R[i] || { s: sd, free: 1, w: 0, q: 0, none: i >= room[sd] }; r.max = k * (ideal[sd][i] || 0); r.pts = Math.min(r.max, k * r.w * r.q); r.low = !r.free && r.w < 3; rows.push(r); }
      // ligne rendue inutile par l'arbre : on dit par quel nœud
      if (p.N) for (const r of R) { const z = (r.ls || []).map(l => window.NOEUDS.factor(p.N, tpl(l))).find(x => x.f === 0); if (z) r.dead = z.why; }
    }
    // place libre : ce qu'une bonne ligne y vaudrait, selon le niveau de l'objet, sa base et les lignes déjà là. Objet verrouillé = rien.
    const locked = /^(Corrupted|Mirrored|Sanctified)$/m.test(text), il = Math.max(1, Math.min(100, +((/^Item Level: (\d+)/m.exec(text) || [])[1] || lv)));
    const top1 = (e, r) => { const m = e && e.L.find(x => x.l <= il); return m ? q(e.L, m.tier, r) : 0; };
    if (!locked) {
      const bc = baseCap(b, slot, p, il), br = B.max ? Math.min(1, bc ? B.max * B.q / bc : 0) : 0.9, bf = /^(Ring|Amulet|Belt|Quiver)$/.test(b.c) ? 0.5 + 0.5 * br : Math.pow(br, 1.5);
      const has = rows.filter(r => !r.free), lq = has.length ? has.reduce((a, r) => a + Math.min(1, r.pts / Math.max(0.01, r.max * (top1(T[r.s].find(e => e.g === r.g), 1) || 1))), 0) / has.length : 0, lf = has.length ? 0.3 + 0.7 * lq : 0.4;
      for (const sd of ['P', 'S']) rows.filter(r => r.s === sd).forEach((r, i) => { if (r.free && !r.none) r.pot = r.max * 0.85 * top1(T[sd][i], 0.5) * bf * lf; });
    }
    if (unk) rows.filter(r => r.free && !r.none).sort((a, c) => (c.pot || 0) - (a.pot || 0)).slice(0, unk).forEach(r => { r.pot = 0; r.unk = 1; });
    const sumOf = f => rows.reduce((a, r) => a + f(r), 0), lim = x => Math.max(0, Math.min(100, Math.round(x))), now = lim(B.max * B.q + sumOf(r => r.pts)), v = Math.max(now, lim(B.max * B.q + sumOf(r => r.pts + (r.pot || 0)))), pot = v - now;
    if (o.quick) return { v, now, pot };
    // maximum à ce niveau, et ce qu'un bon objet trouvable aurait à la place de chaque ligne
    const at = e => { const m = e.L.find(x => x.l <= lv); return m ? q(e.L, m.tier, 1) : 0; }, mid = e => { const m = e.L.find(x => x.l <= lv); return m ? q(e.L, m.tier, 0.5) : 0; };
    const capS = sd => T[sd].map(e => e.w * at(e)).sort((a, c) => c - a).slice(0, 3).reduce((a, x) => a + x, 0), capAt = Math.round(k * (capS('P') + capS('S')) + baseCap(b, slot, p, lv)), cap = Math.max(now, capAt);
    const fix = [], used = new Set(rows.map(r => r.g).filter(Boolean)), cand = { P: T.P.filter(e => !used.has(e.g) && at(e)).sort((a, c) => c.w * mid(c) - a.w * mid(a)), S: T.S.filter(e => !used.has(e.g) && at(e)).sort((a, c) => c.w * mid(c) - a.w * mid(a)) };
    const opts = rows.filter(r => !r.forge && !r.none && !r.unk), pick = new Set();
    for (let n = 0; n < 3; n++) {
      let best = null; for (const r of opts) { if (pick.has(r)) continue; const e = cand[r.s].find(x => !fix.some(f => f.g === x.g)); const own = !r.free && T[r.s].find(x => x.g === r.g), up = own ? k * own.w * mid(own) - r.pts : 0, sw = e ? k * e.w * mid(e) - r.pts : 0, same = own && up >= sw * 0.8 && up > 0; const gain = same ? up : sw; if (gain >= 1.5 && (!best || gain > best.gain)) { const z = same ? own : e, m = z.L.find(x => x.l <= lv); best = { gain, r, how: r.free ? 'add' : same ? 'up' : 'swap', g: z.g, s: r.s, fr: z.fr, tier: m.tier, x: m.x }; } }
      if (!best) break; pick.add(best.r); fix.push(best);
    }
    // arrondi : les points affichés font exactement la note
    const P = [{ pts: B.max * B.q, B: 1 }, ...rows], share = (L, f, tot) => { let left = tot; L.forEach(r => { r.show = Math.floor(f(r) + 1e-9); left -= r.show; }); L.slice().sort((a, c) => (f(c) % 1) - (f(a) % 1)).forEach(r => { if (left > 0 && f(r) % 1 > 0) { r.show++; left--; } }); };
    share(P.filter(r => !r.free), r => r.pts, now); share(P.filter(r => r.free), r => r.pot || 0, pot);
    // le mot : ce qu'il vaut maintenant face au maximum de ton niveau, ou tout compris face au maximum du jeu si l'objet est de plus haut niveau
    const capI = il <= lv ? cap : 100 - B.max + baseCap(b, slot, p, il), rel = Math.max(cap ? now / cap : 0, Math.min(1, capI ? (il > lv ? v : now + pot / 2) / capI : 0));
    return { v, now, pot, hi: pot >= 25 && v >= 60, il, cap, rel, lab: rel >= 0.65 ? 'Excellent' : rel >= 0.45 ? 'Bon' : rel >= 0.28 ? 'Moyen' : 'Faible', col: rel >= 0.45 ? 'g' : rel >= 0.28 ? 'm' : 'b', lv, rar, off, base: { name: b.n, pts: P[0].show, max: B.max, imp: B.imp }, rows, fix, locked, det: rows.filter(r => !r.free).map(r => ({ l: r.fr, w: r.w, tier: r.tier })) };
  }
  // jets d'un unique : où ils se placent entre le minimum et le maximum
  function uniqueRolls(text) { if (!/^Rarity: Unique/m.test(text || '')) return null; const R = String(text).split('\n').filter(l => !/\((rune|enchant)\)$/i.test(l.trim())).map(rollOf).filter(x => x != null); return R.length ? Math.round(R.reduce((a, v) => a + v, 0) / R.length * 100) : null; }
  window.NOTE = { rate, table, weight, q, profile, uniqueRolls, label, slotOf };
  if (window.CRAFTUI) { window.CRAFTUI.weight = weight; window.CRAFTUI.score = (t, lv) => rate(t, { lv }); }
})();
