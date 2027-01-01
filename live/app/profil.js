// Ce que le build porte et ce qui le fait taper : type d'arme, main secondaire, attaque / sort / sbires, éléments.
// Sert aux recherches du marché, à « À améliorer » et à « Conseillé ». Chargé par l'appli et par core.js.
// Règle : quand rien ne le dit, la réponse est null et la personne choisit. On ne suppose jamais un arc.
(() => {
  const ND = typeof window !== 'undefined' ? window.NOEUDS : require('./noeuds.js'), MN = typeof window !== 'undefined' ? window.MAINS : require('./mains.js');
  const FR = { Bows: 'Arc', Crossbows: 'Arbalète', Spears: 'Lance', Flails: 'Fléau', Quarterstaves: 'Bâton de combat', Staves: 'Bâton', Wands: 'Baguette', Sceptres: 'Sceptre', Claws: 'Griffe', Daggers: 'Dague', Talismans: 'Talisman',
    'One Hand Swords': 'Épée à une main', 'Two Hand Swords': 'Épée à deux mains', 'One Hand Axes': 'Hache à une main', 'Two Hand Axes': 'Hache à deux mains', 'One Hand Maces': 'Masse à une main', 'Two Hand Maces': 'Masse à deux mains',
    Quivers: 'Carquois', Shields: 'Bouclier', Bucklers: 'Targe (Buckler)', Foci: 'Focus', none: 'Rien' };
  const OFF = ['Quivers', 'Shields', 'Bucklers', 'Foci'], ARMS = Object.keys(FR).filter(k => !OFF.includes(k) && k !== 'none');
  const TWO = /^(Crossbows|Quarterstaves|Staves|Talismans|Two Hand )/, CASTER = /^(Wands|Staves|Sceptres)$/;
  const plural = c => ({ Quarterstaff: 'Quarterstaves', Staff: 'Staves', Focus: 'Foci', Targe: 'Shields', 'Crest Shield': 'Shields', 'Tower Shield': 'Shields' }[c] || c + 's');
  const EL = { p: 'physical', f: 'fire', c: 'cold', l: 'lightning', x: 'chaos' }, ELF = { p: 'physiques', f: 'de feu', c: 'de froid', l: 'de foudre', x: 'de chaos' };

  // ---- stats du marché : [texte du site, poids, nom court, comment la lire sur une pièce, préfixe / suffixe] ----
  const N = '([\\d.]+)', S = {
    life: ['pseudo|# total maximum life', 1, 'Vie', `\\+?${N} to maximum Life`, 'P'], res: ['pseudo|#% total elemental resistance', 0.8, 'Résistances', '', 'S'], chaos: ['pseudo|#% total to chaos resistance', 0.4, 'Rés. chaos', `\\+?${N}% to Chaos Resistance`, 'S'],
    es: ['pseudo|# total maximum energy shield', 1, "Bouclier d'énergie", `\\+?${N} to maximum Energy Shield`, 'P'],
    mana: ['pseudo|# total maximum mana', 0.3, 'Mana', `\\+?${N} to maximum Mana`, 'P'], spirit: ['explicit|# to spirit', 1.5, 'Spirit', `\\+?${N} to Spirit`, 'P'],
    proj: ['explicit|# to level of all projectile skills', 30, 'Niveaux de projectile', `\\+?${N} to Level of all Projectile Skills`, 'S'], melee: ['explicit|# to level of all melee skills', 30, 'Niveaux de mêlée', `\\+?${N} to Level of all Melee Skills`, 'S'],
    as: ['explicit|#% increased attack speed', 3, "Vitesse d'attaque", `${N}% increased Attack Speed`, 'S'], crit: ['explicit|#% increased critical hit chance for attacks', 1, 'Critique', `${N}% increased Critical Hit Chance for Attacks`, 'S'],
    slvl: ['explicit|# to level of all spell skills', 30, 'Niveaux de sorts', `\\+?${N} to Level of all Spell Skills`, 'S'], msd: ['explicit|#% more spell damage', 3, 'Dégâts des sorts', `${N}% more Spell Damage`, 'P'], isd: ['explicit|#% increased spell damage', 1.3, 'Dégâts des sorts', `${N}% increased Spell Damage`, 'P'],
    cs: ['explicit|#% increased cast speed', 2.5, "Vitesse d'incantation", `${N}% increased Cast Speed`, 'S'], scrit: ['explicit|#% increased critical hit chance for spells', 0.8, 'Critique des sorts', `${N}% increased Critical Hit Chance for Spells`, 'S'],
    mlvl: ['explicit|# to level of all minion skills', 30, 'Niveaux de sbires', `\\+?${N} to Level of all Minion Skills`, 'S'], ally: ['explicit|allies in your presence deal #% increased damage', 1.3, 'Dégâts des alliés', `Allies in your Presence deal ${N}% increased Damage`, 'P'], ispi: ['explicit|#% increased spirit', 1.5, 'Spirit %', `${N}% increased Spirit`, 'P'],
  };
  for (const k in EL) { const n = EL[k], T = n[0].toUpperCase() + n.slice(1);
    S['a' + k] = [`explicit|adds # to # ${n} damage to attacks`, 0, `Dégâts ${ELF[k]} aux attaques`, `Adds ${N} to ${N} ${T} damage to Attacks`, 'P'];
    S['l' + k] = [`explicit|# to level of all ${n} spell skills`, 30, `Niveaux de sorts ${ELF[k]}`, `\\+?${N} to Level of all ${T} Spell Skills`, 'S'];
    S['i' + k] = [`explicit|#% increased ${n} damage`, 1.3, `Dégâts ${ELF[k]} %`, `${N}% increased ${T} Damage`, 'P'];
    S['e' + k] = [`explicit|gain #% of damage as extra ${n} damage`, 3, `Dégâts ${ELF[k]} en plus`, `Gain ${N}% of Damage as Extra ${T} Damage`, 'P']; }
  for (const k in S) S[k][5] = k === 'res' ? /^\+?([\d.]+)% to (?:(Fire|Cold|Lightning) Resistance|(all) Elemental Resistances|(?:Fire|Cold|Lightning) and (?:Fire|Cold|Lightning) (Resistances))$/i : new RegExp('^' + S[k][3] + '$', 'i');

  // stats utiles sur une pièce, la plus importante en premier. P = { arme, off, kind, el, proj, melee }
  // P.N : ce que l'arbre rend inutile (noeuds.js) ; ces stats sortent de la liste, et le bouclier d'énergie remplace la vie fixée à 1
  function want(slot, P) {
    P = P || {}; slot = MN.b0(slot); const N = P.N, D = k => ND.isDead(N, k), L = want0(slot, P); if (!N || P.sq && P.ally) return L;
    return [...new Set(L.map(k => k === 'life' && D('life') ? 'es' : k))].filter(k => k === 'res' ? !['fire', 'cold', 'light'].every(D) : k === 'scrit' ? !D('crit') : k === 'ispi' ? !D('spirit') : !D(k));
  }
  function want0(slot, P) {
    if (P.sq) return slot === 'amulette' ? ['life', 'res', 'spirit'] : ['life', 'res', 'chaos']; const k = P.kind, el = P.el || '', els = p => [...el].map(x => p + x), flats = [...new Set([...el.replace('x', ''), ...'clpf'])].map(x => 'a' + x), lvl = P.proj ? ['proj'] : P.melee ? ['melee'] : [];
    const spell = [...'slvl'.split(' '), ...els('l'), 'msd', 'cs', ...els('e'), 'scrit'], own = ['life', 'res', 'chaos'];
    if (slot === 'arme') return P.arme === 'Sceptres' ? (k === 's' ? ['ispi', 'mana', 'ally'] : ['mlvl', 'ally', 'ispi']) : CASTER.test(P.arme || '') ? spell : [];
    if (slot === 'carquois') return P.off === 'Quivers' ? ['proj', 'as', ...flats, 'crit'] : P.off === 'Foci' ? (k === 'm' ? ['mana', 'res', 'slvl'] : ['slvl', 'msd', 'cs', 'scrit', 'mana']) : P.off === 'Sceptres' || P.off === 'Wands' ? want0('arme', { ...P, arme: P.off }) : MN.isW(P.off) ? [] : own;
    if (slot === 'gants') return k === 'a' ? ['life', 'res', ...flats, 'as', ...(P.melee ? ['melee'] : [])] : ['life', 'res', 'mana'];
    if (/^anneau/.test(slot)) return k === 'a' ? ['life', 'res', ...flats] : k === 's' ? ['life', 'res', ...els('i'), 'cs', 'mana'] : ['life', 'res', 'mana'];
    if (slot === 'amulette') return [...(k === 'a' ? lvl : k === 's' ? ['slvl'] : k === 'm' ? ['mlvl'] : []), 'life', 'res', 'spirit', ...(k === 's' ? ['isd', 'cs'] : [])];
    if (slot === 'casque') return k === 'm' ? ['mlvl', 'life', 'res'] : own;
    return own;
  }

  const clsOf = t => ((/^Item Class: (.+)$/m.exec(t || '') || [])[1] || '').trim();
  let BASE = null;
  const baseCls = n => { if (!BASE) { BASE = {}; for (const b of (window.CRAFT || {}).bases || []) BASE[b.n.toLowerCase()] = plural(b.c); } return BASE[String(n || '').toLowerCase()] || ''; };
  // type d'une pièce de la fiche : base du jeu, unique, ou nom de type écrit en toutes lettres
  function pieceCls(p) {
    if (!p || !p.base) return ''; const n = p.base.replace(/ \(unique\)$/, ''), c = ((window.GEMTAGS || {}).u || {})[n] || baseCls(n); if (FR[c]) return c;
    return Object.keys(FR).find(k => k !== 'none' && new RegExp('\\b' + k.replace(/s$/, '').replace(/ve$/, 'ff') + 's?\\b', 'i').test(n)) || '';
  }
  // armes acceptées par une compétence ; [] = n'importe laquelle
  function needs(w) {
    const a = []; let off = ''; w = w || '';
    if (/Shield|Buckler/.test(w)) off = /Buckler/.test(w) ? 'Bucklers' : 'Shields';
    if (!/^Any/.test(w)) for (const x of w.split(/, | & /)) { const c = plural(x.replace(/^Dual (\w+)s$/, (_, y) => /Sword/.test(y) ? 'One Hand Sword' : y)); if (ARMS.includes(c) && !a.includes(c)) a.push(c); }
    return { a, off, martial: /^Any .*Martial/.test(w) };
  }
  const byClass = { Ranger: 'Bows', Deadeye: 'Bows', Pathfinder: 'Bows', Huntress: 'Spears', Amazon: 'Spears', Ritualist: 'Spears', 'Spirit Walker': 'Spears', Monk: 'Quarterstaves', Invoker: 'Quarterstaves', 'Acolyte of Chayula': 'Quarterstaves', 'Martial Artist': 'Quarterstaves', Mercenary: 'Crossbows', Tactician: 'Crossbows', Witchhunter: 'Crossbows', 'Gemling Legionnaire': 'Crossbows' };
  function profil(s, lv) {
    const AL = typeof window !== 'undefined' && window.ALLY && window.ALLY.st(s); if (!AL || !AL.on) return profil0(s, lv);
    // c'est le Squire qui tape : ses compétences disent quelle arme IL lui faut ; tes pièces à toi servent à le renforcer
    const setup = {}; for (const n of AL.sk) setup[n] = s.setup[n]; const p = profil0({ ...s, setup, weap: {}, items: {}, pob: { main: String((s.pob || {}).main || '').replace(/^Squire : /, '') } }, lv), w0 = clsOf((s.items || {}).arme), o0 = clsOf((s.items || {}).carquois), M = s.weap || {};
    return { ...p, N: (((s.pob || {}).base) || {}).N || null, arme: M.arme || w0 || p.arme, off: M.off || o0 || (TWO.test(M.arme || w0 || p.arme) ? 'none' : p.off), kind: 'm', melee: false, proj: false, sq: 1, sturdy: AL.sturdy, sqArme: clsOf(AL.items.arme) || p.arme };
  }
  function profil0(s, lv) {
    lv = lv || s.charLevel || 1;
    const id = window.BUILD_CUR || 'none', B = (window.BUILDS || {})[id] || {}, D = B.data || {}, T = (window.GEMTAGS || {}).g || {}, I = s.items || {}, M = s.weap || {};
    // compétence du guide à ce niveau ; s'il n'en donne pas encore, la prochaine
    const tx = b => [b.main, b.mb, ...(b.packs || []).slice(0, 1).map(x => x[0]), ...(b.g || []).filter(x => x[2] === 'C').map(x => x[1])], nm = b => tx(b || {}).map(n => T[n] ? n : Object.keys(T).find(k => n && String(n).startsWith(k)) || '').find(n => n && T[n][0]) || '', bands = D.gems || [], i0 = Math.max(0, bands.findIndex(b => lv >= b.from && lv <= b.to)), gm = [...bands.slice(i0), ...bands.slice(0, i0).reverse()].map(nm).find(Boolean) || '', // le sort calculé peut encore être celui de l'ancien build : il ne compte que si le guide actuel l'a, ou s'il n'y a pas de guide
      inG = n => !gm || bands.some(b => tx(b).some(x => x && (x === n || String(x).startsWith(n))) || (b.packs || []).some(x => x[0] === n)), pick = (s.pob && s.pob.main) || '', main = [inG(pick) ? pick : '', gm, ...((s.setup && Object.keys(s.setup)) || [])].find(n => n && T[n] && T[n][0]) || '';
    const tg = T[main] || ['', '', '', ''], R = needs((T[gm] || tg)[3]), st = lv < 55 ? 'camp' : s.stage || 'camp', G = (slot, stage) => D.piece ? pieceCls(D.piece(slot, stage, lv)) : '';
    // l'arme portée peut dater de l'ancien build : ignorée si elle ne va pas avec les sorts du build (arc pour un build de sorts)
    const w0 = clsOf(I.arme), worn = !gm || (T[gm][0] === 'a') !== CASTER.test(w0) ? w0 : '', wornO = clsOf(I.carquois), late = (slot) => G(slot, 'maps') || G(slot, 'end');
    let arme = '', src = '';
    const set = (c, w) => { if (!arme && FR[c]) { arme = c; src = w; } };
    set(M.arme, 'choix'); set(ARMS.includes(G('arme', st)) ? G('arme', st) : '', 'build');
    if (R.a.length) { set(R.a.includes(worn) ? worn : '', 'build'); set(R.a.length === 1 ? R.a[0] : '', 'build'); set(R.a.includes(late('arme')) ? late('arme') : '', 'build'); }
    else { set(ARMS.includes(late('arme')) ? late('arme') : '', 'build'); set(worn, 'porté'); set(tg[0] === 's' || tg[0] === 'm' ? '' : byClass[s.charClass] || '', 'classe'); }
    let off = '', srcO = ''; const so = (c, w) => { if (!off && FR[c]) { off = c; srcO = w; } };
    so(M.off, 'choix'); so(G('carquois', st), 'build'); so(R.off, 'build');
    if (arme === 'Bows') so('Quivers', 'arme'); else if (TWO.test(arme)) so('none', 'arme');
    else { so(late('carquois') === 'Quivers' ? '' : late('carquois'), 'build'); so(wornO === 'Quivers' ? '' : wornO, 'porté'); }
    // nature des dégâts : la compétence principale, sinon ce que dit l'arme
    const kind = tg[0] || (arme === 'Sceptres' ? 'm' : CASTER.test(arme) ? 's' : arme ? 'a' : '');
    return { N: (((s.pob || {}).base) || {}).N || null, arme: arme || null, off: off || null, src, srcO, opts: R.a.length > 1 ? R.a : ARMS, kind, el: tg[1] || '', proj: /P/.test(tg[2]) || (!main && /^(Bows|Crossbows)$/.test(arme)), melee: /M/.test(tg[2]), main };
  }
  // profil vu depuis un emplacement : pour le set d'armes 2, ce sont ses armes qui disent quoi chercher
  function forSlot(slot, P, items) {
    if (!MN.hand(slot) || MN.setOf(slot) === 1) return P; const a = clsOf((items || {}).arme2) || (P || {}).arme || null, o = clsOf((items || {}).carquois2);
    return { ...P, arme: a, off: o || (TWO.test(a || '') || a === 'Bows' ? a === 'Bows' ? 'Quivers' : 'none' : (P || {}).off || null) };
  }
  const API = { forSlot, FR, ARMS, OFF, TWO, CASTER, STAT: S, want, plural, profil };
  if (typeof window !== 'undefined') window.PROFIL = API; if (typeof module !== 'undefined' && module.exports) module.exports = API;
})();
