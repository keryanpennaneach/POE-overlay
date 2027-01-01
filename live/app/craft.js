// Onglet Craft : base blanche → objet rare avec les préfixes/suffixes voulus, currencies dans l'ordre
(function () {
  const C = window.CRAFT; if (!C) return;
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ESS_CLASS = { 'Tower Shield': 'TowerShield', 'Crest Shield': 'CrestShield', Quarterstaff: 'Warstaff', Trap: 'TrapTool' };
  // prix par défaut (en exalts) si poe.ninja n'a rien
  const DEF = { 'Orb of Transmutation': 0.05, 'Greater Orb of Transmutation': 0.5, 'Perfect Orb of Transmutation': 5, 'Orb of Augmentation': 0.05, 'Greater Orb of Augmentation': 0.5, 'Perfect Orb of Augmentation': 5, 'Regal Orb': 0.25, 'Greater Regal Orb': 2, 'Perfect Regal Orb': 35, 'Exalted Orb': 1, 'Greater Exalted Orb': 8, 'Perfect Exalted Orb': 500, 'Orb of Annulment': 100, 'Divine Orb': 500, 'Omen': 5, 'Essence': 1, 'Gnawed': 1, 'Preserved': 5, 'Ancient': 40 };
  // versions des orbes et niveau minimum du mod ajouté (1.0)
  const FAM = {
    trans: [['Orb of Transmutation', 0], ['Greater Orb of Transmutation', 44], ['Perfect Orb of Transmutation', 70]],
    aug: [['Orb of Augmentation', 0], ['Greater Orb of Augmentation', 44], ['Perfect Orb of Augmentation', 70]],
    regal: [['Regal Orb', 0], ['Greater Regal Orb', 35], ['Perfect Regal Orb', 50]],
    exalt: [['Exalted Orb', 0], ['Greater Exalted Orb', 35], ['Perfect Exalted Orb', 50]],
  };
  const ST = { base: '', ilvl: 82, want: {}, q: '', from: '', prio: '', astrid: false, auto: true, at: 0, guide: false };
  // lignes visées proposées d'office (guide du build, sinon barème) ; une ligne changée à la main reprend la main jusqu'à l'objet suivant
  function propose(s) {
    const T = window.CRAFTP, li = s.lastItem; if (!T) return;
    const on = li && li.text && !li.pinned && /^Rarity: (Normal|Magic|Rare)/m.test(li.text), b = on ? T.findBase(li.text) : null;
    if (b && li.at !== ST.at) { ST.at = li.at; if (b.n !== ST.base) { ST.auto = true; ST.prio = ''; } ST.base = b.n; ST.ilvl = +((li.text.match(/^Item Level: (\d+)/m) || [])[1] || ST.ilvl); }
    if (!ST.auto) return;
    const R = T.targets(ST.base, ST.ilvl, { lv: s.charLevel || 1, res: (s.pob || {}).base, text: b && b.n === ST.base ? li.text : '' }); if (R) { ST.want = R.want; ST.guide = R.guide; }
  }
  const srcTxt = () => !ST.auto ? 'Lignes choisies par toi.' : ST.guide ? 'Lignes proposées d\'après ton guide.' : 'Ton guide ne dit rien pour cette pièce : lignes proposées d\'après la note des objets.';
  // désacralisation : l'os dépend du type d'objet ; au Puits des âmes on choisit 1 mod parmi 3
  const BONE = c => /Ring|Amulet|Belt/.test(c) ? 'Collarbone' : /Bow|Quiver|Crossbow|Sword|Axe|Mace|Dagger|Claw|Spear|Flail|Wand|Staff|Sceptre|Quarterstaff|Talisman|Trap/.test(c) ? 'Jawbone' : 'Rib';
  const BONES = (c, ilvl) => [['Gnawed', 0, 64], ['Preserved', 0, 99], ['Ancient', 40, 99]].filter(x => ilvl <= x[2]).map(([t, floor]) => [`${t} ${BONE(c)}`, floor]);
  const baseBy = {}; for (const b of C.bases) baseBy[b.n.toLowerCase()] = b;
  const wOf = (m, tags) => { for (const [k, v] of m.w) if (tags.includes(k)) return v; return 0; };
  const price = (P, n) => { const v = P && P[n.toLowerCase()]; if (v != null) return v; if (/^(Gnawed|Preserved|Ancient) /.test(n)) return DEF[n.split(' ')[0]]; if (/^Omen/.test(n)) return DEF.Omen; if (/Essence/.test(n)) return DEF.Essence; return DEF[n] ?? 1; };
  const nf = v => v >= 100 ? Math.round(v).toLocaleString('fr-FR') : v >= 10 ? v.toFixed(0) : v >= 1 ? v.toFixed(1) : v.toFixed(2);

  function pools(b, ilvl) {
    const G = { P: {}, S: {} };
    for (const [id, m] of Object.entries(C.mods)) {
      const w = wOf(m, b.tg); if (!w) continue;
      (G[m.t][m.g] = G[m.t][m.g] || []).push({ id, ...m, wt: w });
    }
    for (const s of ['P', 'S']) for (const g of Object.keys(G[s])) { G[s][g].sort((a, c) => c.l - a.l); G[s][g].forEach((m, i) => m.tier = i + 1); G[s][g] = G[s][g].filter(m => m.l <= ilvl); if (!G[s][g].length) delete G[s][g]; }
    return G;
  }
  function essences(b) {
    const cls = ESS_CLASS[b.c] || b.c, out = [];
    for (const e of C.ess) { const mid = e.m[cls]; if (!mid) continue; const m = C.mods[mid]; out.push({ n: e.n, lv: e.lv, perfect: /^Perfect|Hysteria|Delirium|Horror|Insanity|Abyss|Breach/.test(e.n), mid, g: m ? m.g : mid, t: m ? m.t : '?', l: m ? m.l : e.lv, x: m ? m.x : e.n }); }
    return out;
  }
  // chance qu'une orbe (niveau min "floor") touche un des mods visés
  function chance(G, sides, floor, have, targets) {
    let wt = 0, wa = 0;
    for (const s of sides) for (const [g, L] of Object.entries(G[s])) {
      if (have.has(g)) continue;
      for (const m of L) { if (m.l < floor) continue; wa += m.wt; const t = targets[g]; if (t && m.tier <= t.tier) wt += m.wt; }
    }
    return wa ? wt / wa : 0;
  }
  function bestVariant(P, fam, G, sides, have, targets, omen, missCost = 0, spare = 0) {
    let best = null;
    for (const [n, floor] of FAM[fam]) {
      const p = chance(G, sides, floor, have, targets); if (p <= 0) continue;
      const cost = (price(P, n) + (omen ? price(P, omen) : 0)) / p + Math.max(0, 1 / p - 1 - spare) * missCost;
      if (!best || cost < best.cost) best = { n, floor, p, cost };
    }
    return best;
  }
  const sideName = s => s === 'P' ? 'préfixe' : 'suffixe';
  const omenSide = (s, kind) => `Omen of ${s === 'P' ? 'Sinistral' : 'Dextral'} ${kind}`;

  function plan(P) {
    const b = baseBy[ST.base.toLowerCase()]; if (!b) return { err: 'Choisis une base.' };
    const G = pools(b, ST.ilvl), E = essences(b);
    const W = Object.entries(ST.want).map(([k, t]) => { const [s, g] = k.split('|'); return { s, g, tier: t }; });
    if (!W.length) return { err: 'Coche les préfixes et suffixes que tu veux.' };
    const steps = [], have = new Set(), cnt = { P: 0, S: 0 };
    const spare = { P: 3 - W.filter(w => w.s === 'P').length, S: 3 - W.filter(w => w.s === 'S').length };
    const lab = g => { const w = W.find(x => x.g === g); const L = w && G[w.s][g]; const m = L && (L.find(x => x.tier === w.tier) || L[0]); if (m) return m.x + ' (T' + m.tier + '+)'; const e = E.find(x => x.g === g); return e ? e.x : g; };
    const left = () => W.filter(w => !have.has(w.g));
    const tg = (list) => Object.fromEntries(list.map(w => [w.g, w]));
    const needLvl = Math.max(...W.map(w => { const L = (G[w.s][w.g] || []).find(m => m.tier === w.tier); return L ? L.l : 0; }));
    steps.push({ c: `${b.n} blanc (normal)`, why: `Niveau d'objet ${ST.ilvl}${needLvl ? ` : il faut au moins ${needLvl} pour tes tiers` : ''}.`, base: 1 });
    // mods que seule une essence parfaite / corrompue donne (pas dans le pool normal)
    const essOnly = W.filter(w => !G[w.s][w.g]);
    // essence normale pour le mod le plus dur à obtenir
    const natural0 = W.filter(w => G[w.s][w.g]);
    // mod prioritaire → désacralisation (1 mod au choix parmi 3) ; par défaut le plus dur à obtenir
    const hard0 = natural0.map(w => ({ w, p: chance(G, [w.s], 0, new Set(), tg([w])) })).sort((a, c) => a.p - c.p);
    const prio = natural0.find(w => w.s + '|' + w.g === ST.prio) || (hard0[0] && hard0[0].w);
    const natural = natural0.filter(w => w !== prio);
    const hard = natural.map(w => ({ w, p: chance(G, [w.s], 0, new Set(), tg([w])) })).sort((a, c) => a.p - c.p);
    let essPick = null;
    // un seul mod d'essence (mod « crafté ») par objet : si un mod n'existe que par essence, c'est lui qui prend la place
    const warn = [];
    const maxCraft = ST.astrid ? 2 : 1;
    if (essOnly.length > maxCraft) warn.push(`Impossible d'avoir ${essOnly.length} mods d'essence : un objet n'accepte qu'un seul mod crafté (sauf avec la rune Astrid's Creativity). Seul le premier est gardé.`);
    essOnly.splice(maxCraft);
    for (const { w } of (essOnly.length ? [] : hard)) {
      const cands = E.filter(e => !e.perfect && e.g === w.g);
      const ok = cands.filter(e => { const L = G[w.s][w.g] || []; const m = L.find(x => x.id === e.mid) || C.mods[e.mid]; const tier = L.find(x => x.id === e.mid)?.tier; return tier ? tier <= w.tier : true; });
      if (ok.length) { essPick = { e: ok.sort((a, c) => price(P, a.n) - price(P, c.n))[0], w }; break; }
    }
    // 1) Transmutation
    const tTargets = natural.filter(w => !essPick || w.g !== essPick.w.g);
    if (tTargets.length) {
      const v = bestVariant(P, 'trans', G, ['P', 'S'], have, tg(tTargets));
      if (v) {
        const sideW = s => chance(G, [s], v.floor, have, tg(tTargets.filter(w => w.s === s)));
        const s1 = sideW('P') >= sideW('S') ? 'P' : 'S';
        const hit = tTargets.filter(w => w.s === s1).sort((a, c) => chance(G, [s1], v.floor, have, tg([c])) - chance(G, [s1], v.floor, have, tg([a])))[0] || tTargets[0];
        steps.push({ c: v.n, p: v.p, n: 1 / v.p, cost: v.cost, why: `Rend l'objet magique avec 1 mod. Vise : ${tTargets.map(w => lab(w.g)).join(' · ')}.`, miss: 'Raté : prends une nouvelle base blanche (il n\'y a pas d\'orbe pour relancer un objet magique).' });
        have.add(hit.g); cnt[hit.s]++;
        // 2) Augmentation sur l'autre côté
        const other = hit.s === 'P' ? 'S' : 'P';
        const aT = tTargets.filter(w => w.s === other && !have.has(w.g));
        if (aT.length) {
          const a = bestVariant(P, 'aug', G, [other], have, tg(aT));
          if (a) { const h2 = aT[0]; steps.push({ c: a.n, p: a.p, n: 1 / a.p, cost: a.cost, why: `Ajoute le ${sideName(other)} (un objet magique a 1 préfixe + 1 suffixe).`, miss: `Raté : le ${sideName(other)} inutile prend une place, tu l'enlèveras plus tard (Annulment + ${omenSide(other, 'Annulment')}).` }); have.add(h2.g); cnt[other]++; spare[other] = Math.max(0, spare[other] - (1 / a.p - 1) * 0); }
        }
      }
    } else steps.push({ c: 'Orb of Transmutation', n: 1, cost: price(P, 'Orb of Transmutation'), why: 'Rend l\'objet magique (le mod importe peu, l\'essence donne le mod voulu).' });
    // 3) Passage en rare : essence (mod garanti) ou Regal
    if (essPick) {
      steps.push({ c: essPick.e.n, p: 1, n: 1, cost: price(P, essPick.e.n), why: `Objet magique → rare, ajoute à coup sûr : ${C.mods[essPick.e.mid]?.x || lab(essPick.w.g)}.`, ess: 1 });
      have.add(essPick.w.g); cnt[essPick.w.s]++;
    } else {
      const L = left().filter(w => G[w.s][w.g]);
      if (L.length) {
        const sp = ['P', 'S'].map(s => ({ s, n: L.filter(w => w.s === s).length })).sort((a, c) => c.n - a.n)[0].s;
        const om = cnt.P < 3 && cnt.S < 3 ? omenSide(sp, 'Coronation') : null;
        const r = bestVariant(P, 'regal', G, [sp], have, tg(L.filter(w => w.s === sp)), om);
        if (r) { steps.push({ c: r.n, o: om, p: r.p, n: 1 / r.p, cost: r.cost, why: `Objet magique → rare, ajoute un ${sideName(sp)}.`, miss: `Raté : continue, tu enlèveras le mod inutile avec Annulment + ${omenSide(sp, 'Annulment')}.` }); const h = L.find(w => w.s === sp); have.add(h.g); cnt[sp]++; }
      } else steps.push({ c: 'Regal Orb', n: 1, cost: price(P, 'Regal Orb'), why: 'Objet magique → rare.' });
    }
    // 3b) Désacralisation pour le mod prioritaire
    if (prio) {
      const sd = prio.s;
      if (cnt[sd] >= 3) { steps.push({ c: 'Orb of Annulment', o: omenSide(sd, 'Annulment'), n: 1, cost: price(P, 'Orb of Annulment') + price(P, omenSide(sd, 'Annulment')), why: `Libère une place en ${sideName(sd)} pour la désacralisation.` }); cnt[sd]--; }
      const om = cnt[sd === 'P' ? 'S' : 'P'] >= 3 ? null : omenSide(sd, 'Necromancy');
      const redo = price(P, 'Orb of Annulment') + price(P, 'Omen of Light');
      let best = null;
      for (const [bn, floor] of BONES(b.c, ST.ilvl)) for (const echo of [0, 1]) {
        const p1 = chance(G, [sd], floor, have, tg([prio])); if (p1 <= 0) continue;
        const pr = 1 - Math.pow(1 - p1, echo ? 6 : 3);
        const per = price(P, bn) + (om ? price(P, om) : 0) + (echo ? price(P, 'Omen of Abyssal Echoes') : 0);
        const cost = per / pr + (1 / pr - 1) * redo;
        if (!best || cost < best.cost) best = { bn, floor, echo, pr, cost };
      }
      if (best) {
        steps.push({ c: best.bn, o: [om, best.echo ? 'Omen of Abyssal Echoes' : null].filter(Boolean).join(' + ') || null, p: best.pr, n: 1 / best.pr, cost: best.cost, prio: 1,
          why: `Mod prioritaire : ${lab(prio.g)}. L'os ajoute un ${sideName(sd)} caché ; au Puits des âmes (acte 2) tu choisis 1 mod parmi 3${best.echo ? ' (l\'omen Abyssal Echoes te laisse relancer les 3 choix une fois)' : ''}.${best.floor ? ' Ancient : jamais de mod sous le niveau 40.' : ''}`,
          miss: `Aucun des 3 choix n'est bon : prends le moins mauvais, puis Orb of Annulment + Omen of Light (retire seulement le mod désacralisé) et recommence.` });
        have.add(prio.g); cnt[sd]++;
      }
    }
    // 4) Exalted ciblés pour le reste
    let guard = 0;
    while (left().some(w => G[w.s][w.g]) && guard++ < 8) {
      const L = left().filter(w => G[w.s][w.g]);
      const s = ['P', 'S'].map(x => ({ x, n: L.filter(w => w.s === x).length })).filter(o => o.n).sort((a, c) => c.n - a.n)[0].x;
      if (cnt[s] >= 3) { steps.push({ c: 'Orb of Annulment', o: omenSide(s, 'Annulment'), n: 1, cost: price(P, 'Orb of Annulment') + price(P, omenSide(s, 'Annulment')), why: `Les ${sideName(s)}s sont pleins : enlève un ${sideName(s)} au hasard pour faire de la place.` }); cnt[s]--; }
      const otherFull = cnt[s === 'P' ? 'S' : 'P'] >= 3;
      const om = otherFull ? null : omenSide(s, 'Exaltation');
      const mc = price(P, 'Orb of Annulment') + price(P, omenSide(s, 'Annulment'));
      const x = bestVariant(P, 'exalt', G, [s], have, tg(L.filter(w => w.s === s)), om, mc, spare[s]);
      if (!x) break;
      const h = L.filter(w => w.s === s)[0];
      const miss = 1 / x.p - 1, ann = Math.max(0, miss - spare[s]); spare[s] = Math.max(0, spare[s] - miss);
      steps.push({ c: x.n, o: om, p: x.p, n: 1 / x.p, ann, cost: x.cost, why: `Ajoute un ${sideName(s)}. Vise : ${L.filter(w => w.s === s).map(w => lab(w.g)).join(' · ')}.${otherFull ? ' (Pas besoin d\'omen : les ' + sideName(s === 'P' ? 'S' : 'P') + 's sont déjà pleins.)' : ''}`, miss: `Raté : ${spare[s] > 0 || ann < 0.5 ? `si tu as encore une place libre en ${sideName(s)}, relance direct. Sinon, ` : ''}Orb of Annulment + ${omenSide(s, 'Annulment')} retire un ${sideName(s)} au hasard (il peut retirer un bon mod), puis recommence.${ann >= 0.5 ? ` Compte ≈ ${nf(ann)} Annulment en moyenne.` : ''}` });
      have.add(h.g); cnt[s]++;
    }
    // 5) mods seulement donnés par une essence parfaite / corrompue
    for (const w of essOnly) {
      const e = E.filter(x => x.g === w.g).sort((a, c) => price(P, a.n) - price(P, c.n))[0];
      if (!e) continue;
      const om = omenSide(w.s, 'Crystallisation');
      steps.push({ c: e.n, o: om, n: 1, cost: price(P, e.n) + price(P, om), why: `Sur l'objet rare : retire un ${sideName(w.s)} (grâce à l'omen) et ajoute à coup sûr : ${lab(w.g)}. Garde un ${sideName(w.s)} inutile exprès pour ça.` });
      have.add(w.g);
    }
    // bijoux : catalyseur (qualité d'un type de mod) + Omen of Catalysing Exaltation pour pousser ce type
    if (/Ring|Amulet/.test(b.c)) {
      const CATS = [[/life/i, 'Flesh Catalyst', 'vie'], [/resistance/i, 'Adaptive Catalyst', 'attributs/résistances'], [/cold/i, "Tul's Catalyst", 'froid'], [/lightning/i, "Esh's Catalyst", 'foudre'], [/attack|accuracy/i, 'Reaver Catalyst', 'attaque'], [/speed/i, 'Skittering Catalyst', 'vitesse'], [/evasion|armour|energy shield/i, 'Carapace Catalyst', 'défenses']];
      const need = left().length ? left() : W; const txt = need.map(w => lab(w.g)).join(' ');
      const c = CATS.find(([re]) => re.test(txt));
      if (c) steps.splice(Math.max(1, steps.findIndex(x => /Exalted/.test(x.c))), 0, { c: c[1], o: 'Omen of Catalysing Exaltation', n: 1, cost: price(P, c[1]) * 10 + price(P, 'Omen of Catalysing Exaltation'), opt: 1, why: `Astuce bijou : monte la qualité avec ${c[1]} (mods de ${c[2]}), puis active l'omen avant ton Exalted : la qualité est consommée pour augmenter la chance d'un mod de ce type.` });
    }
    // fracture : fige un mod au hasard quand l'objet a au moins 4 mods
    if (W.length >= 4) steps.push({ c: 'Fracturing Orb', n: 1, cost: price(P, 'Fracturing Orb'), opt: 1, why: 'Optionnel, quand l\'objet a 4 mods : fige un mod au hasard pour de bon (Chaos et Annulment ne peuvent plus le toucher). Garde seulement des bons mods avant, pour ne pas figer un mod inutile.' });
    if (ST.astrid && essOnly.length) steps.splice(1, 0, { c: "Astrid's Creativity (rune)", n: 1, cost: price(P, "Astrid's Creativity"), why: 'Mets la rune dans un socket : elle autorise un 2e mod crafté (essence). En 1.0 elle reste liée au socket (tu ne pourras pas la remplacer par une meilleure rune), et elle ne tombe qu\'en zone niveau 65+ : à acheter sur le trade (≈ 1,5 Divine).' });
    steps.push({ c: 'Divine Orb', n: 1, cost: price(P, 'Divine Orb'), why: 'Facultatif, à la fin : relance les valeurs des mods dans leur fourchette.', opt: 1 });
    const total = steps.filter(x => !x.opt && x.cost).reduce((a, x) => a + x.cost, 0);
    return { steps, total, b, warn };
  }

  function render(s) {
    const P = s.craftCur || {};
    if (!ST.base) { const it = s.items && s.items.gants && window.ITEMS ? window.ITEMS.parseItem(s.items.gants) : null; ST.base = (it && it.base && baseBy[it.base.toLowerCase()]) ? it.base : 'Firm Bracers'; }
    propose(s);
    const b = baseBy[ST.base.toLowerCase()];
    const G = b ? pools(b, ST.ilvl) : { P: {}, S: {} };
    const E = b ? essences(b) : [];
    const q = ST.q.toLowerCase();
    const col = side => {
      const rows = Object.entries(G[side]).map(([g, L]) => ({ g, L })).filter(o => !q || o.g.toLowerCase().includes(q) || o.L[0].x.toLowerCase().includes(q));
      const eo = E.filter(e => e.t === side && !G[side][e.g] && (!q || e.x.toLowerCase().includes(q)));
      const nsel = Object.keys(ST.want).filter(k => k[0] === side).length;
      return `<section class="cside"><h3>${side === 'P' ? 'Préfixes' : 'Suffixes'} <small>${nsel}/3</small></h3><ul>${rows.map(({ g, L }) => { const k = side + '|' + g, on = ST.want[k] != null; const t = on ? ST.want[k] : L[Math.min(2, L.length - 1)].tier; const m = L.find(x => x.tier === t) || L[0];
        return `<li class="${on ? 'on' : ''}"><label><input type="checkbox" data-cw="${esc(k)}" ${on ? 'checked' : ''} ${!on && nsel >= 3 ? 'disabled' : ''}><span>${esc(m.x)}</span></label>${on ? `<button class="cstar ${(ST.prio || '') === k ? 'on' : ''}" data-cprio="${esc(k)}" title="Mod prioritaire : obtenu par désacralisation (1 au choix parmi 3)">★</button>` : ''}<select data-ct="${esc(k)}">${L.map(x => `<option value="${x.tier}" ${x.tier === t ? 'selected' : ''}>T${x.tier} (niv ${x.l})</option>`).join('')}</select></li>`; }).join('')}
        ${eo.map(e => { const k = side + '|' + e.g, on = ST.want[k] != null; const essTaken = Object.keys(ST.want).filter(w => w !== k && !G[w[0]][w.slice(2)]).length >= (ST.astrid ? 2 : 1); return `<li class="ess ${on ? 'on' : ''}"><label title="${essTaken && !on ? 'Tu as déjà un mod d\'essence : 1 seul mod crafté par objet' : ''}"><input type="checkbox" data-cw="${esc(k)}" ${on ? 'checked' : ''} ${!on && (nsel >= 3 || essTaken) ? 'disabled' : ''}><span>${esc(e.x)}</span></label><em>essence</em></li>`; }).join('')}</ul></section>`;
    };
    const R = plan(P);
    const stepsHtml = R.err ? `<p class="wait">${R.err}</p>` : `${(R.warn || []).map(w => `<p class="cwarn">${esc(w)}</p>`).join('')}<p class="cnote">${ST.astrid ? '2 mods craftés autorisés (rune Astrid).' : '1 seul mod crafté (essence) par objet.'} ★ = mod prioritaire, obtenu par désacralisation (1 au choix parmi 3) ; sinon le plus dur à obtenir.</p><ol class="csteps">${R.steps.map((x, i) => `<li class="${x.opt ? "opt" : ""}${x.base ? " basest" : ""}${x.prio ? " prio" : ""}"><div class="ch"><b>${esc(x.c)}</b>${x.o ? `<span class="om">+ ${esc(x.o)}</span>` : ''}${x.p != null && x.p < 1 ? `<em>${Math.round(x.p * 1000) / 10} % · ≈ ${nf(x.n)} essai${x.n >= 1.5 ? 's' : ''}</em>` : ''}${x.cost ? `<i>≈ ${nf(x.cost)} ex</i>` : ''}</div><p>${esc(x.why)}</p>${x.miss ? `<p class="miss">${esc(x.miss)}</p>` : ''}</li>`).join('')}</ol><div class="ctot">Coût moyen estimé : <b>≈ ${nf(R.total)} ex</b><small>Chances calculées à poids égaux entre les tiers (GGG ne publie pas les vrais poids) : c'est une estimation.</small></div>`;
    return `<div class="craft"><div class="cleft">
      <section class="cbase"><h3>Base</h3>
        <label>Objet<input list="cbDl" data-cb="base" value="${esc(ST.base)}"></label>
        <label>Niveau d'objet<input type="number" data-cb="ilvl" value="${ST.ilvl}" min="1" max="86"></label>
        <label>Filtrer les mods<input data-cb="q" value="${esc(ST.q)}" placeholder="vie, résistance…"></label>
        <div class="cfrom">${['arme', 'carquois', 'casque', 'torse', 'gants', 'bottes', 'ceinture', 'amulette', 'anneau1'].map(k => `<button data-cfrom="${k}">${{ arme: 'Arme', carquois: 'Carquois', casque: 'Casque', torse: 'Torse', gants: 'Gants', bottes: 'Bottes', ceinture: 'Ceinture', amulette: 'Amulette', anneau1: 'Anneau' }[k]}</button>`).join('')}</div>
        <label class="castrid"><span><input type="checkbox" data-castrid="1" ${ST.astrid ? 'checked' : ''}> J'ai la rune Astrid's Creativity (2 mods craftés, endgame)</span></label>
        <p class="cnote">${srcTxt()}</p>${ST.auto ? '' : '<button class="creset" data-creset="1">Reprendre les propositions</button>'}
        <datalist id="cbDl">${C.bases.map(x => `<option value="${esc(x.n)}">${esc(x.c)}</option>`).join('')}</datalist>
        ${b ? `<p class="cinfo">${esc(b.c)}${b.s ? ' · ' + esc(b.s) : ''}</p>` : '<p class="miss">Base inconnue</p>'}
      </section>
      <section class="clivebox">${live(s) || '<h3>Craft en cours</h3><p class="cnote">En jeu : survole l\'objet et appuie sur <kbd>*</kbd> après chaque currency.</p>'}</section></div>
      ${col('P')}${col('S')}
      <section class="cplan"><h3>En partant d'une base blanche</h3>${stepsHtml}</section>
    </div>`;
  }
  function onInput(e, redraw) {
    const t = e.target;
    if (t.dataset.cb) { if (t.dataset.cb === 'ilvl') ST.ilvl = Math.max(1, Math.min(86, +t.value || 1)); else if (t.dataset.cb === 'base') { if (!baseBy[t.value.toLowerCase()]) return; ST.base = baseBy[t.value.toLowerCase()].n; ST.want = {}; ST.auto = true; } else ST.q = t.value; return redraw(t.dataset.cb); }
    if (t.dataset.castrid) { ST.astrid = t.checked; return redraw(); }
    if (t.dataset.cw || t.dataset.ct) ST.auto = false;
    if (t.dataset.cw) { if (t.checked) { const [s, g] = t.dataset.cw.split('|'); const b = baseBy[ST.base.toLowerCase()]; const L = b && pools(b, ST.ilvl)[s][g]; ST.want[t.dataset.cw] = L ? L[Math.min(2, L.length - 1)].tier : 1; } else delete ST.want[t.dataset.cw]; return redraw(); }
    if (t.dataset.ct) { if (ST.want[t.dataset.ct] == null) ST.want[t.dataset.ct] = +t.value; else ST.want[t.dataset.ct] = +t.value; return redraw(); }
  }
  function onClick(e, s, redraw) {
    const f = e.target.closest('[data-cfrom]'); if (f) { const txt = (s.items || {})[f.dataset.cfrom]; const it = txt && window.ITEMS ? window.ITEMS.parseItem(txt) : null; if (it && it.base && baseBy[it.base.toLowerCase()]) { ST.base = it.base; const il = +((txt.match(/^Item Level: (\d+)/m) || [])[1] || 0); if (il) ST.ilvl = il; ST.want = {}; ST.auto = true; } return redraw(), true; }
    const pr = e.target.closest('[data-cprio]'); if (pr) { ST.prio = ST.prio === pr.dataset.cprio ? '' : pr.dataset.cprio; return redraw(), true; }
    if (e.target.closest('[data-creset]')) { ST.auto = true; ST.prio = ''; return redraw(), true; }
    return false;
  }

  // ---- Suivi en direct : lit l'objet copié (touche * du pavé numérique = copie avancée) ----
  const norm = t => String(t).replace(/(-?[\d.]+)\((-?[\d.]+)-(-?[\d.]+)\)/g, '#').replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, '#').replace(/-?\d+(?:\.\d+)?/g, '#').replace(/\s+/g, ' ').trim().toLowerCase().replace(/^\+/, '');
  function readItem(text) {
    const L = String(text).replace(/\r/g, '').split('\n').map(l => l.trim());
    const rar = (text.match(/^Rarity: (\w+)/m) || [])[1] || 'Normal';
    const base = L[0] && /^Item Class/.test(L[0]) ? (rar === 'Normal' || rar === 'Magic' ? null : L[3]) : null;
    const mods = [];
    for (let i = 0; i < L.length; i++) {
      const h = L[i].match(/^\{ ?(Prefix|Suffix|Desecrated Prefix|Desecrated Suffix|Crafted Prefix|Crafted Suffix)?.*?Modifier(?: "([^"]*)")?(?: \(Tier: (\d+)\))?/);
      if (!h || !/Modifier/.test(L[i])) continue;
      const side = /Prefix/.test(L[i]) ? 'P' : /Suffix/.test(L[i]) ? 'S' : null; if (!side) continue;
      const lines = []; let j = i + 1; while (j < L.length && L[j] && !/^\{/.test(L[j]) && !/^-+$/.test(L[j])) lines.push(L[j++]);
      mods.push({ s: side, tier: h[3] ? +h[3] : null, txt: lines.join(' / ').replace(/\s*\((?:crafted|desecrated)\)/gi, ''), des: /Desecrated/i.test(L[i]), crafted: /Crafted|Essence/i.test(L[i]), unrev: /Unrevealed/i.test(lines.join(' ')) });
    }
    return { rar, mods, unrev: /Unrevealed Desecrated|Unrevealed/i.test(text), corrupted: /^Corrupted$/m.test(text) };
  }
  function valLine(li) {
    const T = li.trade; if (!T) return it0(li) ? '<p class="cval">Valeur : objet normal, pas d\'estimation.</p>' : '';
    if (T.kind === 'wait') return '<p class="cval">Valeur : recherche sur le trade…</p>';
    if (T.kind === 'err') return `<p class="cval">Valeur : trade injoignable (${esc(T.err || '')})</p>`;
    if (T.kind === 'trade') return T.n ? `<p class="cval"><span>Prix du marché</span><b>${T.mk.lbl}</b><small>${T.mk.ex ? `soit ${T.mk.ex} · ` : ''}${T.total} annonce${T.total > 1 ? 's' : ''}${T.mk.next ? ` · annonce isolée, la suivante à ${T.mk.next}` : ''}</small></p>` : '<p class="cval">Valeur : aucun objet proche en vente (probablement peu de valeur, ou très rare).</p>';
    return '';
  }
  const it0 = li => /^Rarity: Normal/m.test(li.text || '');
  function live(s, compact) {
    const li = s.lastItem; if (!li || !li.craft || !li.text) return '';
    propose(s);
    const b = baseBy[ST.base.toLowerCase()]; const it = readItem(li.text);
    const G = b ? pools(b, ST.ilvl) : { P: {}, S: {} };
    // reconnaître chaque mod de l'objet
    const gOf = m => { for (const [g, Ls] of Object.entries(G[m.s])) for (const x of Ls) if (norm(x.x) === norm(m.txt)) return g; return null; };
    const W = Object.entries(ST.want).map(([k, t]) => { const [sd, g] = k.split('|'); return { s: sd, g, tier: t, k }; });
    const got = new Set(); const rows = it.mods.map(m => { const g = gOf(m); const w = W.find(x => x.g === g && x.s === m.s); const ok = w && (m.tier == null || m.tier <= w.tier); if (ok) got.add(w.k); return { ...m, g, ok, low: w && !ok }; });
    const cnt = { P: rows.filter(r => r.s === 'P').length, S: rows.filter(r => r.s === 'S').length };
    const junk = { P: rows.filter(r => r.s === 'P' && !r.ok).length, S: rows.filter(r => r.s === 'S' && !r.ok).length };
    const miss = W.filter(w => !got.has(w.k));
    const labl = w => { const Ls = G[w.s][w.g]; const m = Ls && (Ls.find(x => x.tier === w.tier) || Ls[0]); return m ? m.x : w.g; };
    const prioK = ST.prio || ((W.filter(w => G[w.s][w.g]).map(w => ({ w, p: chance(G, [w.s], 0, new Set(), { [w.g]: w }) })).sort((a, c) => a.p - c.p)[0] || {}).w || {}).k || '';
    const om = (sd, k) => `Omen of ${sd === 'P' ? 'Sinistral' : 'Dextral'} ${k}`;
    let next = '';
    if (it.corrupted) next = 'Objet corrompu : on ne peut plus le crafter.';
    else if (!W.length) next = 'Plus rien d\'utile à ajouter sur cet objet.';
    else if (it.rar === 'Normal') next = 'Utilise une Orb of Transmutation.';
    else if (it.rar === 'Magic') {
      if (rows.length === 1) { const other = rows[0].s === 'P' ? 'S' : 'P'; next = rows[0].ok || miss.length ? `Orb of Augmentation (pour le ${other === 'P' ? 'préfixe' : 'suffixe'}).` : 'Raté : nouvelle base blanche.'; if (!rows[0].ok && W.every(w => w.s !== rows[0].s || got.has(w.k))) next = 'Le mod n\'est pas bon : prends une nouvelle base, ou continue quand même.'; }
      else next = 'Passe en rare : essence (si le plan en prévoit une) ou Regal Orb.';
    } else if (it.unrev) next = 'Va au Puits des âmes (acte 2) révéler le mod désacralisé : choisis le bon parmi les 3.';
    else if (!miss.length) next = '✔ Tous tes mods sont là ! Divine Orb si tu veux de meilleures valeurs.';
    else {
      const pm = miss.find(w => w.k === prioK) || null;
      const sd = (pm || miss[0]).s, other = sd === 'P' ? 'S' : 'P';
      if (cnt[sd] >= 3) next = junk[sd] ? `Les ${sd === 'P' ? 'préfixes' : 'suffixes'} sont pleins : Orb of Annulment + ${om(sd, 'Annulment')} (retire un ${sd === 'P' ? 'préfixe' : 'suffixe'} au hasard).` : 'Plus de place de ce côté.';
      else if (pm && !rows.some(r => r.des)) next = `Désacralise (${b ? `Preserved ${BONE(b.c)}` : 'os'}) + ${om(sd, 'Necromancy')}, puis Puits des âmes.`;
      else if (rows.some(r => r.des && !r.ok) && pm) next = `Le mod désacralisé n'est pas bon : Orb of Annulment + Omen of Light, puis redésacralise.`;
      else next = `Exalted Orb${cnt[other] >= 3 ? '' : ' + ' + om(sd, 'Exaltation')} (vise ${labl(pm || miss[0])}).`;
    }
    // même conseil que « Améliorer un drop » tant que les lignes sont celles proposées
    const slot = window.CP_SLOT && window.CP_SLOT(s, li), R = ST.auto && !it.corrupted && !it.unrev && slot && window.CRAFTP ? window.CP_PLAN(s, li.text, slot) : null, t0 = R && R.rec && R.rec.show[0];
    if (R && R.no) next = `${R.title}. ${R.why}`;
    else if (t0) next = `${t0.c}${t0.omen ? ` + ${t0.omen}` : ''} : ${t0.why}. ${R.rec.keep}`;
    const mrow = r => `<li class="${r.ok ? 'ok' : r.low ? 'low' : 'bad'}"><i>${r.s}${r.tier ? r.tier : ''}</i><span>${esc(r.txt)}${r.des || r.crafted || r.low ? `<em>${[r.des ? 'désacralisé' : '', r.crafted ? 'crafté' : '', r.low ? 'tier trop bas' : ''].filter(Boolean).join(' · ')}</em>` : ''}</span><b>${r.ok ? '✔' : r.low ? '~' : '✕'}</b></li>`;
    return `<div class="clive${compact ? ' compact' : ''}"><div class="clh"><b>Craft en cours</b><div class="clk"><span>${esc(it.rar)}</span><span><b>${got.size}</b>/${W.length} voulus</span><span>P <b>${cnt.P}</b>/3</span><span>S <b>${cnt.S}</b>/3</span></div></div>
      <ul>${rows.map(mrow).join('') || '<li>Aucun mod</li>'}</ul>
      ${miss.length && W.length ? `<div class="clm"><h4>Lignes à viser</h4><ul>${miss.map(w => `<li><i>${w.s}</i>${esc(labl(w))}</li>`).join('')}</ul></div>` : ''}
      <p class="cnote">${srcTxt()}${ST.auto ? ' Tu peux les changer dans la page Craft.' : ''}</p>${valLine(li)}<p class="cnext">➜ ${esc(next)}</p><small>Après chaque currency : survole l'objet et appuie sur <kbd>*</kbd> (pavé numérique).</small></div>`;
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
  window.CRAFTUI = { potential, freeOf, affixes, baseDps, render, onInput, onClick, live, score, state: ST };
})();
