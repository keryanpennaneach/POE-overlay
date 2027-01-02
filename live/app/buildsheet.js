// Transforme un guide téléchargé (fichiers .build, format officiel du jeu) en fiche de build pour l'overlay.
// Règle : ce que le fichier ne dit pas est listé dans « miss », jamais inventé.
(() => {
  const I = window.BUILDIDS, NODES = new Set(I.nodes.split(' ')), tail = id => String(id || '').split('/').pop();
  const REQ = [0, 3, 6, 10, 14, 18, 22, 26, 31, 36, 41, 46, 52, 58, 64, 66, 72, 78, 84, 90];   // niveau requis par niveau de gemme (PoB2)
  const iv = x => { const l = x && x.level_interval, n = v => Math.max(1, Math.min(100, Math.round(+v) || 1)); return Array.isArray(l) ? [n(l[0]), l.length > 1 ? n(l[1]) : 100] : typeof l === 'number' ? [n(l), 100] : null; };
  const obj = x => typeof x === 'string' ? { id: x } : x && typeof x === 'object' ? x : {};
  const arr = x => Array.isArray(x) ? x : [];
  const clean = t => String(t || '').replace(/<[^<>{}]*>\{([^{}]*)\}/g, '$1').replace(/<[^<>]*>/g, '').trim();
  // nom de gemme en 1.0 ; une compétence donnée par un objet unique porte parfois un identifiant à part
  function gem(id) { const k = tail(id), g = I.gems[k]; if (g) return [g[0].replace(/:? ?\{0\}/, ''), ...g.slice(1)]; const u = /^Unique(SkillGem.+)$/.exec(k), b = u && I.gems[u[1]]; return b ? [b[0], b[1], b[2], 1, b[4]] : null; }

  // ---- stats du stuff : même nom court que dans le reste de l'overlay, et comment la reconnaître sur ta pièce ----
  const EL = [['Fire', 'feu'], ['Cold', 'froid'], ['Lightning', 'foudre'], ['Chaos', 'chaos']];
  const STAT = [
    ['Vitesse de déplacement', /Movement (Speed|Velocity)/i], ['Vie', /to maximum Life$|^Maximum Life\b/i, /to maximum Life$/im], ['Mana', /to maximum Mana$|^Maximum Mana\b/i, /to maximum Mana$/im],
    ['Toutes les résistances', /all Elemental Resistances|Resist All Elements/i, /all Elemental Resistances/i],
    ...EL.map(([e, f]) => ['Rés. ' + f, new RegExp(`to (\\w+ and )?${e}( and \\w+)? Resistance|^${e} Damage Resistance`, 'i'), new RegExp(`to (\\w+ and )?${e}( and \\w+)? Resistance|all Elemental Resistances`, 'i')]),
    ['Spirit', /to Spirit$|^Spirit From/i, /to Spirit$|increased Spirit$/im], ['Force', /to Strength|Additional Strength/i, /to Strength|all Attributes/i], ['Dextérité', /to Dexterity|Additional Dexterity/i, /to Dexterity|all Attributes/i], ['Intelligence', /to Intelligence|Additional Intelligence/i, /to Intelligence|all Attributes/i], ['Attributs', /to all Attributes/i],
    ['Dégâts physiques %', /increased Physical Damage$/i, /increased Physical Damage/i],
    ['Dégâts physiques plats', /Adds? .*Physical Damage|Added Physical Damage/i, /Adds .*Physical Damage/i], ...EL.map(([e, f]) => [`Dégâts de ${f} plats`, new RegExp(`Adds? .*${e} Damage|Added ${e} Damage`, 'i'), new RegExp(`Adds .*${e} Damage`, 'i')]),
    ["Vitesse d'attaque", /Attack Speed/i], ["Vitesse d'incantation", /Cast Speed/i], ['Chance de critique', /Critical (Hit|Strike) Chance/i], ['Dégâts critiques', /Critical (Damage Bonus|Strike Multiplier)/i], ['Précision', /Accuracy Rating/i],
    ['Niveaux de mêlée', /Level of all Melee/i], ['Niveaux de projectile', /Level of all Projectile/i], ["Niveaux d'attaque", /Level of all Attack/i], ['Niveaux de sbires', /Level of all Minion|^Minion Skill Gem Level/i, /Level of all Minion/i], ['Niveaux de sorts', /Level of all .*Spell/i],
    ['Dégâts des sorts', /increased Spell Damage/i], ['Rareté des objets', /Rarity of Items/i], ['Vol de vie', /Leech/i], ['Régénération de vie', /Life Regeneration/i], ['Dégâts élémentaires', /Elemental Damage with Attack/i],
    ...EL.map(([e, f]) => [`Dégâts de ${f} %`, new RegExp(`increased ${e} Damage$`, 'i')]),
    ['Armure contre les éléments', /of Armour also applies/i], ['Armure, évasion et bouclier', /Armour, Evasion and Energy Shield/i], ['Armure et évasion', /increased Armour and Evasion/i, /increased Armour and Evasion|Armour and Evasion/i],
    ['Armure', /to Armour$|increased Armour$|^Armour\b/i, /Armour/i], ['Évasion', /to Evasion Rating$|increased Evasion|^Evasion\b/i, /Evasion/i], ["Bouclier d'énergie", /Energy Shield/i],
  ];
  const norm = l => l.replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, '').replace(/\s*\((implicit|rune|enchant|crafted|desecrated|fractured|augmented)\)\s*$/i, '').replace(/[-+]?\d+(\.\d+)?/g, '#').replace(/\s+/g, ' ').trim().toLowerCase();
  const inItem = (raw, w) => { if (w[1]) return w[1].test(raw); return String(raw || '').split(/\r?\n/).some(l => norm(l) === w[2]); };
  function wants(lines) {
    const out = [];
    for (const l0 of lines) {
      const l = l0.replace(/^\s*\d+\.\s+/, '').trim(); if (!l) continue;
      const s = /^(Allies|Minions?\b(?! Skill Gem Level))/i.test(l) ? null : STAT.find(x => x[1].test(l)), w = s ? [s[0], s[2] || s[1], ''] : [l.replace(/[-+]?\d+(\.\d+)?%?\s*/g, '').replace(/[:\s]+$/, '').slice(0, 60) || l.slice(0, 60), null, norm(l)];
      if (!out.some(o => o[0] === w[0])) out.push(w);
    }
    return out.slice(0, 8);
  }
  const SLOT = { Weapon1: 'arme', Offhand1: 'carquois', Helm1: 'casque', BodyArmour1: 'torse', Gloves1: 'gants', Boots1: 'bottes', Amulet1: 'amulette', Belt1: 'ceinture', Ring1: 'anneau1', Ring2: 'anneau2' };
  const SET2 = { Weapon2: 'arme', Offhand2: 'carquois' };
  function gearList(b, R) {
    return arr(b.inventory_slots).map(obj).map(x => {
      const L = clean(x.additional_text).split(/\r?\n/).map(t => t.trim()).filter(Boolean), uniq = String(x.unique_name || '').slice(0, 60), isStat = t => /^\d+\.\s/.test(t) || /:\s*[-+\d]/.test(t);
      const code = /^(\w+ )((Str|Dex|Int) )*\d+\w*$/.test(L[0] || '');      // nom interne (« Helmet Dex 1 ») : pas un nom de base
      const base = uniq ? uniq + ' (unique)' : L[0] && !code && !isStat(L[0]) ? L[0].slice(0, 60) : '', r = iv(x) || [1, 100];
      return { s: SLOT[x.inventory_id] || '', s2: SET2[x.inventory_id] || '', id: String(x.inventory_id || ''), base, uniq: !!uniq, w: wants(L.filter((t, i) => isStat(t))), from: Math.max(r[0], R[0]), to: Math.min(r[1], R[1]), dated: !!iv(x) };
    }).filter(x => x.from <= x.to);
  }
  // pièce du guide pour ce niveau : celle en cours, sinon aucune (on ne prend pas celle d'un autre moment sans le dire)
  function pieceAt(G, s, lv) { const L = G.filter(x => x.s === s); return L.filter(x => lv >= x.from && lv <= x.to).sort((a, b) => b.from - a.from)[0] || null; }
  const STAGE_LV = { camp: lv => Math.min(lv, 64), maps: lv => Math.max(75, Math.min(lv, 84)), end: lv => Math.max(lv, 90) };
  const BK = { arme: 'arme', carquois: 'carquois', casque: 'casque', torse: 'torse', gants: 'gants', bottes: 'bottes', amulette: 'amulette', anneau1: 'anneau1', anneau2: 'anneau2', ceinture: 'ceinture' };
  function recFor(G, lv) {
    const R = {};
    for (const st in STAGE_LV) {
      const l = STAGE_LV[st](lv), o = R[st] = {};
      for (const s in BK) {
        const p = pieceAt(G, s, l), nx = !p && G.filter(x => x.s === s && x.from > l).sort((a, b) => a.from - b.from)[0], s2 = G.find(x => x.s2 === s && l >= x.from && l <= x.to);
        o[s] = [p ? p.base || 'Base au choix' : 'Pas dans le guide', p ? p.w.map(w => w[0]).join(', ') || (p.uniq ? '' : 'stats pas indiquées') : nx ? `Le guide commence au niveau ${nx.from} : ${nx.base || 'base au choix'}` : 'Le guide ne dit rien pour cette pièce.', [nx ? `Niveau ${nx.from} : ${nx.base || 'base au choix'}` : '', s2 && s2.base ? `Deuxième set d'armes : ${s2.base}` : ''].filter(Boolean).join(' · ')];
      }
    }
    return R;
  }

  // ---- paliers de gemmes ----
  function skillRows(b, R) {
    return arr(b.skills).map(obj).map(x => {
      const g = gem(x.id), own = iv(x), lo = own ? own[0] : g && !g[3] && g[1] !== 'S' ? REQ[Math.min(20, Math.max(1, g[2] || 1)) - 1] || 1 : 1;
      return { id: tail(x.id), g, dated: !!own, from: Math.max(lo, R[0]), to: Math.min(own ? own[1] : 100, R[1]), sup: arr(x.support_skills).map(obj).map(y => { const q = iv(y); return { id: tail(y.id), g: gem(y.id), from: q ? q[0] : 1, to: q ? q[1] : 100 }; }) };
    }).filter(x => x.from <= x.to);
  }
  // le fichier range au même endroit les supports d'un sort et les compétences mises dans une gemme méta (Summon Squire, Cast on…) :
  // on les sépare, et on écarte ce qui ne peut pas aller là
  function sortOut(ord, no) {
    const F = window.GEMFIT, top = new Set(ord.map(x => x.g[0])), out = [];
    for (const x of ord) {
      const host = x.g[0], S = x.sup.filter(u => u[1] === 'S'), N = S.map(u => u[0]), rest = [], own = [], put = [];
      S.forEach(u => (F.fits(u[0], host, N) === false ? rest : own).push(u));
      x.sup.filter(u => u[1] !== 'S').forEach(u => { if (F.holds(host, u[0]) === false) { no.push([u[0], host]); return; } put.push({ g: u, in: host, sup: rest.filter(z => F.fits(z[0], u[0], N, host) !== false) }); });
      rest.forEach(u => { if (!put.some(y => y.sup.includes(u))) no.push([u[0], host]); });
      out.push({ g: x.g, k: host, sup: own });
      put.forEach(y => { y.k = top.has(y.g[0]) ? `${y.g[0]}, dans ${host}` : y.g[0]; top.add(y.g[0]); out.push(y); });
    }
    return out;
  }
  function bandsOf(rows, unk, title) {
    const cuts = new Set([1]);
    rows.forEach(r => { cuts.add(r.from); cuts.add(r.to + 1); r.sup.forEach(u => { const a = Math.max(u.from, r.from), z = Math.min(u.to, r.to); if (a <= z) { cuts.add(a); cuts.add(z + 1); } }); });
    const C = [...cuts].filter(x => x <= 100).sort((a, b) => a - b), out = [];
    C.forEach((from, i) => {
      const to = i + 1 < C.length ? C[i + 1] - 1 : 100, W = [], seen = {};
      for (const r of rows) {
        if (!(r.from <= from && r.to >= from)) continue; if (!r.g) { unk.add(r.id); continue; }
        if (r.g[1] === 'S') continue;
        const sup = []; r.sup.forEach(u => { if (!(u.from <= from && u.to >= from)) return; if (!u.g) { unk.add(u.id); return; } if (!sup.some(z => z[0] === u.g[0])) sup.push(u.g); });
        if (r.g[3] && !sup.length) continue;             // donné par l'ascendance ou un objet, rien à monter dessus
        const o = seen[r.g[0]]; if (o) { if (sup.length > o.sup.length) o.sup = sup; continue; }
        W.push(seen[r.g[0]] = { g: r.g, sup });
      }
      // sort principal supposé : l'attaque ou le sort avec le plus de supports (à confirmer avec Packs / Boss)
      const pw = x => x.g[4] ? 10 + x.sup.length + (title.includes(flat(x.g[0])) ? 20 : 0) - (x.g[3] ? 3 : 0) : 0, first = [...W].sort((a, b) => pw(b) - pw(a))[0], ord = first && pw(first) ? [first, ...W.filter(x => x !== first)] : W;
      const w = {}, g = [], dans = {}, no = [], A = sortOut(ord, no); let n = 0;
      A.forEach(x => { if (x.in) dans[x.k] = x.in; if (!x.g[3]) g.push(x.in ? [++n, x.g[0], x.g[1], x.in] : [++n, x.g[0], x.g[1]]);
        // plusieurs compétences dans la même gemme : un support qui sert à toutes ne se taille qu'une fois
        const grp = x.in ? A.filter(y => y.in === x.in) : [x]; if (grp[grp.length - 1] !== x) return;
        new Set(grp.flatMap(y => y.sup)).forEach(u => { if (!u[3]) g.push([++n, u[0], 'S', grp.filter(y => y.sup.includes(u)).map(y => y.k).join(' / ')]); }); });
      [...A.filter(x => x.k === x.g[0]), ...A.filter(x => x.k !== x.g[0])].forEach(x => { w[x.k] = x.sup.map(u => u[0]); });   // ton propre sort passe avant le même donné au Squire
      const key = JSON.stringify(Object.keys(w).sort().map(k => [k, [...w[k]].sort()])), last = out[out.length - 1];
      if (last && last.key === key) { last.to = to; return; }
      out.push({ from, to, t: `Niveaux ${from} à ${to}`, key, w, g, spirit: ord.filter(x => x.g[1] === 'E').map(x => x.g[0]), lin: A.flatMap(x => x.sup.filter(u => u[3]).map(u => [u[0], x.k])), in: dans, no, main: first && pw(first) ? first.g[0] : '', note: '' });
    });
    return out.length ? out : [{ from: 1, to: 100, t: 'Tous niveaux', w: {}, g: [], spirit: [], lin: [], in: {}, no: [], main: '', note: '' }];
  }
  const list = (L, n = 3) => L.length <= n ? L.join(', ') : L.slice(0, n).join(', ') + ` et ${L.length - n} de plus`;
  function swapsOf(B) {
    const S = {};
    for (let i = 1; i < B.length; i++) {
      const a = B[i - 1].w, b = B[i].w, add = Object.keys(b).filter(k => !a[k]), rem = Object.keys(a).filter(k => !b[k]), ch = [];
      if (!Object.keys(a).length || !Object.keys(b).length) continue;
      Object.keys(b).forEach(k => { if (!a[k]) return; const p = b[k].filter(x => !a[k].includes(x)), m = a[k].filter(x => !b[k].includes(x)); if (p.length || m.length) ch.push(`${k} : ${[p.length ? 'ajoute ' + p.join(' + ') : '', m.length ? 'retire ' + m.join(' + ') : ''].filter(Boolean).join(', ')}`); });
      if (!add.length && !rem.length && !ch.length) continue;
      S[B[i].from] = [add.length ? `Ajoute ${list(add, 2)}` : rem.length ? `Retire ${list(rem, 2)}` : 'Change tes supports', [...add.map(k => `${k}${B[i].in[k] && !k.includes(', dans ') ? `, dans ${B[i].in[k]}` : ''}${b[k].length ? ` (${b[k].join(' + ')})` : ''}`), ...ch, ...(rem.length ? ['Retire ' + rem.join(', ')] : [])]];
    }
    return S;
  }
  // où placer un changement de sort dans la feuille de route : niveau → [acte, avant l'étape n°], d'après les niveaux de chaque acte
  function swapAt(S) {
    const RUN = (window.CAMPAIGN || {}).RUN || {}, A = Object.keys(RUN).map(Number).sort((a, b) => a - b).map(n => [n, +((String(RUN[n].lv).match(/\d+/g) || []).pop() || 0), RUN[n].s.length]), out = {};
    for (const l of Object.keys(S).map(Number)) { let lo = 1; for (const [n, hi, k] of A) { if (l <= hi) { out[l] = [n, Math.max(0, Math.min(k - 1, Math.floor((l - lo) / Math.max(1, hi - lo + 1) * k)))]; break; } lo = hi; } }
    return out;
  }

  // ---- ascendance : points du fichier ; un ordre seulement si les niveaux le donnent ----
  const aid = k => (/^Ascendancy([A-Za-z]+\d+b?)(?=[A-Z])/.exec(k || '') || [])[1] || '';
  function ascOf(P, want) {
    const A = window.ASCDATA || {}, cnt = {}; P.forEach(p => { const i = aid(p.id); if (A[i]) cnt[i] = (cnt[i] || 0) + 1; });
    const id = A[want] ? want : Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] || ''; if (!id) return { id: '', asc: null };
    const N = Object.fromEntries(A[id].nodes.map(n => [n.k, n])), first = {};
    P.forEach(p => { if (N[p.id] && N[p.id].t !== 0) first[p.id] = Math.min(first[p.id] || 101, p.from); });
    const K = Object.keys(first); if (!K.length) return { id, asc: null };
    // choix d'un nœud à options : connu si un nœud réservé à cette option est pris
    const opt = k => { if (!N[k].o) return {}; const v = K.map(x => N[x].v).find(x => x && x[0] === k && x[1] >= 0); return v && N[k].o[v[1]] ? { opt: v[1], ch: N[k].o[v[1]][0] } : { ch: 'le fichier ne le dit pas, regarde le guide' }; };
    const by = {}; K.forEach(k => (by[first[k]] = by[first[k]] || []).push(k));
    const G = Object.keys(by).map(Number).sort((a, b) => a - b), order = G.every(l => by[l].filter(k => !N[k].f).length <= 2);
    const asc = G.flatMap(l => by[l].sort((a, b) => N[b].t - N[a].t).map(k => ({ k, n: N[k].n, why: '', ...opt(k) })));
    return { id, asc, order, big: K.filter(k => N[k].t === 2).length };
  }

  // ---- une fiche par variante ; les variantes « niveaux 1-14, 15-21… » d'un même guide sont réunies en une seule ----
  const RANGE = n => { const m = /(?:^|[^\d.])(\d{1,3})\s*(?:-|–|—|to|à)\s*(\d{1,3})(?![\d.])/i.exec(n); if (m && +m[1] < +m[2] && +m[2] <= 100) return [+m[1], +m[2]]; const p = /(?:lvl?|level|niv\w*)\.?\s*(\d{1,3})\s*\+|(?:^|\s)(\d{1,3})\s*\+/i.exec(n), v = p && +(p[1] || p[2]); return v && v <= 100 ? [v, 100] : null; };
  const slugT = u => { const m = /\/builds\/([\w-]+)/.exec(u || ''); return m ? m[1].replace(/-(\d)-(\d)(?=-|$)/g, ' $1.$2').replace(/-/g, ' ') : ''; };
  const flat = t => t.toLowerCase().replace(/[^a-z0-9]/g, '');
  const cap = t => t && t[0].toUpperCase() + t.slice(1);
  function names(E) {
    const title = slugT(E.link) || E.title || '', ft = flat(title);
    return E.files.map(f => { const n = String(f.b.name || f.n || '').replace(/\.build$/i, '').trim(), i = n.lastIndexOf(' - '), t = i > 0 ? flat(n.slice(i + 3)) : ''; return i > 0 && t.length > 3 && ft.startsWith(t) ? n.slice(0, i).trim() : n; });
  }
  function one(E, parts, label, k) {
    const b0 = parts[0].b, unk = new Set(), P = [], rows = [], G = []; let badN = 0;
    for (const { b, R } of parts) {
      arr(b.passives).map(obj).forEach(p => { const q = iv(p) || [1, 100], a = Math.max(q[0], R[0]), z = Math.min(q[1], R[1]); if (!NODES.has(p.id)) { badN++; return; } if (a <= z) P.push({ id: p.id, from: a, to: z }); });
      rows.push(...skillRows(b, R)); G.push(...gearList(b, R));
    }
    // guide par étapes : une pièce se porte jusqu'à la suivante, pas de trou au début d'un acte
    if (parts.length > 1) for (const k of new Set(G.map(x => x.id))) { const L = G.filter(x => x.id === k).sort((a, b) => a.from - b.from); L.forEach((x, i) => { const n = L.slice(i + 1).find(y => y.from > x.to); if (n && !L.some(y => y !== x && y.from <= x.to + 1 && y.to > x.to)) x.to = n.from - 1; }); }
    const B = bandsOf(rows, unk, flat(slugT(E.link) + ' ' + E.title + ' ' + label)), A = ascOf(P, parts.filter(p => p.R[0] <= 100).map(p => String(p.b.ascendancy || '')).reverse().find(Boolean) || ''), T = P.filter(p => !/^Ascendancy/.test(p.id)), D = (window.ASCDATA || {})[A.id];
    const src = [String(E.author || b0.author || '').slice(0, 40), /mobalytics\.gg/.test(E.link || '') ? 'Mobalytics' : ''].filter(Boolean).join(', ') || 'fichier .build', dated = parts.length > 1 || rows.some(r => r.dated) || rows.some(r => r.from > 1);
    const gear = ['arme', 'casque', 'torse', 'gants', 'bottes', 'amulette', 'ceinture', 'anneau1'], camp = gear.filter(s => pieceAt(G, s, 30)).length, end = gear.filter(s => pieceAt(G, s, 90)).length;
    const some = B.some(x => Object.keys(x.w).length), miss = [];
    if (!some) miss.push('les gemmes');
    else {
      miss.push('les combos et le sort principal');
      if (parts.length === 1) miss.push('à quel niveau ajouter chaque support : tu vois ceux du build terminé');
    }
    if (!A.asc) miss.push("l'ascendance"); else if (!A.order) miss.push("l'ordre des points d'ascendance");
    if (!end && !camp) miss.push('le stuff'); else if (camp < 3) miss.push('le stuff pour la campagne'); else if (end < 3) miss.push("le stuff d'endgame");
    B.forEach(x => {
      const no = !Object.keys(x.w).length;
      x.note = (no ? `Cette version du guide ne donne pas de gemmes pour ces niveaux. S'il y en a une autre, prends-la dans « Changer de build ».` : `Gemmes du guide (${src}).${x.main ? ` Sort principal supposé : ${x.main}.` : ''}`) + (x.lin.length ? ` Supports de lignée, à acheter ou trouver : ${x.lin.map(l => `${l[0]} (sur ${l[1]})`).join(', ')}.` : '')
        + Object.entries(x.in).map(([k, h]) => ` ${k.split(', dans ')[0]} est une compétence à mettre dans ${h}${x.w[k].length ? `, avec ${x.w[k].join(' et ')}` : ''}.`).join('')
        + (x.no.length ? ` Laissé de côté, car incompatible : ${x.no.map(l => `${l[0]} (sur ${l[1]})`).join(', ')}.` : '');
    });
    const S = swapsOf(B), treeAt = lv => { const now = T.filter(p => lv >= p.from && lv <= p.to), next = T.filter(p => p.from > lv); return [...new Set([...now, ...next].map(p => p.id))]; };
    const none = window.BUILDS && window.BUILDS.none, gen = 'Le fichier donne des pièces exemples, pas un ordre de priorité. Vise 75 % de résistances élémentaires.';
    const data = { gems: B, rec: recFor(G, 1), recG: { camp: camp >= 3 ? gen : 'Le guide ne donne pas de stuff de campagne : prends vie, résistances et vitesse sur les bottes.', maps: gen, end: gen }, swaps: S, swapat: swapAt(S), tree: treeAt(1), gear: none ? none.data.gear : [], diag: false,
      at: lv => ({ rec: recFor(G, lv), tree: treeAt(lv) }), piece: (s, st, lv) => pieceAt(G, s, (STAGE_LV[st] || STAGE_LV.camp)(lv)) };
    const uq = f => new Set(rows.flatMap(f)).size;
    return { id: E.id + (k ? '.' + k : ''), name: label, src, link: E.link || '', cls: D ? D.c : '', ascN: D ? D.n : '', asc: A.asc || undefined, ascU: !!A.asc && !A.order, own: E.id, parts, data,
      got: { c: uq(r => [r.g, ...r.sup.map(u => u.g)].filter(g => g && g[1] !== 'S').map(g => g[0])), s: uq(r => r.sup.filter(u => u.g && u.g[1] === 'S').map(u => u.g[0])), a: A.asc ? A.asc.length : 0, n: new Set(T.map(p => p.id)).size, g: new Set(G.filter(x => x.s && (x.base || x.w.length)).map(x => x.s)).size, lv: dated ? B.filter(x => Object.keys(x.w).length).length : 0 }, miss, unk: [...unk].map(x => x.slice(0, 60)), badN };
  }
  // ---- guide découpé par étapes (Act 1, Act 2… Early Mapping, Endgame…) : une seule fiche, qui avance avec le perso ----
  const ACTLV = [0, 1, 16, 33, 46, 54, 61, 65];   // premier niveau de chaque acte (CAMPAIGN), 65 = maps
  const ACT = n => { const m = /\bact(?:e|s|es)?\.?\s*(\d)(?:\s*(?:-|–|—|to|à|&|\+|and|et|\/|,)\s*(?:acte?\s*)?(\d)(?![\d.]))?/i.exec(n); if (m && +m[1] >= 1 && +m[1] <= 6) return [+m[1], m[2] && +m[2] > +m[1] && +m[2] <= 6 ? +m[2] : +m[1]]; return /\binterludes?\b/i.test(n) ? [5, 6] : null; };
  // nom court d'une étape : sans le titre du guide, souvent coupé, que le site répète à la fin
  const short = (E, n) => { const t = flat(E.title || ''), i = n.lastIndexOf(' - '), x = i > 0 ? flat(n.slice(i + 3)) : ''; return cap((x.length > 3 && t.startsWith(x) ? n.slice(0, i) : n).trim()).slice(0, 40); };
  function stagesOf(E, N) {
    if (E.files.length < 2) return null;
    const L = E.files.map((f, i) => { const t = short(E, N[i]), a = ACT(t); return { i, t, a, r: a ? null : RANGE(t) }; }), camp = [], end = [], out = [];
    if (!L.some(x => x.a) && L.filter(x => x.r).length < 2) { const l = L.filter(x => /level?l?ing|campaign|campagne/i.test(x.t)); if (l.length !== 1) return null; l[0].a = [1, 6]; }
    for (const x of L) {
      if (x.a) x.from = ACTLV[x.a[0]]; else if (x.r) { x.from = x.r[0]; x.top = x.r[1]; } else { end.push(x); continue; }
      camp.push(x);
    }
    // plusieurs fichiers « 65-100 » : ce sont des choix pour les maps ; des tranches qui se suivent (65-80, 81-100) restent des étapes
    const hi = camp.filter(x => x.from >= 65); if (hi.length && hi.length < camp.length && hi.some((x, j) => hi.some((y, i) => i !== j && x.from <= (y.top || 100) && y.from <= (x.top || 100)))) { for (const x of hi) { camp.splice(camp.indexOf(x), 1); end.push(x); } end.sort((a, b) => a.i - b.i); }
    camp.sort((a, b) => a.from - b.from);
    for (let k = 1; k < camp.length;) if (camp[k].from === camp[k - 1].from || camp[k - 1].top >= camp[k].from) out.push(...camp.splice(k, 1)); else k++;   // deux fichiers pour le même moment : le second reste un choix à part
    if (!camp.length || camp.length + end.length < 2) return null;
    const last = camp[camp.length - 1]; if (last.top === 100) out.push(...end.splice(0));
    camp[0].from = 1; camp.forEach((x, k) => { x.to = k + 1 < camp.length ? camp[k + 1].from - 1 : end.length ? Math.max(64, x.top || 0) : 100; }); const E0 = end.length ? last.to + 1 : 65;
    end.forEach(x => { x.from = E0; x.to = 100; x.end = 1; });
    return camp.length + end.length < 2 ? null : { S: [...camp, ...end], out, e0: end.length ? camp.length : -1 };
  }
  function staged(E, Z, title) {
    const { S, e0 } = Z, file = x => E.files[x.i].b, NONE = [101, 100], part = (x, R) => ({ b: file(x), R, t: x.t }), B = { k: '' };
    // étape d'endgame retenue (e) : elle seule compte pour les maps, les autres sont des choix de budget
    const nominal = e => S.map((x, j) => part(x, x.end && j !== e ? NONE : [x.from, x.to]));
    // ce que l'on montre : l'étape en cours (k) couvre toujours le niveau du perso, même s'il est en avance ou en retard sur son acte
    const shown = (k, lv) => { let p = 0; return S.map((x, j) => {
      if (x.end && j !== (k >= e0 ? k : e0)) return part(x, NONE);
      let a = Math.max(x.from, p + 1), z = Math.max(x.to, a); if (j < k) z = Math.min(x.to, lv - (k - j)); else if (j === k) { a = Math.max(p + 1, Math.min(x.from, lv)); z = Math.max(x.to, lv); } if (j < k && z < x.from) return part(x, NONE); if (a > 100) return part(x, NONE); z = Math.min(100, z); p = z; return part(x, [a, z]); }); };
    const auto = (act, lv, maps) => { if (e0 >= 0 && maps && (S[e0].from <= 65 || lv >= S[e0].from)) return e0; let k = 0; S.forEach((x, j) => { if (!x.end && (x.a && act ? x.a[0] <= act : x.from <= lv)) k = j; });
      while (S[k + 1] && !S[k + 1].end && lv > S[k].to + 10) k++; return k; };   // journal incomplet : bien au-dessus de l'acte connu, le niveau parle
    const focus = (k, lv) => {
      k = Math.max(0, Math.min(S.length - 1, k | 0)); const e = k >= e0 ? k : e0, key = k + '|' + lv; if (B.key === key) return B; 
      if (B.e !== e) { const X = one(E, nominal(e), title, ''); Object.assign(B, X, { e }); }
      const V = shown(k, lv), X = one(E, V, title, ''), D = X.data, cur = S[k];
      D.gems.forEach(g => { const j = V.findIndex(v => g.from >= v.R[0] && g.from <= v.R[1]); if (j >= 0) g.t = `${S[j].t} · niveaux ${g.from} à ${g.to}`; });
      // une gemme déjà taillée à une étape précédente n'est pas à refaire : chaque palier ne liste que ses nouveautés
      const had = new Set(); D.gems.forEach(g => { g.sid = 's'; g.g = g.g.filter(x => { const q = x[1] + '|' + (x[3] || ''); return !had.has(q) && had.add(q); }); });
      // changements de sorts d'une étape à l'autre : au début de l'acte
      // la coche tient à l'étape, pas au niveau affiché (il bouge avec le perso) ; l'alerte ne parle que de l'étape en cours
      D.swapk = {}; for (const l of Object.keys(D.swaps)) { const j = V.findIndex(v => +l >= v.R[0] && +l <= v.R[1]), first = j > 0 && V[j].R[0] === +l; if (first && S[j].a) D.swapat[l] = [S[j].a[0], 0]; D.swapk[l] = { k: first ? 'e' + j : l, on: j === k, z: first ? 8 : 3 }; }
      const T = B.stageTree(k).map(p => p.id).filter(id => !/^Ascendancy/.test(id)), at = D.at; D.tree = [...new Set(T)]; D.at = l => ({ ...at(l), tree: D.tree });
      Object.assign(B, { data: D, stage: k, key }); if (B.fix) B.fix(B); return B;
    };
    B.stageTree = i => arr((file(S[i] || S[0]) || {}).passives).map(obj).filter(p => NODES.has(p.id)).map(p => ({ id: p.id, set: p.weapon_set || 0 }));
    Object.assign(B, { e0, e: null, auto, focus, stages: S.map((x, j) => ({ i: j, label: x.t, act: x.a ? x.a[0] : 0, from: x.from, to: x.to, end: !!x.end })) });
    return focus(0, 1);
  }
  function sheets(E) {
    const N = names(E), Z = stagesOf(E, N); if (Z) { const t = cap(slugT(E.link) || E.title || 'Build').slice(0, 60); return [staged(E, Z, t), ...Z.out.map(x => one(E, [{ b: E.files[x.i].b, R: [1, 100] }], `${x.t} · ${t}`, 'v-' + (flat(N[x.i]).slice(0, 40) || x.i)))]; }
    return sheets0(E, N).map(B => Object.assign(B, { stages: null, stage: 0, stageTree: () => B.parts.flatMap(x => arr(x.b.passives)).map(obj).filter(p => NODES.has(p.id)).map(p => ({ id: p.id, set: p.weapon_set || 0 })) }));
  }
  function sheets0(E, N) {
    const R = N.map(RANGE), lv = E.files.map((f, i) => ({ i, R: R[i] })).filter(x => x.R).sort((a, b) => a.R[0] - b.R[0]), clash = lv.some((x, j) => j && x.R[0] <= lv[j - 1].R[1]);
    const title = cap(slugT(E.link) || E.title || 'Build').slice(0, 60), merge = lv.length > 1 && !clash, out = [];
    if (merge) out.push(one(E, lv.map(x => ({ b: E.files[x.i].b, R: x.R })), title, ''));
    E.files.forEach((f, i) => { if (merge && R[i]) return; const solo = E.files.length === 1; out.push(one(E, [{ b: f.b, R: [1, 100] }], solo ? (title && E.link ? title : cap(N[i]) || title) : `${cap(N[i]) || 'Variante ' + (i + 1)} · ${title}`, solo ? '' : 'v-' + (flat(N[i]).slice(0, 40) || i))); });
    return out;
  }
  // stats voulues sur une pièce, pour les listes ✓ / ✗ ; null = build sans fichier importé (règles habituelles)
  window.GUIDE_WANT = (slot, it) => {
    const B = (window.BUILDS || {})[window.BUILD_CUR]; if (!B || !B.own) return null;
    const p = B.data.piece(slot, window.OV_STAGE || 'camp', window.OV_LV || 1), raw = (it && it.raw) || '', has = re => re.test(raw);
    // pièce absente du guide : vie et résistances pour l'armure et les bijoux, rien pour les armes
    if (!p) return slot === 'arme' || slot === 'carquois' ? [] : [...(slot === 'bottes' ? [['Vitesse de déplacement', has(/Movement Speed/i)]] : []), ['Vie', has(/to maximum Life$/im)], ['Résistance', has(/Resistances?$/im)]];
    if (p.uniq) return [[p.base, raw.includes(p.base.replace(/ \(unique\)$/, ''))]];
    return p.w.map(w => [w[0], inItem((it && it.raw) || '', w)]);
  };
  window.BUILDSHEET = { sheets, slugT };
})();
