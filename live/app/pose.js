// Ce que le build demande de poser dans le dossier du jeu : fichier Build Planner et règles du filtre (écrits par poser.js).
// Tout vient du guide ; ce qui est déduit de la classe ou de l'arme est noté dans « sup » et affiché « supposé ».
(() => {
  const I = window.BUILDIDS, P = window.PROFIL, arr = x => Array.isArray(x) ? x : [], obj = x => typeof x === 'string' ? { id: x } : x && typeof x === 'object' ? x : {};
  const iv = x => { const l = x && x.level_interval, n = v => Math.max(1, Math.min(100, Math.round(+v) || 1)); return Array.isArray(l) ? [n(l[0]), l.length > 1 ? n(l[1]) : 100] : typeof l === 'number' ? [n(l), 100] : null; };
  const tail = id => String(id || '').split('/').pop(), gname = id => { const g = I.gems[tail(id)]; return g ? g[0].replace(/:? ?\{0\}/, '') : tail(id); };

  // ---- fichier Build Planner : celui du guide, ou une seule version réunie quand le guide est découpé par niveaux ----
  function plan(B) {
    const S = B.parts, one = S.length === 1, b0 = S[0].b, ids = b0.skills.map(x => obj(x).id), rep = ids.length !== new Set(ids).size && b0.skills.every(x => iv(obj(x)));
    const head = { name: (one ? b0.name : B.name) || B.name, author: b0.author || '', link: B.link || b0.link || '', ascendancy: S.map(x => x.b.ascendancy).find(Boolean) || '' };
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
  const wcls = c => c === 'Shields' ? Object.values(SH).slice(0, 3) : [c], plur = c => /^(Tower|Crest) Shield$|^Targe$/.test(c) ? c + 's' : P.plural(c);
  const clean = t => String(t || '').replace(/<[^<>{}]*>\{([^{}]*)\}/g, '$1').replace(/<[^<>]*>/g, '').trim();
  function filt(B, s0) {
    const s = { charClass: s0.charClass, weap: s0.weap, stage: s0.stage, items: {}, setup: {} };   // ce que la personne porte ne compte pas : le filtre ne doit pas changer à chaque objet
    const F = { camp: { w: [], b: [], u: [], d: {} }, end: { w: [], b: [], u: [], d: {} } }, sup = [], M = s.weap || {}, U = (window.GEMTAGS || {}).u || {}, put = (L, x) => { if (x && !L.includes(x)) L.push(x); };
    for (const { b, R } of B.parts) for (const x0 of b.inventory_slots) {
      const x = obj(x0), q = iv(x) || [1, 100], a = Math.max(q[0], R[0]), z = Math.min(q[1], R[1]), slot = String(x.inventory_id || ''); if (a > z || !/^(Weapon|Offhand|Helm|BodyArmour|Gloves|Boots|Ring|Amulet|Belt)\d$/.test(slot)) continue;
      const n = x.unique_name ? '' : clean(x.additional_text).split(/\r?\n/)[0].trim(), c = /^([A-Za-z ]+?) ((?:(?:Str|Dex|Int) )*)\d+\w*$/.exec(n), bs = !c && base(n), W = /^(Weapon|Offhand)/.test(slot);
      const def = bs ? bs.s : c && c[2] ? c[2].trim().split(' ').map(k => AT[k]).join('/') : '', cl = bs ? plur(bs.c) : x.unique_name ? U[x.unique_name] || '' : c ? c[1].trim() === 'Shield' ? SH[def] || 'Shields' : P.plural(c[1].trim()) : Object.keys(P.FR).includes(P.plural(n)) ? P.plural(n) : '';
      for (const [st, on] of [['camp', a <= 54], ['end', z >= 65]]) { if (!on) continue; const o = F[st];
        if (x.unique_name) put(o.u, String(x.unique_name).slice(0, 60)); else if (bs && !/^(Ring|Amulet|Belt)$/.test(bs.c)) put(o.b, bs.n);
        if (W) { const k = M[/^Weapon/.test(slot) ? 'arme' : 'off']; if (!k && (P.FR[cl] || Object.values(SH).includes(cl)) && cl !== 'none') wcls(cl).forEach(y => put(o.w, y)); }
        else if (def && SL[slot]) put(o.d[def] = o.d[def] || [], SL[slot]); }
    }
    // rien dans le guide à ce moment : arme de la fiche (choix de la personne, compétence, classe) et défense de la classe
    for (const [st, lv] of [['camp', 30], ['end', 90]]) { const o = F[st], p = P.profil(s, lv);
      if (!o.w.some(c => P.ARMS.includes(c)) && p.arme) { wcls(p.arme).forEach(y => put(o.w, y)); if (/^(porté|classe)$/.test(p.src)) put(sup, 'arme'); }
      if (!o.w.some(c => !P.ARMS.includes(c)) && p.off && p.off !== 'none' && (M.off || p.srcO !== 'porté')) wcls(p.off).forEach(y => put(o.w, y));
      const ok = new Set(Object.values(o.d).flat()), miss = Object.values(SL).filter(c => !ok.has(c)), d = CLS[B.cls || s.charClass]; if (st === 'camp' && !Object.keys(o.d).length && Object.keys(F.end.d).length) { o.d = JSON.parse(JSON.stringify(F.end.d)); put(sup, 'armure'); }
      else if (miss.length && !Object.keys(o.d).length && d) { o.d[d] = miss; if (d === 'Evasion') o.d['Evasion/Energy Shield'] = [...miss]; put(sup, 'armure'); } }
    const lin = new Set(); for (const { b } of B.parts) for (const k of b.skills) for (const y of arr(obj(k).support_skills)) { const g = I.gems[tail(obj(y).id)]; if (g && g[1] === 'S' && g[3]) lin.add(g[0]); } F.lin = [...lin];
    return { F, sup };
  }
  window.POSE = { plan, filt, spec: (B, s) => { const x = filt(B, s); return { id: B.id, name: B.name.replace(/ · /g, ' - '), plan: plan(B), filt: x.F, sup: x.sup }; } };
})();
