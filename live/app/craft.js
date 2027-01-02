// Page Craft : tout part de « Craft en cours », l'objet choisi en jeu (touche * ou bouton de la bulle Alt).
// Dans l'ordre : ses lignes, les stats à viser (celles du guide, modifiables), les façons de le crafter, puis le suivi après chaque currency.
(function () {
  const C = window.CRAFT; if (!C) return;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const baseBy = {}; for (const b of C.bases) baseBy[b.n.toLowerCase()] = b;
  const wOf = (m, tags) => { for (const [k, v] of m.w) if (tags.includes(k)) return v; return 0; };
  function pools(b, ilvl) {
    const G = { P: {}, S: {} };
    for (const [id, m] of Object.entries(C.mods)) {
      const w = wOf(m, b.tg); if (!w) continue;
      (G[m.t][m.g] = G[m.t][m.g] || []).push({ id, ...m, wt: w });
    }
    for (const s of ['P', 'S']) for (const g of Object.keys(G[s])) { G[s][g].sort((a, c) => c.l - a.l); G[s][g].forEach((m, i) => m.tier = i + 1); G[s][g] = G[s][g].filter(m => m.l <= ilvl); if (!G[s][g].length) delete G[s][g]; }
    return G;
  }
  const norm = t => String(t).replace(/(-?[\d.]+)\((-?[\d.]+)-(-?[\d.]+)\)/g, '#').replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, '#').replace(/-?\d+(?:\.\d+)?/g, '#').replace(/\s+/g, ' ').trim().toLowerCase().replace(/^\+/, '');

  // ---- l'objet en cours : gardé pour chaque perso, même si un autre objet est copié ensuite ou si l'overlay redémarre ----
  // { text, at, base, ilvl, want: { 'P|groupe': tier }, auto, guide, limit }
  let CUR = null, curKey = '', curRaw = null;
  const RK = { Normal: 0, Magic: 1, Rare: 2 }, rarity = t => (/^Rarity: (\w+)/m.exec(t || '') || [])[1] || '';
  const ilvlOf = t => +((/^Item Level: (\d+)/m.exec(t || '') || [])[1] || 1);
  function save() { try { if (CUR) localStorage.setItem(curKey, curRaw = JSON.stringify(CUR)); else { localStorage.removeItem(curKey); curRaw = null; } } catch (e) {} }
  function current(s) {
    const T = window.CRAFTP, key = 'craft:' + (s.curChar || ''); let raw = null; try { raw = localStorage.getItem(key); } catch (e) { raw = curRaw; }
    if (key !== curKey || raw !== curRaw) { curKey = key; curRaw = raw; try { CUR = raw ? JSON.parse(raw) : null; } catch (e) { CUR = null; } }   // l'autre fenêtre (jeu / appli) a pu le changer
    last = s; const li = s.lastItem;
    if (T && li && li.craft && li.text && RK[rarity(li.text)] != null && li.at !== (CUR || {}).at && li.at !== ended) {
      const b = T.findBase(li.text);
      if (b) {
        // même base, même niveau d'objet, rareté qui ne baisse pas : c'est le même craft qui avance, on garde les stats choisies
        const plain = n => String(n).replace(/^Rune(forged|mastered) /, ''), same = CUR && plain(CUR.base) === plain(b.n) && CUR.ilvl === ilvlOf(li.text) && RK[rarity(li.text)] >= RK[rarity(CUR.text)];
        const pay = same && CUR.text !== li.text ? spend(s, CUR.text, li.text) : null;
        CUR = same ? { ...CUR, ...pay, base: b.n, text: li.text, at: li.at, last: CUR.text === li.text ? CUR.last : diff(CUR.text, li.text) } : { budc: (CUR || {}).budc, text: li.text, at: li.at, base: b.n, ilvl: ilvlOf(li.text), want: {}, auto: true, guide: false, limit: 0, way: '' };
        fill(s); if (!same) setLimit(s); save();
      }
    }
    if (CUR && CUR.auto) fill(s);
    return CUR;
  }
  let ended = 0, last = null;
  // ce que la dernière currency a changé : lignes apparues et disparues depuis la lecture précédente
  function diff(a, b) { const L = t => readItem(t).mods.map(m => m.s + '|' + m.txt), A = L(a), B = L(b); return { plus: B.filter(x => !A.includes(x)).map(x => x.slice(2)), minus: A.filter(x => !B.includes(x)).map(x => x.slice(2)) }; }
  // ---- budget du craft en cours : CUR.budget = { n, c }, CUR.spent en exalts ----
  const B = () => window.BUD;
  function money(s) {
    const b = CUR.budget, P = s.craftCur || null, total = b && B() ? B().toEx(b, P) : null, c = (b && b.c) || CUR.budc || 'Exalted Orb', spent = CUR.spent || 0;
    const f = ex => { const v = B() && B().fromEx(ex, c, P); return v == null || (ex > 0 && v < 0.01) ? `${B() ? B().nf(ex) : Math.round(ex)} Exalted` : `${B().nf(v)} ${B().SHORT[c]}`; };
    return { b, c, total, spent, left: total == null ? null : Math.max(0, total - spent), wait: !!b && total == null, f };
  }
  // ce qui a été utilisé entre deux lectures, déduit de ce qui a changé ; conseil = étapes affichées à ce moment (pour le bon grade et l'omen)
  function usedOn(a, b, conseil) {
    const A = readItem(a), Z = readItem(b), out = [], adv = (re, def) => conseil.find(x => re.test(x.c)) || { c: def }, put = (x, q) => { if (q > 0) out.push({ c: x.c, o: x.omen || x.o || '', q }); };
    const g = (t, re) => +((re.exec(t) || [])[1] || 0), k = m => m.s + '|' + m.txt.replace(/-?[\d.]+(\((-?[\d.]+)-(-?[\d.]+)\))?/g, '#'), nb = (M, x) => M.filter(m => m[x]).length;
    const TR = /Orb of Transmutation$/, AU = /Orb of Augmentation$/, RE = /Regal Orb$/, EX = /Exalted Orb$/, CH = /Chaos Orb$/, AN = /Orb of Annulment$/, MK = /(Iron|Hide|Gold)$/, ESS = /Essence of|Alloy$/;
    if (Z.corrupted && !A.corrupted) return [{ c: 'Vaal Orb', o: '', q: 1 }];
    if (Z.locked === 'sanctifié' && !A.locked) return [{ c: 'Divine Orb', o: 'Omen of Sanctification', q: 1 }];
    const left = A.mods.slice(), plus = [], same = []; for (const m of Z.mods) { const i = left.findIndex(x => k(x) === k(m)); if (i < 0) plus.push(m); else { same.push([left[i], m]); left.splice(i, 1); } }
    let p = plus.length, m = left.length, rar = A.rar, n = A.mods.length; const eN = plus.some(x => x.crafted), fx = nb(Z.mods, 'frac') - nb(A.mods, 'frac');
    if (A.unrev && !Z.unrev) { if (plus.some(x => x.des)) p--; if (left.some(x => x.des)) m--; }   // ligne révélée au Puits des âmes : gratuit
    if (Z.rar === 'Rare' && rar !== 'Rare' && !eN && p >= 4 && m === n && !conseil.some(x => TR.test(x.c) || AU.test(x.c) || RE.test(x.c))) { put(adv(/Alchemy/, 'Orb of Alchemy'), 1); p -= 4; m = 0; rar = 'Rare'; }
    if (rar === 'Normal' && Z.rar !== 'Normal') { put(adv(TR, 'Orb of Transmutation'), 1); p--; n = 1; rar = 'Magic'; if (p > 0) { put(adv(AU, 'Orb of Augmentation'), 1); p--; n = 2; } }
    if (rar === 'Magic' && Z.rar === 'Magic') { put(adv(AN, 'Orb of Annulment'), m); put(adv(AU, 'Orb of Augmentation'), p); p = m = 0; }
    if (rar === 'Magic' && Z.rar === 'Rare') {
      if (m === n && n && p >= 4) { put(adv(/Alchemy/, 'Orb of Alchemy'), 1); p -= 4; m = 0; }
      else { if (n < 2 && p > 1 && conseil.some(x => AU.test(x.c))) { put(adv(AU, 'Orb of Augmentation'), 1); p--; } put(eN ? adv(ESS, 'Essence of the Body') : adv(RE, 'Regal Orb'), 1); p--; }
      rar = 'Rare';
    } else if (rar === 'Rare' && eN && p > 0) { put(adv(ESS, 'Essence of Horror'), 1); p--; m--; }
    if (Z.rar === 'Rare') {
      if ((Z.unrev && !A.unrev) || (!A.unrev && nb(Z.mods, 'des') > nb(A.mods, 'des'))) { put(adv(/(Jawbone|Rib|Collarbone)$/, 'Preserved Rib'), 1); if (p > 0) p--; if (n >= 6) m--; }
      if (fx > 0) {
        const q = Math.min(fx, p); if (q > 0) { put(adv(MK, 'Scarlet Hide'), q); p -= q; m -= q; }
        else if (same.some(([x, y]) => y.frac && !x.frac && x.tier !== y.tier)) put(adv(/^Sanguar/, 'Sanguar Resin'), fx); else put(adv(/^Fracturing/, 'Fracturing Orb'), 1);
      }
      p = Math.max(0, p); m = Math.max(0, m); const two = Math.min(p, m), an = conseil[0] && AN.test(conseil[0].c);
      if (two && an) { put(adv(AN, 'Orb of Annulment'), two); put(adv(EX, 'Exalted Orb'), two); } else put(adv(CH, 'Chaos Orb'), two);
      put(adv(EX, 'Exalted Orb'), p - two); put(adv(AN, 'Orb of Annulment'), m - two);
    }
    if (!out.length && same.some(([x, y]) => x.txt !== y.txt)) put(adv(/^Divine/, 'Divine Orb'), 1);
    const sk = t => ((/^Sockets: (.+)$/m.exec(t) || [])[1] || '').split(/[\s-]+/).filter(Boolean).length, rn = t => (t.match(/\(rune\)\s*$/gim) || []).length, Q = /^Quality(?: \([^)]*\))?: \+?(\d+)/m;
    put(adv(/^Artificer/, "Artificer's Orb"), sk(b) - sk(a)); if (rn(b) > rn(a)) put(adv(/Rune$/, 'Iron Rune'), 1);
    if (g(b, Q) > g(a, Q)) put(adv(/Scrap|Whetstone|Etcher|Catalyst|Infuser/, "Armourer's Scrap"), g(b, Q) - g(a, Q));   // au plus : un exemplaire par point
    if (/Rune(forged|mastered) /.test(b) && !/Rune(forged|mastered) /.test(a)) put({ c: 'Verisium' }, 1);
    return out;
  }
  function spend(s, a, b) {
    let conseil = []; try { const V = view(s); conseil = [...(V.way ? V.way.show : []), ...V.F.out]; if (typeof V.next === 'object') { const i = conseil.findIndex(x => x.c === V.next.c); if (i > 0) conseil.unshift(...conseil.splice(i, 1)); } } catch (e) {}
    const P = window.CRAFTP.price, L = usedOn(a, b, conseil).map(u => { const x = P(u.c, s.craftCur), y = u.o ? P(u.o, s.craftCur) : { v: 0, ok: true }; return { ...u, ex: (x.v + y.v) * u.q, est: !x.ok || !y.ok }; });
    return { spent: (CUR.spent || 0) + L.reduce((t, u) => t + u.ex, 0), paid: L, estim: CUR.estim || L.some(u => u.est) };
  }
  // nombre de lignes inutiles à partir duquel on s'arrête : fixé au départ, sinon il grandirait après chaque mauvais tirage
  const setLimit = s => { CUR.limit = 0; const R = window.CRAFTP.plan(CUR.text, opt(s)); CUR.limit = (R && R.limit) || 2; };
  function fill(s) { const R = CUR.auto && window.CRAFTP.targets(CUR.base, CUR.ilvl, { lv: s.charLevel || 1, res: resFor(s), text: CUR.text }); if (R) { CUR.want = R.want; CUR.guide = R.guide; } }
  const slotFor = s => window.CP_SLOT && window.CP_SLOT(s, { text: CUR.text, pob: s.lastItem && s.lastItem.at === CUR.at ? s.lastItem.pob : null });
  // résistances du perso une fois la pièce portée enlevée ; avec = true : on ajoute ce que donne déjà l'objet en cours
  function resFor(s, avec) {
    const base = (s.pob || {}).base, sl = slotFor(s), P = sl && window.ECH && window.ECH.plan(sl, s.items, base); if (!P) return base;
    const g = avec ? window.ECH.gives(CUR.text) : {}, v = k => window.NOEUDS.isDead(base.N, k) ? 100 : P.after[k] + (g[k] || 0);
    return { ...base, FireResist: v('fire'), ColdResist: v('cold'), LightningResist: v('light') };
  }
  const opt = s => { const sl = slotFor(s); return { ...(window.CP_OPT ? window.CP_OPT(s, sl) : { lv: s.charLevel || 1 }), res: resFor(s, true), want: CUR.want, manual: !CUR.auto, limit: CUR.limit, first: CUR.first || '', ...(M => M.b ? { cap: M.left || 0, total: M.total || 0 } : {})(money(s)) }; };
  const srcTxt = () => !CUR.auto ? 'Stats choisies par toi.' : CUR.guide ? 'Stats conseillées par ton guide.' : 'Ton guide ne dit rien pour cette pièce : stats proposées d\'après la note des objets.';

  function readItem(text) {
    const L = String(text).replace(/\r/g, '').split('\n').map(l => l.trim()), mods = [];
    for (let i = 0; i < L.length; i++) {
      const h = L[i].match(/^\{.*?Modifier(?: "([^"]*)")?(?: \(Tier: (\d+)\))?/); if (!h) continue;
      const side = /Prefix/.test(L[i]) ? 'P' : /Suffix/.test(L[i]) ? 'S' : null; if (!side) continue;
      const lines = []; let j = i + 1; while (j < L.length && L[j] && !/^\{/.test(L[j]) && !/^-+$/.test(L[j])) lines.push(L[j++]);
      mods.push({ s: side, tier: h[2] ? +h[2] : null, txt: lines.join(' / ').replace(/\s*\((?:crafted|desecrated|fractured)\)/gi, ''), des: /Desecrated/i.test(L[i]), crafted: /Crafted|Essence/i.test(L[i]), frac: /Fractured/i.test(L[i]) });
    }
    return { rar: rarity(text), mods, unrev: /Unrevealed/i.test(text), corrupted: /^Corrupted$/m.test(text), locked: /^Sanctified$/m.test(text) ? 'sanctifié' : /^Mirrored$/m.test(text) ? 'copié au miroir' : '' };
  }
  function valLine(s) {
    const li = s.lastItem, T = li && li.at === CUR.at ? li.trade : null; if (!T) return '';
    if (T.kind === 'wait') return '<p class="cval">Valeur : recherche sur le trade…</p>';
    if (T.kind === 'err') return `<p class="cval">Valeur : trade injoignable (${esc(T.err || '')})</p>`;
    if (T.kind === 'trade') return T.n ? `<p class="cval"><span>Prix du marché</span><b>${T.mk.lbl}</b><small>${T.mk.ex ? `soit ${T.mk.ex} · ` : ''}${T.total} annonce${T.total > 1 ? 's' : ''}${T.mk.next ? ` · annonce isolée, la suivante à ${T.mk.next}` : ''}</small></p>` : '<p class="cval">Valeur : aucun objet proche en vente (probablement peu de valeur, ou très rare).</p>';
    return '';
  }
  const range = x => (x.replace(/^.*? \/ (?=.*\()/, '').match(/\((-?[\d.]+)-(-?[\d.]+)\)|\d+(?:\.\d+)?/g) || []).map(z => z.replace(/[()]/g, '')).join(' à ');
  // tout ce que la page montre de l'objet en cours
  function view(s) {
    const it = readItem(CUR.text), I = window.CRAFTP.info(CUR.base, CUR.ilvl), R = window.CRAFTP.plan(CUR.text, opt(s)), lines = (R && R.lines) || [], M = money(s);
    const rows = it.mods.map((m, i) => { const l = lines[i] || {}, k = l.o ? m.s + '|' + l.o.g : '', w = CUR.want[k], ok = w != null && l.m && l.m.tier <= w; return { ...m, k, ok, low: w != null && !ok, use: l.good }; });
    const got = new Set(rows.filter(r => r.ok).map(r => r.k)), W = Object.entries(CUR.want).map(([k, t]) => ({ k, t, s: k[0], o: I.by[k[0] + k.slice(2)], got: got.has(k) })).filter(w => w.o);
    const miss = W.filter(w => !w.got), way = R && (R.paths.find(p => p.id === CUR.way) || (R.no ? null : R.paths.find(p => p.rec))) || null, t0 = way && way.show[0]; let next, stop = 1;
    const F = R && R.base ? window.CRAFTP.finish(CUR.text, R, opt(s)) : { out: [], opt: [] }, wear = R && (R.wear || (W.length && !miss.length)), fin = wear ? F.out.find(x => !x.over) : null;
    const endTxt = F.opt.length ? 'Ton objet est fini, porte-le. Le reste est facultatif et risqué, comme la corruption.' : 'Ton objet est fini, porte-le.';
    if (M.wait) next = `Le prix de ${M.c} n'est pas encore chargé : je ne peux pas vérifier ton budget. Actualise les prix, ou choisis Exalted.`;
    else if ((it.corrupted || it.locked) && F.out.length && !F.out[0].over) next = { c: F.out[0].c, o: '', why: F.out[0].why + (F.out[0].fx ? ` (${F.out[0].fx})` : ''), keep: '', fin: 1 };
    else if (it.corrupted || it.locked) next = `Objet ${it.corrupted ? 'corrompu' : it.locked} : le craft normal est terminé.` + (F.opt.length ? ' Il reste des étapes risquées, voir le plan complet.' : '');
    else if (it.unrev) next = 'Va au Puits des âmes (acte 2) révéler la ligne désacralisée : choisis la meilleure des 3.';
    else if (t0 && (miss.length || CUR.way)) { stop = 0; next = { c: t0.c, o: t0.omen, why: t0.why + (t0.k === 'forge' && M.b ? ` (${t0.q} marque${t0.q > 1 ? 's' : ''} au plus)` : ''), keep: way.keep, cost: t0.cost * (t0.q || 1), est: t0.est }; }
    else if (fin) next = { c: fin.c, o: fin.omen, why: fin.why + (fin.fx ? ` (${fin.fx})` : ''), keep: '', fin: 1, cost: fin.cost, est: fin.est };
    else if (M.b && ((R && R.broke) || (wear && F.out.length))) next = broke(R, M, wear, F);
    else if (wear) next = endTxt;
    else if (R && R.no) next = `${R.title}. ${R.why}`;
    else next = 'Plus rien d\'utile à ajouter sur cet objet.';
    return { M, it, I, R, rows, W, miss, next, way, F, wear, fin, show: !stop ? way.show : next.fin ? F.out : [] };
  }
  // budget fini : porter, garder l'ancienne pièce, ou vendre
  const broke = (R, M, wear, F) => wear ? `${M.left < M.total - 1e-6 ? 'Budget atteint' : 'Budget trop court pour la suite'} : arrête là et porte-le, il est bon comme ça.${F.out.length ? ` Il resterait ${F.out[0].c} à faire plus tard.` : ''}`
    : M.spent > 0 ? `Budget atteint : arrête là et garde ta pièce actuelle. Regarde son prix avant de le jeter, il peut se vendre. Pour continuer, il faudrait encore environ ${M.f(R.needEx)}.`
    : `Rien d'utile ne rentre dans ton budget. Le chemin conseillé demande environ ${M.f(R.needEx)}. Augmente-le ou garde tes orbes.`;
  const costLine = (n, M) => n.cost == null ? '' : `<p class="ccost"><b>Coût</b>${n.est ? 'environ ' : ''}${esc(M.f(n.cost))}${M.left != null ? `, il te restera ${esc(M.f(Math.max(0, M.left - n.cost)))}` : ''}.${n.est ? ' Prix estimé : vérifie-le avant d\'acheter.' : ''}</p>`;
  const nowF = V => x => V.M.f(x);
  // champ budget, toujours visible au-dessus du coffre
  const budBar = V => { const M = V.M, pc = M.total ? Math.min(100, M.spent / M.total * 100) : 0, show = M.b || M.spent > 0, sv = show && B() ? B().fromEx(M.spent, M.c, last && last.craftCur) : null;
    return `<div class="cbudget">${B() ? B().field('craft', M.b, { c: M.c, label: 'Budget max' }) : ''}${show ? `<label class="cspent">Dépensé <input type="text" inputmode="decimal" id="bud-spent" data-budspent="1" autocomplete="off" value="${sv == null ? '' : String(Math.round(sv * 100) / 100).replace('.', ',')}" title="Compté d'après ce que lit la touche du craft. Corrige-le si besoin."></label>` : ''}${M.left != null ? `<b class="cleft${M.left <= 0 ? ' zero' : ''}">Reste ${esc(M.f(M.left))}</b>` : ''}</div>
      ${M.total ? `<div class="cbudbar"><i style="width:${pc.toFixed(1)}%"></i></div>` : ''}<p class="cnote">${M.b ? `Aucune étape proposée ne dépasse ce qui reste.${CUR.paid && CUR.paid.length ? ` Dernière lecture : ${esc(CUR.paid.map(u => `${u.q > 1 ? u.q + ' × ' : ''}${u.c}${u.o ? ' + ' + u.o : ''}`).join(', '))}.` : ''}${CUR.estim ? ' Une partie du total est estimée.' : ''}` : 'Sans budget, je me base sur ton niveau.'}</p>`; };
  const nextHtml = n => `<p class="cnext">➜ ${typeof n === 'string' ? esc(n) : `<b data-cur="${esc(n.c)}">${esc(n.c)}</b>${n.o ? ` + <b data-cur="${esc(n.o)}">${esc(n.o)}</b>` : ''} : ${esc(n.why)}.${n.keep ? ' ' + esc(n.keep) : ''}`}</p>`;
  const mrow = r => { const tags = [r.des ? 'désacralisé' : '', r.crafted ? 'crafté' : '', r.frac ? 'fixé' : '', r.low ? 'tier trop bas' : r.use && !r.ok ? 'utile quand même' : ''].filter(Boolean); return `<li class="${r.ok ? 'ok' : r.low || r.use ? 'low' : 'bad'}"><i>${r.s}${r.tier ? r.tier : ''}</i><span>${esc(r.txt)}${tags.length ? `<em>${tags.join(' · ')}</em>` : ''}</span><b>${r.ok ? '✔' : r.low || r.use ? '~' : '✕'}</b></li>`; };
  const chips = V => { const n = x => V.rows.filter(r => r.s === x).length, c = V.it.rar === 'Magic' ? 1 : 3; return `<div class="clk"><span>${{ Normal: 'Blanc', Magic: 'Bleu', Rare: 'Rare' }[V.it.rar]}</span><span><b>${V.W.length - V.miss.length}</b>/${V.W.length} stats visées</span><span>Préfixes <b>${n('P')}</b>/${c}</span><span>Suffixes <b>${n('S')}</b>/${c}</span></div>`; };
  const KEY = '<small>Après chaque currency : survole l\'objet et appuie sur <kbd>*</kbd>.</small>';
  const nameOf = t => { const L = String(t).replace(/\r/g, '').split('\n').slice(2, 4).map(l => l.trim()); return /^-+$/.test(L[1] || '-') ? L[0] : `${L[0]}, ${L[1]}`; };

  // version courte, dans l'onglet Stuff du jeu
  function live(s) {
    const li = s.lastItem; if (!li || !li.craft || !current(s) || !window.CRAFTP) return ''; const V = view(s);
    return `<div class="clive compact"><div class="clh"><b>Craft en cours</b>${chips(V)}</div><ul>${V.rows.map(mrow).join('') || '<li>Aucune ligne pour l\'instant</li>'}</ul>
      ${V.miss.length ? `<div class="clm"><h4>Stats à viser</h4><ul>${V.miss.map(w => `<li><i>${w.s}</i>${esc(w.o.fr)}</li>`).join('')}</ul></div><p class="cnote">${srcTxt()} À changer dans la page Craft.</p>` : ''}${valLine(s)}${nextHtml(V.next)}${V.M.left != null ? `<p class="cnote">Budget : reste ${esc(V.M.f(V.M.left))}.</p>` : ''}${KEY}</div>`;
  }
  // stats à viser, modifiables sur place
  // CUR.edit : stats changées mais pas encore appliquées { want, first } ; rien ne se recalcule avant « Actualiser »
  const draft = () => CUR.edit || { want: CUR.want, first: CUR.first || '' };
  const STALE = '<p class="cstale">Tu as changé les stats visées : clique sur « Actualiser » pour recalculer.</p>';
  function aims(V) {
    const D = draft(), on = !!CUR.edit, lines = (V.R && V.R.lines) || [], W = Object.entries(D.want).map(([k, t]) => ({ k, t, s: k[0], o: V.I.by[k[0] + k.slice(2)], got: lines.some(l => l.o && l.m && l.s + '|' + l.o.g === k && l.m.tier <= t) })).filter(w => w.o);
    const label = (s, o) => { const d = V.I.G.filter(x => x.s === s && x.fr === o.fr).length > 1; return o.fr + (d ? ` · ${o.L[0].x.replace(/\([^)]*\)|\d+(?:\.\d+)?/g, '#')}` : ''); };
    const groups = (s, keep) => V.I.G.filter(o => o.s === s && (s + '|' + o.g === keep || D.want[s + '|' + o.g] == null)).sort((a, c) => c.w - a.w || a.fr.localeCompare(c.fr));
    const side = s => { const L = W.filter(w => w.s === s);
      return `<div class="aimside"><h4>${s === 'P' ? 'Préfixes' : 'Suffixes'}</h4>${L.map(w => `<div class="aim${w.got ? ' got' : ''}"><select data-tg="${esc(w.k)}" title="Changer de stat">${groups(s, w.k).map(o => `<option value="${esc(s + '|' + o.g)}" ${o === w.o ? 'selected' : ''}>${esc(label(s, o))}</option>`).join('')}</select><select data-tt="${esc(w.k)}" title="Tier minimum accepté">${w.o.L.map(m => `<option value="${m.tier}" ${m.tier === w.t ? 'selected' : ''}>T${m.tier} ou mieux${range(m.x) ? ` · ${esc(range(m.x))}` : ''}</option>`).join('')}</select><button data-tdel="${esc(w.k)}" title="Ne plus viser cette stat">✕</button></div>`).join('')}
        ${L.length < 3 ? `<select class="aimadd" data-tadd="${s}"><option value="">Ajouter un ${s === 'P' ? 'préfixe' : 'suffixe'}</option>${groups(s).map(o => `<option value="${esc(s + '|' + o.g)}">${esc(label(s, o))}</option>`).join('')}</select>` : ''}</div>`; };
    return `<details class="aims" ${isOpen('aims') ? 'open' : ''}><summary><h3>Stats à viser</h3><span>${W.map(w => `<em class="${w.got ? 'got' : ''}">${esc(w.o.fr)}</em>`).join('') || 'aucune'}</span></summary><p class="cnote">${srcTxt()} Change ce que tu veux, puis clique sur « Actualiser ».</p><label class="cfirst">Commencer par <select data-tfirst="1">${[['', `Automatique${!on && !D.first && V.R && V.R.key ? ` (${V.R.key === 'P' ? 'préfixes' : 'suffixes'})` : ''}`], ['P', 'Les préfixes'], ['S', 'Les suffixes']].map(([v, t]) => `<option value="${v}" ${v === D.first ? 'selected' : ''}>${t}</option>`).join('')}</select></label>${side('P')}${side('S')}${on ? `<div class="capply"><button class="cgo" data-capply="1">Actualiser</button><button class="cund" data-cundo="1">Annuler mes changements</button></div>` : ''}${CUR.auto ? '' : '<button class="creset" data-creset="1">Reprendre les stats conseillées</button>'}</details>`;
  }
  const isOpen = c => { const e = document.querySelector('.craftv2 details.' + c); return !!(e && e.open); };
  // la seule chose à faire maintenant, avec ce que la dernière currency a donné
  function nowCard(V) {
    const n = V.next, L = CUR.last, use = x => { const r = V.rows.find(r => r.txt === x); return r && (r.ok || r.use) ? 'utile' : 'inutile'; }, old = CUR.edit ? STALE : '';
    const got = L && (L.plus.length || L.minus.length) ? `<p class="clast"><b>Vient de changer</b>${L.plus.map(x => `<span class="${use(x) === 'utile' ? 'ok' : 'ko'}">+ ${esc(x)} (${use(x)})</span>`).join('')}${L.minus.map(x => `<span class="gone">− ${esc(x)}</span>`).join('')}</p>` : '';
    if (typeof n === 'string') return `<section class="cnow end">${old}${got}<h3>À faire maintenant</h3><p class="cend">${esc(n)}</p></section>`;
    const p = V.way, pic = x => window.CURI && window.CURI.has(x) ? window.CURI.html(x) : '';
    return `<section class="cnow">${old}${got}<h3>À faire maintenant</h3><div class="cdo">${pic(n.c)}${n.o ? pic(n.o) : ''}<div><b class="nopic">${esc(n.c)}</b>${n.o ? `<small>avec <span class="nopic">${esc(n.o)}</span> actif dans ton inventaire</small>` : ''}</div></div>
      <p class="cwhy">${esc(n.why[0].toUpperCase() + n.why.slice(1))}.</p>${costLine(n, V.M)}${n.fin ? '' : `<p class="cstop"><b>Quand arrêter</b>${esc(n.keep)}</p>`}<p class="cthen">Puis survole l'objet et appuie sur <kbd>*</kbd> : l'étape suivante dépend de ce qui tombe.</p></section>`;
  }
  const finHtml = V => { const li = x => `<li><b>${esc(x.c)}</b>${x.omen ? `<u>+ ${esc(x.omen)}</u>` : ''}${x.over ? '<em>hors budget</em>' : ''}<p>${esc(x.why)}${x.fx ? ` (${esc(x.fx)})` : ''}</p></li>`; return `${V.F.out.length ? `<div class="cfin"><h4>Une fois les lignes finies</h4><ol>${V.F.out.map(li).join('')}</ol></div>` : ''}${(Z => Z.length ? `<div class="cfin"><h4>En option, à tes risques</h4><ul>${Z.map(li).join('')}</ul></div>` : '')(V.F.opt.filter(x => !x.last))}`; };
  // la corruption : dernière étape, facultative, jamais dans « À faire maintenant »
  function corrHtml(V) {
    const x = V.F.opt.find(x => x.last); if (!x) return ''; const done = V.wear && !V.fin && !V.miss.length, pic = window.CURI && window.CURI.has(x.c) ? window.CURI.html(x.c) : '';
    return `<details class="ccorr" ${done || isOpen('ccorr') ? 'open' : ''}><summary><h3>Dernière étape, facultative : corrompre</h3></summary><p class="cwarn"><b>Attention, c'est sans retour.</b> Le résultat est au hasard et l'objet ne peut presque plus être modifié ensuite.</p>
      <div class="cdo">${pic}<div><b class="nopic">${esc(x.c)}</b><small>${x.est ? 'prix estimé, ' : ''}environ ${esc(V.M.f(x.cost))}${x.over ? ', hors budget' : ''}. Pas compté dans le coût des chemins.</small></div></div>
      <p>Une de ces choses arrive, sans que tu choisisses :</p><ul>${x.outs.map(t => `<li>${esc(t[0].toUpperCase() + t.slice(1))}.</li>`).join('')}</ul>
      <p class="cnote">${done ? 'Ton objet est prêt : tu peux le porter tel quel.' : 'Pas maintenant : finis d\'abord les lignes, la qualité et les sockets.'} Ne corromps que si tu as une pièce de rechange ou si tu acceptes de perdre celle-ci.</p></details>`;
  }
  function render(s) {
    if (!window.CRAFTP || !current(s)) return `<div class="craft craftv2 vide"><section class="clivebox"><h3>Craft en cours</h3><p class="cvide">Choisis l'objet à crafter dans le jeu : survole-le et appuie sur <kbd>*</kbd>${window.TOUCHES.pad('craft')}, ou maintiens <kbd>Alt</kbd> dessus et clique sur « Craft en cours ».</p><p class="cnote">Il arrive ici avec les stats conseillées par ton guide et les façons de le crafter.</p></section></div>`;
    const V = view(s);
    const card = `<b class="cname ${{ Magic: 'magic', Rare: 'rare' }[V.it.rar] || ''}">${esc(nameOf(CUR.text))}</b><small class="cinfo">Niveau d'objet ${CUR.ilvl}</small><ul>${V.rows.map(mrow).join('') || '<li><i></i><span>Aucune ligne pour l\'instant</span><b></b></li>'}</ul>`;
    return `<div class="craft craftv2"><section class="clivebox"><div class="ctop"><h3>Craft en cours</h3><button class="creset" data-cend="1">Retirer cet objet</button></div>${budBar(V)}
        ${window.CRAFTB.html(s, V.show, card, '', V.R && V.R.base)}${chips(V)}${valLine(s)}</section>
      <div class="cright">${nowCard(V)}${V.it.corrupted || V.it.locked ? '' : aims(V)}<details class="cways" ${isOpen('cways') ? 'open' : ''}><summary><h3>Plan complet et autres façons</h3></summary>${V.R ? window.CRAFTP.waysHtml(V.R, V.way, nowF(V)) : '<p class="cnote">Calcul impossible pour cet objet.</p>'}${finHtml(V)}</details>${corrHtml(V)}</div></div>`;
  }
  function setBud(e, s) {
    const b = B() && B().read(e); if (b && b.id === 'craft') { CUR.budget = b.b; CUR.budc = b.c; }
    else if (e.type === 'change' && e.target.dataset.budspent) { const M = money(s), ex = B().toEx({ n: B().num(e.target.value), c: M.c }, s.craftCur); CUR.spent = ex || 0; CUR.paid = []; CUR.estim = false; }
    else return false;
    CUR.way = ''; save(); return true;
  }
  function onInput(e, redraw) {
    const d = e.target.dataset, v = e.target.value; if (!CUR) return; if (setBud(e, last)) return redraw();
    const mid = k => { const o = window.CRAFTP.info(CUR.base, CUR.ilvl).by[k[0] + k.slice(2)]; return o && o.L.length ? o.L[Math.min(o.L.length - 1, Math.floor(o.L.length / 2))].tier : 1; }, D = draft(), W = { ...D.want }, put = (want, first = D.first) => { CUR.edit = { want, first }; };
    if (d.tg) { const N = {}; for (const k in W) N[k === d.tg ? v : k] = k === d.tg ? mid(v) : W[k]; put(N); }
    else if (d.tt) put({ ...W, [d.tt]: +v });
    else if (d.tadd) { if (!v) return; put({ ...W, [v]: mid(v) }); }
    else if (d.tfirst) put(W, v);
    else return;
    save(); redraw();
  }
  function onClick(e, s, redraw) {
    if (!CUR) return false; const del = e.target.closest('[data-tdel]'), way = e.target.closest('[data-cway]');
    const tb = e.target.closest('[data-btab]'); if (tb) { window.CRAFTB.tab(tb.dataset.btab); redraw(); return true; }
if (setBud(e, s)) { redraw(); return true; }
    if (way) { CUR.way = way.dataset.cway; save(); redraw(); return true; }
    if (del) { const D = draft(), W = { ...D.want }; delete W[del.dataset.tdel]; CUR.edit = { want: W, first: D.first }; }
    else if (e.target.closest('[data-capply]')) { if (!CUR.edit) return false; const same = a => JSON.stringify(Object.entries(a).sort()); if (same(CUR.edit.want) !== same(CUR.want)) CUR.auto = false; CUR.want = CUR.edit.want; CUR.first = CUR.edit.first; CUR.edit = null; CUR.way = ''; setLimit(s); }
    else if (e.target.closest('[data-cundo]')) CUR.edit = null;
    else if (e.target.closest('[data-creset]')) { CUR.auto = true; CUR.edit = null; CUR.first = ''; fill(s); setLimit(s); }
    else if (e.target.closest('[data-cend]')) { ended = CUR.at; CUR = null; }
    else return false;
    save(); redraw(); return true;
  }

  // ---- Note /100 d'un objet pour un Ice Shot Deadeye : utilité de chaque mod × qualité du tier et du jet ----
  const WEIGHTS = [
    [/level of all (projectile|bow|attack)/i, 1.3], [/movement speed/i, 1.2], [/maximum life/i, 1], [/attack speed/i, 1], [/(cold|lightning|fire) damage to attacks|adds .* (cold|lightning) damage/i, 0.9],
    [/increased (elemental|cold|projectile|bow|attack) damage|damage with bow/i, 0.9], [/critical (hit chance|damage bonus)/i, 0.8], [/(fire|cold|lightning) resistance|all elemental resistances/i, 0.8],
    [/evasion/i, 0.7], [/dexterity|all attributes/i, 0.6], [/extra cold damage|damage as extra/i, 1], [/chaos resistance/i, 0.45], [/accuracy/i, 0.4], [/leech/i, 0.35], [/rarity of items/i, 0.3],
    [/life (per|on) enemy|life on hit/i, 0.3], [/maximum mana|mana regeneration/i, 0.2], [/strength|intelligence/i, 0.15], [/energy shield|armour/i, 0.15]];
  const wOfTxt = t => { const st = (window.OV_LEVEL || 100) < 55 ? 'camp' : window.OV_STAGE || 'camp';
    if (/to Spirit/i.test(t)) return st === 'camp' ? 0.8 : 1.2;
    if (/evasion/i.test(t) && st !== 'camp') return 0.9;
    if (/energy shield/i.test(t) && st === 'end') return 0.9;
    if (/strength/i.test(t) && st !== 'camp') return 0.5;
    if (/projectile speed/i.test(t)) return 0.7;
    if (/critical/i.test(t) && st === 'end') return 0.9;
    if (/movement speed/i.test(t)) return 1.3;
    if (/chaos resistance/i.test(t) && st !== 'camp') return 0.6;
    for (const [re, w] of WEIGHTS) if (re.test(t)) return w; return 0.1; };
  function findBase(text) { const L = String(text).replace(/\r/g, '').split('\n').slice(0, 6); for (let i = L.length - 1; i >= 0; i--) { const l = L[i].trim().toLowerCase(); if (baseBy[l]) return baseBy[l]; } for (const l of L) { const x = l.trim().toLowerCase(); for (const n in baseBy) if (x.endsWith(' ' + n) || x.startsWith(n + ' ')) return baseBy[n]; } return null; }
  // la note se mesure à ce qu'un perso de ce niveau peut porter, pas aux meilleurs mods du jeu
  function score(text, lv) {
    if (!text || /^Rarity: Unique/m.test(text)) return null;
    const b = findBase(text); if (!b) return null;
    const cap = Math.max(1, Math.min(100, lv || 100)), all = pools(b, 100), G = pools(b, cap);
    const ideal = { P: [], S: [] }; for (const sd of ['P', 'S']) for (const L of Object.values(G[sd])) ideal[sd].push(wOfTxt(L[0].x));
    const best = [...ideal.P.sort((a, c) => c - a).slice(0, 3), ...ideal.S.sort((a, c) => c - a).slice(0, 3)].reduce((a, v) => a + v, 0) || 1;
    const secs = String(text).replace(/\r/g, '').split(/^-{4,}$/m);
    let got = 0; const det = [];
    for (const sec of secs) for (const raw of sec.split('\n')) {
      const l = raw.trim(); if (/\(rune\)$/i.test(l)) continue;   // une socket ne fait pas partie des mods de l'objet
      if (!l || /:/.test(l) || !/\d/.test(l) || /^\{/.test(l)) continue;
      const n = norm(l.replace(/\s*\((?:implicit|rune|enchant|crafted|desecrated|fractured)\)$/i, ''));
      let hit = null;
      for (const sd of ['P', 'S']) { for (const Ls of Object.values(all[sd])) { const m = Ls.find(x => norm(x.x) === n); if (m) { hit = { Ls, sd }; break; } } if (hit) break; }
      if (!hit) continue;
      const vals = (l.replace(/\(-?[\d.]+-[\d.]+\)/g, '').match(/-?\d+(?:\.\d+)?/g) || []).map(Number); const v = vals.length > 1 && /^Adds/i.test(l) ? (vals[0] + vals[1]) / 2 : vals[0];
      // tier d'après la valeur : le meilleur tier dont la fourchette contient la valeur
      let tier = hit.Ls.length, q = 0.3;
      for (const m of hit.Ls) { const r = (m.x.match(/\((-?[\d.]+)-(-?[\d.]+)\)/g) || []).map(z => z.slice(1, -1).split(/-(?=[\d.])/).map(Number)); let lo, hi; if (r.length >= 2 && /^adds/i.test(m.x)) { lo = (r[0][0] + r[1][0]) / 2; hi = (r[0][1] + r[1][1]) / 2; } else if (r.length) { [lo, hi] = r[0]; } else { const f = (m.x.match(/-?\d+(?:\.\d+)?/) || [])[0]; lo = hi = +f; } if (v >= lo - 0.01) { tier = m.tier; q = hi > lo ? Math.min(1, (v - lo) / (hi - lo)) : 1; break; } }
      const top = (hit.Ls.find(m => m.l <= cap) || hit.Ls[hit.Ls.length - 1]).tier; if (tier < top) q = 1;   // meilleur tier portable à ce niveau
      const tq = Math.min(1, 1 - (tier - top) / Math.max(1, hit.Ls.length - top + 1)), w = wOfTxt(l);
      got += w * (0.8 * tq + 0.2 * q); det.push({ l, w, tier });
    }
    return { v: Math.max(0, Math.min(100, Math.round(100 * Math.pow(got / best, 0.75)))), det };
  }
  // ---- Potentiel : l'objet une fois ses lignes libres remplies ----
  // Le jeu ne publie pas les chances de chaque mod : tous les mods possibles ont ici la même chance, c'est une estimation.
  function affixes(text) {
    const L = String(text || '').replace(/\r/g, '').split('\n').map(l => l.trim()), out = [];
    L.forEach((l, i) => { const h = /^\{.*?\b(Prefix|Suffix) Modifier(?: "([^"]*)")?/.exec(l); if (h) { let j = i + 1; while (L[j] && !/^(\{|-{4,})/.test(L[j])) j++; out.push({ s: h[1][0], a: h[2] || '', lines: L.slice(i + 1, j), end: j }); } });
    return out;
  }
  const rarOf = t => (/^Rarity: (\w+)/m.exec(t || '') || [])[1] || 'Normal';
  function freeOf(text) { const A = affixes(text), P = A.filter(a => a.s === 'P').length, S = A.length - P, r = rarOf(text); return { n: A.length, P, S, rar: r, free: r === 'Unique' || /^(Corrupted|Mirrored)$/m.test(text) ? 0 : Math.max(0, 6 - A.length) }; }
  function potential(text, worn, n) {
    const f = freeOf(text), b = findBase(text); if (!b || !f.free || /^Unidentified/m.test(text)) return null;
    const il = +((text.match(/^Item Level: (\d+)/m) || [])[1] || 1), G = pools(b, il), A = affixes(text), had = new Set();
    for (const a of A) for (const [g, L] of Object.entries(pools(b, 100)[a.s])) if (L.some(m => (a.a && m.a === a.a) || norm(m.x) === norm(a.lines.join(' / ')))) had.add(a.s + g);
    const w = worn ? freeOf(worn).n : 0, target = Math.min(6, Math.max(w, f.n + 1, f.rar === 'Normal' ? 4 : 0)), steps = [];
    let k = f.n;
    if (f.rar === 'Normal') { steps.push(['Orb of Alchemy', 1]); k = 4; }
    else if (f.rar === 'Magic') { if (k < 2) { steps.push(['Orb of Augmentation', 1]); k++; } if (k < target) { steps.push(['Regal Orb', 1]); k++; } }
    if (k < target) steps.push(['Exalted Orb', target - k]);
    const end = Math.max(k, target), R = a => a[Math.random() * a.length | 0], texts = [];
    for (let q = 0; q < n; q++) {
      const c = { P: f.P, S: f.S }, used = new Set(had), add = [];
      for (let m = f.n; m < end; m++) {
        const cap = f.rar === 'Magic' && m < 2 ? 1 : 3, pool = [];
        for (const s of ['P', 'S']) if (c[s] < cap) for (const [g, L] of Object.entries(G[s])) if (!used.has(s + g)) for (const x of L) pool.push([s, g, x]);
        if (!pool.length) break; const [s, g, x] = R(pool); c[s]++; used.add(s + g);
        add.push(`{ ${s === 'P' ? 'Prefix' : 'Suffix'} Modifier "${x.a}" (Tier: ${x.tier}) }`, ...x.x.replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, (_, lo, hi) => { const d = /\./.test(lo + hi) ? 1 : 0; return (+lo + Math.random() * (hi - lo)).toFixed(d); }).split(' / '));
      }
      const L = String(text).replace(/\r/g, '').split('\n'), at = A.length ? A[A.length - 1].end : 0;
      if (at) L.splice(at, 0, ...add); else { while (L.length && !L[L.length - 1].trim()) L.pop(); L.push('--------', ...add); }
      texts.push(L.join('\n'));
    }
    return { have: f.n, target: end, steps, texts };
  }
  // dégâts physiques par seconde de la base seule (sans les mods ni la qualité)
  function baseDps(text) {
    const d = /^Physical Damage: (\d+)-(\d+)/m.exec(text || ''), v = /^Attacks per Second: ([\d.]+)/m.exec(text || ''); if (!d || !v) return 0;
    let inc = +((/^Quality: \+?(\d+)/m.exec(text) || [])[1] || 0), flat = 0, spd = 0;
    const R = String(text).split('\n').filter(l => /\(rune\)\s*$/i.test(l)).map(l => l.trim().replace(/\s*\(rune\)$/i, ''));
    for (const a of [...affixes(text), { lines: R }]) for (const l of a.lines) { const x = l.replace(/\([^)]*\)/g, ''); let m; if ((m = /^(\d+)% increased Physical Damage$/.exec(x))) inc += +m[1]; else if ((m = /^Adds (\d+) to (\d+) Physical Damage$/.exec(x))) flat += (+m[1] + +m[2]) / 2; else if ((m = /^(\d+)% increased Attack Speed$/.exec(x))) spd += +m[1]; }
    return ((+d[1] + +d[2]) / 2 / (1 + inc / 100) - flat) * v[1] / (1 + spd / 100);
  }
  window.CRAFTUI = { usedOn, potential, freeOf, affixes, baseDps, render, onInput, onClick, live, score };
})();
