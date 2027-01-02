// Ce que le build demande de poser dans le dossier du jeu : fichier Build Planner et règles du filtre (écrits par poser.js).
// Tout vient du guide ; ce qui est déduit de la classe ou de l'arme est noté dans « sup » et affiché « supposé ».
(() => {
  const I = window.BUILDIDS, P = window.PROFIL, arr = x => Array.isArray(x) ? x : [], obj = x => typeof x === 'string' ? { id: x } : x && typeof x === 'object' ? x : {};
  const iv = x => { const l = x && x.level_interval, n = v => Math.max(1, Math.min(100, Math.round(+v) || 1)); return Array.isArray(l) ? [n(l[0]), l.length > 1 ? n(l[1]) : 100] : typeof l === 'number' ? [n(l), 100] : null; };
  const tail = id => String(id || '').split('/').pop(), gname = id => { const g = I.gems[tail(id)]; return g ? g[0].replace(/:? ?\{0\}/, '') : tail(id); };

  // ---- fichier Build Planner : celui du guide, ou une seule version réunie quand le guide est découpé par niveaux ----
  function plan(B) {
    const S = B.parts, one = S.length === 1, b0 = S[0].b, ids = b0.skills.map(x => obj(x).id), rep = ids.length !== new Set(ids).size && b0.skills.every(x => iv(obj(x)));
    const head = { name: (one ? b0.name : B.name) || B.name, author: b0.author || '', link: B.link || b0.link || '', ascendancy: S.filter(x => x.R[0] <= 100).map(x => x.b.ascendancy).reverse().find(Boolean) || '' };
    if (one && !rep) return { ...head, passives: b0.passives, skills: b0.skills, inventory_slots: b0.inventory_slots };
    const cut = (x, R) => { const q = iv(x) || [1, 100], a = Math.max(q[0], R[0]), z = Math.min(q[1], R[1]); return a <= z ? [a, z] : null; };
    const add = (L, a, z) => { L.push([a, z]); L.sort((x, y) => x[0] - y[0]); for (let i = 1; i < L.length;) if (L[i][0] <= L[i - 1][1] + 1) { L[i - 1][1] = Math.max(L[i - 1][1], L[i][1]); L.splice(i, 1); } else i++; };
    const sk = new Map(), ps = new Map(), inv = [], start = new Set(Object.values(window.ASCDATA || {}).flatMap(t => t.nodes.filter(n => n.t === 0).map(n => n.k)));
    for (const { b, R } of S) {
      for (const x0 of b.skills) { const x = obj(x0), r = cut(x, R); if (!r || !x.id) continue; const o = sk.get(x.id) || { id: x.id, r: [], s: new Map() }; sk.set(x.id, o); add(o.r, ...r);
        for (const y0 of arr(x.support_skills)) { const y = obj(y0), t = cut(y, r); if (t && y.id) { const l = o.s.get(y.id) || []; o.s.set(y.id, l); add(l, ...t); } } }
      for (const x0 of b.passives) { const x = obj(x0), r = cut(x, R); if (!r || !x.id) continue; const k = x.id + '|' + (x.weapon_set || ''), o = ps.get(k); if (!o) ps.set(k, { ...x, level_interval: r }); else o.level_interval = [Math.min(o.level_interval[0], r[0]), Math.max(o.level_interval[1], r[1])]; }
      for (const x0 of b.inventory_slots) { const x = obj(x0), r = cut(x, R); if (r) inv.push({ ...x, level_interval: r }); }
    }
    // une pièce se porte jusqu'à la suivante du guide : pas de trou au début d'un acte
    for (const k of new Set(inv.map(x => x.inventory_id))) if (!/^(Flask|Charm)/.test(k)) { const L = inv.filter(x => x.inventory_id === k).sort((a, b) => a.level_interval[0] - b.level_interval[0]); L.forEach((x, i) => { const n = L.slice(i + 1).find(y => y.level_interval[0] > x.level_interval[1]); if (n && !L.some(y => y !== x && y.level_interval[0] <= x.level_interval[1] + 1 && y.level_interval[1] > x.level_interval[1])) x.level_interval[1] = n.level_interval[0] - 1; }); }
    for (const o of ps.values()) if (start.has(o.id)) o.level_interval = [1, 100];
    const skills = [...sk.values()].map(o => {
      const lo = o.r[0][0], hi = o.r[o.r.length - 1][1], cuts = new Set([lo]); for (const l of o.s.values()) for (const [a, z] of l) { cuts.add(a); if (z < hi) cuts.add(z + 1); }
      const T = [...cuts].sort((a, b) => a - b).map(a => `<gold>{Niv. ${a}} : ${[...o.s].filter(([, l]) => l.some(r => a >= r[0] && a <= r[1])).map(([id]) => gname(id)).join(' + ') || 'sans support'}`);
      return { id: o.id, level_interval: [lo, hi], additional_text: T.join('\n'), support_skills: [...o.s].flatMap(([id, l]) => l.map(r => ({ id, level_interval: r }))) };
    });
    return { ...head, passives: [...ps.values()], skills, inventory_slots: inv };
  }

  // ---- filtre : armes, bases, uniques et types d'armure du guide, campagne et endgame ----
  let BASE = null; const base = n => { if (!BASE) { BASE = new Map(); for (const b of (window.CRAFT || {}).bases || []) BASE.set(b.n.toLowerCase(), b); } return BASE.get(String(n || '').toLowerCase()); };
  const AT = { Str: 'Armour', Dex: 'Evasion', Int: 'Energy Shield' }, SL = { Helm1: 'Helmets', BodyArmour1: 'Body Armours', Gloves1: 'Gloves', Boots1: 'Boots' };
  const SH = { Armour: 'Tower Shields', 'Armour/Evasion': 'Targes', 'Armour/Energy Shield': 'Crest Shields', Evasion: 'Bucklers' };
  const CLS = { Warrior: 'Armour', Ranger: 'Evasion', Huntress: 'Evasion', Monk: 'Evasion/Energy Shield', Mercenary: 'Armour/Evasion', Duelist: 'Armour/Evasion', Witch: 'Energy Shield', Sorceress: 'Energy Shield', Druid: 'Armour/Energy Shield', Shadow: 'Evasion/Energy Shield' };
  const baseCls = c => (Object.values(window.ASCDATA || {}).find(t => t.n === c) || { c }).c || '';   // après l'ascension, le journal donne « Deadeye » au lieu de « Ranger »
  const wcls = c => c === 'Shields' ? Object.values(SH).slice(0, 3) : [c], plur = c => /^(Tower|Crest) Shield$|^Targe$/.test(c) ? c + 's' : P.plural(c);
  const clean = t => String(t || '').replace(/<[^<>{}]*>\{([^{}]*)\}/g, '$1').replace(/<[^<>]*>/g, '').trim();
  const ALL = Object.values(SL), LV = Array.from({ length: 100 }, (_, i) => i + 1), flatD = d => d === 'Evasion' ? [d, 'Evasion/Energy Shield'] : [d];
  // niveau par niveau : ce que le guide demande, puis ce qu'il ne dit pas (déduit, noté dans « sup »)
  function filt(B, s0) {
    const s = { charClass: s0.charClass, weap: s0.weap, items: {}, setup: {} };   // ce que la personne porte ne compte pas : le filtre ne doit pas changer à chaque objet
    const T = new Map(), sup = [], M = s.weap || {}, U = (window.GEMTAGS || {}).u || {}, u = [], fill = [], ok = [], keep = new Set(), put = (L, x) => { if (x && !L.includes(x)) L.push(x); }, parts = B.parts || [];
    const on = (k, a, z) => { let L = T.get(k); if (!L) T.set(k, L = []); for (let i = a; i <= z; i++) L[i] = 1; }, cov = { arme: [], off: [], un: {} }, D = Object.fromEntries(ALL.map(c => [c, []]));
    for (const { b, R } of parts) for (const x0 of b.inventory_slots) {
      const x = obj(x0), q = iv(x) || [1, 100], a = Math.max(q[0], R[0]), z = Math.min(q[1], R[1]), slot = String(x.inventory_id || ''); if (a > z || !/^(Weapon|Offhand|Helm|BodyArmour|Gloves|Boots|Ring|Amulet|Belt)\d$/.test(slot)) continue;
      const txt = clean(x.additional_text), n = x.unique_name ? '' : txt.split(/\r?\n/)[0].trim(), c = /^([A-Za-z ]+?) ((?:(?:Str|Dex|Int) )*)\d+\w*$/.exec(n), bs = !c && base(n), W = /^(Weapon|Offhand)/.test(slot);
      for (const m of txt.matchAll(/\b(?:(?:Greater|Lesser|Perfect) )?(?:Rune|Soul Core) of [A-Z][\w']+(?: [A-Z][\w']+)*|\b(?:(?:Greater|Lesser|Perfect) )?[A-Z][\w']+ Rune\b/g)) keep.add(m[0]);
      const def = bs ? bs.s : c && c[2] ? c[2].trim().split(' ').map(k => AT[k]).join('/') : '', cl = bs ? plur(bs.c) : x.unique_name ? U[x.unique_name] || '' : c ? c[1].trim() === 'Shield' ? SH[def] || 'Shields' : P.plural(c[1].trim()) : Object.keys(P.FR).includes(P.plural(n)) ? P.plural(n) : '';
      if (x.unique_name) put(u, String(x.unique_name).slice(0, 60)); else if (bs && !/^(Ring|Amulet|Belt)$/.test(bs.c)) on('b|' + bs.n, a, z);
      if (W) { if ((P.FR[cl] || Object.values(SH).includes(cl)) && cl !== 'none') { wcls(cl).forEach(y => on('w|' + y, a, z)); for (let i = a; i <= z; i++) { if (P.ARMS.includes(cl) && /^Weapon/.test(slot)) { cov.arme[i] = 1; if (P.TWO.test(cl) && /1$/.test(slot)) cov.off[i] = cov.off[i] || 1; } if (/^Offhand/.test(slot)) cov.off[i] = 1; } } }
      else if (SL[slot]) for (let i = a; i <= z; i++) { if (def && !x.unique_name) D[SL[slot]][i] = def; else if (x.unique_name) (cov.un[SL[slot]] = cov.un[SL[slot]] || [])[i] = 1; }
    }
    // arme choisie par la personne : en plus de celles du guide, à tous les niveaux
    for (const k of ['arme', 'off']) if (M[k] && M[k] !== 'none') wcls(M[k]).forEach(y => on('w|' + y, 1, 100));
    // trou entre deux pièces du guide : on porte encore la précédente ; tout au début, la première si elle arrive vite
    for (const k of ['arme', 'off']) { const g = cov[k], W1 = [...T.keys()].filter(x => x[0] === 'w' && (P.ARMS.includes(x.slice(2)) === (k === 'arme'))); if (!parts.length) continue;
      for (const l of LV) if (!g[l]) { let n = l - 1; while (n > 0 && !g[n]) n--; if (!n) { n = l + 1; while (n <= l + 10 && !g[n]) n++; if (n > l + 10 || n > 100) n = 0; } if (!n) continue; const C = W1.filter(x => T.get(x)[n]); if (C.length || k === 'off') { C.forEach(x => fill.push([x, l])); ok.push([k, l]); } } }
    fill.forEach(([x, l]) => on(x, l, l)); ok.forEach(([k, l]) => { cov[k][l] = 1; });
    for (const l of LV) { if (cov.arme[l] && cov.off[l]) continue; const p = P.profil({ ...s, stage: l < 65 ? 'camp' : 'end' }, l);
      if (!cov.arme[l] && p.arme) { wcls(p.arme).forEach(y => on('w|' + y, l, l)); if (p.src !== 'choix') put(sup, 'arme'); }
      if (!cov.off[l] && p.off && p.off !== 'none') wcls(p.off).forEach(y => on('w|' + y, l, l)); }
    // armure : sinon la suivante du guide pour cette pièce, sinon la précédente, sinon celle des autres pièces, sinon celle de la classe
    const cd = CLS[baseCls(B.cls || s.charClass)];
    for (const c of ALL) for (const l of LV) { let d = D[c][l]; if (!d) { if (l >= 65 && (cov.un[c] || [])[l]) continue;
        d = D[c].find((x, i) => x && i > l) || [...D[c]].slice(0, l).reverse().find(Boolean) || ALL.map(k => D[k][l]).find(Boolean) || ALL.map(k => D[k].find((x, i) => x && i > l)).find(Boolean) || ''; put(sup, 'armure'); if (!d && cd) { flatD(cd).forEach(y => on(`d|${y}|${c}`, l, l)); continue; } }
      if (d) on(`d|${d}|${c}`, l, l); }
    const cut = k => { const L = T.get(k), o = []; for (let i = 1; i <= 101; i++) if (L[i] && !L[i - 1]) o.push([i, i]); else if (!L[i] && L[i - 1]) o[o.length - 1][1] = i - 1; return o; };
    const list = h => [...T.keys()].filter(k => k.startsWith(h + '|')).flatMap(k => cut(k).map(r => [...k.split('|').slice(1), ...r])).sort((a, b) => a[a.length - 2] - b[b.length - 2] || (a[0] < b[0] ? -1 : 1));
    const lin = new Set(); for (const { b, R } of parts) if (R[0] <= 100) for (const k of b.skills) for (const y of arr(obj(k).support_skills)) { const g = I.gems[tail(obj(y).id)]; if (g && g[1] === 'S' && g[3]) lin.add(g[0]); }
    return { F: { w: list('w'), b: list('b'), d: list('d'), u, lin: [...lin], keep: [...keep] }, sup };
  }
  // build sans fichier importé (Ice Shot intégré, ou aucun build) : filtre d'après la fiche et la classe
  const stdId = s => 'x-' + (window.BUILD_CUR || 'none') + '-' + String(baseCls(s.charClass) || 'perso').toLowerCase().replace(/[^a-z]/g, '');
  const std = (B0, s) => { const B = { ...B0, id: window.BUILD_CUR || 'none' }; const c = baseCls(s.charClass) || 'perso', x = filt({ ...B, parts: [] }, s); return { id: stdId(s), name: (B.id === 'none' || !B.name ? 'Sans build' : B.name) + ' ' + c, plan: null, filt: x.F, sup: x.sup }; };
  window.POSE = { plan, filt, std, stdId, spec: (B, s) => { const x = filt(B, s); return { id: B.id, name: B.name.replace(/ · /g, ' - '), plan: plan(B), filt: x.F, sup: x.sup }; } };
})();
