// Conseil de la bulle Alt : une seule réponse par objet, avec la raison.
// À porter, À crafter, À vendre, À garder, À laisser (ou À tailler pour les gemmes brutes). Règles dans un ordre fixe, rien n'est tiré au hasard.
// Ce que l'overlay ne sait pas est dit : objet non identifié, prix inconnu, calcul en cours.
(() => {
  const n0 = v => Math.round(v), pc = v => (v > 0 ? '+' : '') + n0(v) + ' %', pl = (n, a) => `${n} ${a}${n > 1 ? 's' : ''}`;
  const ex = v => v >= 10 ? n0(v) : v >= 1 ? +v.toFixed(1) : +v.toFixed(2);
  // ce qu'un perso de ce niveau met d'ordinaire dans une pièce (mêmes paliers que craftpaths.js)
  const means = lv => lv < 30 ? 3 : lv < 50 ? 8 : lv < 65 ? 20 : lv < 80 ? 60 : 150;
  const MIN = 1, BIG = 3;   // à partir de 1 exalt ça vaut une annonce ; 3 fois les moyens du niveau = mieux vaut l'argent
  const reqLv = t => +((/^Requires:?.*?Level (\d+)/m.exec(t) || /^Level: (\d+)/m.exec(t) || [])[1] || 0);
  const A = (k, title, why) => ({ k, title, why: why || '' });
  const CSS = { porter: 'go', crafter: 'craft', vendre: 'gold', garder: 'mid', laisser: 'no', tailler: 'go', attendre: 'wait', savoir: 'mid', porte: 'mid' };

  // lignes que les autres joueurs cherchent, quel que soit le build, si leur tier est haut (T1 = le meilleur)
  const ATK = /^(Bows|Crossbows|Spears|Quarterstaves|Flails|Talismans|Daggers|Claws|Quivers)$|Maces|Swords|Axes/, CAST = /^(Wands|Staves|Sceptres|Foci)$/;
  const WANT = [[/to maximum Life$/], [/^\+?[\d.()-]+% to (Fire|Cold|Lightning|Chaos|all Elemental)/], [/increased Movement Speed$/], [/to Spirit$/], [/to Level of all/], [/increased Rarity of Items/], [/to maximum Energy Shield$/], [/maximum .*Resistance/],
    [/increased Attack Speed$/, c => !CAST.test(c)], [/increased Cast Speed$/], [/Adds .* Damage/i], [/increased (Armour|Evasion|Energy Shield|Physical Damage|Spell Damage)/i, c => !/Rings|Amulets/.test(c)], [/as Extra/], [/Critical (Damage Bonus|Hit Chance)/, c => ATK.test(c) || CAST.test(c) || /Amulets|Gloves|Jewels/.test(c)], [/Elemental Damage with Attacks/]];
  function sought(text, cls) {
    const L = String(text).split(/\r?\n/).map(l => l.trim()), out = []; let n = 0;
    for (let i = 0; i < L.length; i++) {
      const h = /^\{.*\b(Prefix|Suffix) Modifier.*?(?:\(Tier: (\d+)\))?[^)]*\}$/.exec(L[i]); if (!h) continue; n++;
      const t = +((/\(Tier: (\d+)\)/.exec(L[i]) || [])[1] || 99), l = L[i + 1] || '';
      if (t <= 3 && WANT.some(([re, f]) => re.test(l) && (!f || f(cls)))) out.push(l);
    }
    return { n: out.length, all: n };
  }

  // c = { text, cls, rar, lv, slot, name, fit, same, empty, unid, d:{slot,dps,ehp}, pobOn, pobDone, diff, mine, ms, price, mk, pk (plan de craft | undefined = pas encore), sim, next, sc, scw, guide }
  function value(c) {   // en exalts ; le prix du marché passe devant l'estimation
    if (c.mk != null) return { ex: c.mk, mk: 1 }; const p = c.price; return p && p.kind === 'ok' ? { ex: p.ex * (p.stack > 1 ? p.stack : 1), one: p.ex } : null;
  }
  const unknown = c => c.tried === 'wait' ? 'recherche du prix en cours' : c.tried === 'none' ? 'aucune annonce semblable au marché' : c.price === null || c.price === undefined ? 'les prix ne sont pas encore chargés' : 'prix inconnu, appuie sur ' + window.TOUCHES.now('price');
  function sell(c, v) { return A('vendre', 'À vendre', `${v.mk ? 'Le marché en demande' : 'Il vaut environ'} ${ex(v.ex)} ex.`); }

  function gear(c) {
    const v = value(c), lv = c.lv, M = c.mine, rl = reqLv(c.text), far = rl - lv, d = c.d;
    if (c.unid) return A('savoir', 'À identifier', 'Ses lignes sont cachées : impossible de juger avant.');
    const pk = c.pk, craft = craftOf(c);
    if (c.same) return pk === undefined && !c.locked ? A('porte', 'Déjà porté', '') : craft && craft.sure ? A('crafter', 'À crafter', `Tu le portes déjà. ${craft.why}`) : A('porte', 'Déjà porté', 'Garde-le jusqu\'à trouver mieux.');
    const high = c.sc && c.sc.hi && !c.locked && /^(Normal|Magic|Rare)$/.test(c.rar);   // l'essentiel de sa note est dans ses places libres
    const rich = v && v.ex >= BIG * means(lv), sum = d ? d.dps + d.ehp : 0;
    const miss = (c.diff || []).filter(x => x.bad && x.miss > 0), fall = (c.diff || []).filter(x => x.bad && !(x.miss > 0));
    const gain = d ? [Math.abs(d.dps) >= 0.5 ? pc(d.dps) + ' dégâts' : '', Math.abs(d.ehp) >= 0.5 ? pc(d.ehp) + ' survie' : ''].filter(Boolean).join(', ') : '';
    const up = d && d.dps >= -0.5 && d.ehp >= -0.5 && (d.dps > 1 || d.ehp > 1), down = d && d.dps <= 0.5 && d.ehp <= 0.5 && (d.dps < -1 || d.ehp < -1), same = d && Math.abs(d.dps) <= 1 && Math.abs(d.ehp) <= 1;
    const trade = d && !up && !down && !same, win = up || trade && sum >= 10 && Math.min(d.dps, d.ehp) >= -5;
    const boots = c.slot === 'bottes' && c.fit, fast = boots && c.ms >= 10 && (!d || sum > -8), slow = boots && c.ms <= -10;
    // 1. il vaut bien plus que le gain qu'il apporte
    if (rich && !(d && sum >= 25 && up && far <= 0)) return A('vendre', 'À vendre', `${ex(v.ex)} ex : avec ça tu t'achètes bien mieux à ton niveau.`);
    // 2. emplacement vide, ou mieux que la pièce portée
    if (c.fit) {
      if (!c.empty && !d && !c.pobDone && c.pobOn) return A('attendre', 'Calcul en cours', 'Je le compare à ta pièce.');
      // sans calcul possible, la note départage
      const byNote = !d && !c.empty && c.sc && c.scw.length && c.sc.now >= Math.min(...c.scw) + 8;
      const good = c.empty || win || fast || byNote, text = c.empty ? `Je ne te connais aucune pièce à cet emplacement (${c.place}).` : fast && !win ? `+${c.ms} % de vitesse de déplacement, le plus important sur des bottes.` : byNote ? `Ses lignes valent ${c.sc.now} points contre ${Math.min(...c.scw)} pour ${M} (calcul indisponible).` : `${gain} face à ${M}.`;
      if (good && !slow) {
        if (far > 0 && far <= 12) return A('garder', 'À garder', `À porter au niveau ${rl}. ${text}`);
        if (far <= 0) {
          if (miss.length) return A('garder', 'À garder', `Meilleur, mais il te manque ${miss.map(x => `${x.miss} ${c.fr(x.k)}`).join(' et ')} pour le porter.`);
          if (fall.length) return A('garder', 'À garder', `Meilleur, mais ${fall.map(x => `${c.fr(x.k)} tombe à ${x.to}${c.isRes(x.k) ? ' %' : ''}`).join(' et ')} : compense ailleurs d'abord.`);
          if (high && craft && craft.sure && !c.empty && !c.soon) return A('crafter', 'À crafter', `Il bat déjà ${M}${gain ? ` (${gain})` : ''}. ${craft.why}`);
          if (c.soon && craft && craft.sure) return A('porter', 'À porter', `${text} Ne mets pas d'orbes dessus : ton guide change d'arme au niveau ${c.soon}.`);
          return A('porter', 'À porter', `${text}${craft && craft.sure && craft.free ? ` Encore ${pl(craft.free, 'place')} à crafter.` : ''}`);
        }
      }
    }
    // 3. un prix connu
    if (v && v.ex >= MIN) return sell(c, v);
    // 4. prévu par le build plus tard
    if (c.guide) return A('garder', 'À garder', `Ton build le prévoit${c.guide > lv ? ` au niveau ${c.guide}` : ''}.`);
    // 5. bonne base ou bonnes lignes, avec de quoi les finir
    if (pk === undefined && c.fit && !c.locked && /^(Normal|Magic|Rare)$/.test(c.rar)) return A('attendre', 'Calcul en cours', 'Je regarde s\'il vaut un craft.');
    if (craft && craft.sure && far <= 12) return A('crafter', 'À crafter', `${craft.why}${far > 0 ? ` À porter au niveau ${rl}.` : ''}`);
    // 6. des lignes que les autres cherchent
    const S = sought(c.text, c.cls);
    if (S.n >= 3 && c.mk == null) return A('vendre', 'À vendre', `${pl(S.n, 'ligne')} de haut niveau très recherchée${S.n > 1 ? 's' : ''} ; ${unknown(c)}.`);
    if (c.rar === 'Unique' && !v) return A('savoir', 'Prix à vérifier', `${down ? `${gain} face à ${M}` : 'Pas utile tout de suite'} ; ${unknown(c)}.`);
    // 7. un vrai choix entre dégâts et survie
    if (c.fit && trade && Math.max(d.dps, d.ehp) >= 5 && far <= 0 && !miss.length && !fall.length && !slow) return A('porter', d.dps > d.ehp ? 'À porter si tu meurs peu' : 'À porter si tu meurs souvent', `${gain} face à ${M}.`);
    if (craft && craft.sure === 0 && far <= 12) return A('crafter', 'À crafter, si tu aimes parier', craft.why);
    if (S.n === 2 && c.mk == null && c.rar !== 'Unique') return A('vendre', 'À vendre', `Deux lignes de haut niveau, petite chance ; ${unknown(c)}.`);
    // 8. rien de tout ça
    if (high && c.fit && far <= 12) return A('garder', 'À garder', `Très bonne base à crafter (${c.sc.pot} points de potentiel), mais ${c.soon ? `ton guide change d'arme au niveau ${c.soon}` : 'aucun craft assez sûr pour l\'instant'}.`);
    if (high && !(v && v.mk)) return A('vendre', 'À vendre', `Très bonne base à crafter, mais ${c.fit ? `il demande le niveau ${rl}` : 'pas pour ton build'} ; ${unknown(c)}.`);
    const low = v ? ` ${v.mk ? 'Le marché en demande' : 'Il vaut'} ${ex(v.ex)} ex.` : '';
    if (!c.fit) return A('laisser', 'À laisser', `Ton build ne porte pas ce type de pièce.${low}`);
    if (far > 12) return A('laisser', 'À laisser', `Il demande le niveau ${rl} : tu auras trouvé mieux d'ici là.${low}`);
    if (slow) return A('laisser', 'À laisser', `Tu perdrais ${-c.ms} % de vitesse de déplacement.${low}`);
    if (d) return A('laisser', 'À laisser', `${same ? `Équivalent à ${M}` : `${gain} face à ${M}`}${pk && pk.no && !same && /base fait|utile|devant/.test(pk.why) ? ', et le craft ne le sauve pas' : c.base > 0 && c.base < 0.55 && /^(Normal|Magic|Rare)$/.test(c.rar) ? ', et sa base est faible pour ton niveau' : c.sc && !c.locked && c.sc.pot >= 15 ? c.soon ? `, et ton guide change d'arme au niveau ${c.soon}` : c.base < 0.75 ? ', et sa base n\'est pas assez bonne pour un craft' : ', et aucun craft assez sûr pour l\'instant' : ', rien à en tirer'}.${low}`);
    return A('laisser', 'À laisser', `${c.sc && c.scw.length ? `Ses lignes valent ${c.sc.now} points contre ${Math.min(...c.scw)} pour ${M}` : 'Rien de mieux que ce que tu portes'}.${low}`);
  }
  // le plan de craft en une phrase ; sure : 1 = au moins une chance sur deux environ, 0 = pari
  function craftOf(c) {
    const R = c.pk; if (!R || R.no || !R.rec || c.locked || !c.fit) return null;
    const p = R.rec.win, S = c.sim; if (S && !S.err && S.p < 0.28) return null;   // le moteur a essayé les versions finies : elles ne battent pas la pièce portée
    if (c.soon) return null;
    const g = R.g0, free = Math.max(0, 6 - R.k0), bare = R.rar === 'Normal' || !g;
    // une ligne est forte si l'objet ne pouvait presque pas recevoir mieux (à un tier près)
    const strong = (R.lines || []).filter(l => l.good && l.o && l.m && l.o.L.filter(m => m.tier < l.m.tier).length <= 1).length;
    // il faut une vraie raison d'y mettre des orbes : deux bonnes lignes dont une forte (ou une base correcte), une ligne forte sur une bonne base, ou une des meilleures bases du niveau
    if (bare ? !(c.base >= 0.9 && p >= 0.6) : g === 1 ? !(strong && c.base >= 0.75) : !(strong && (c.slot !== 'arme' || c.base >= 0.55) || c.base >= 0.55)) return null;
    const luck = p >= 0.9 ? 'réussi presque à chaque fois' : `réussi ${Math.round(p * 10)} fois sur 10`;
    const why = `${bare ? 'Une des meilleures bases de ton niveau' : `${g === 1 ? 'Une ligne forte sur une bonne base' : `${g} bonnes lignes`}, ${pl(free, 'place')} libre${free > 1 ? 's' : ''}`}. Environ ${ex(R.rec.cost)} ex, ${luck}.`;
    return p >= 0.45 ? { sure: 1, why, free } : p >= 0.28 ? { sure: 0, why, free } : null;
  }

  // gemmes, currencies, maps, tablettes, pièces, bijoux d'arbre…
  const MONEY = /^(Exalted|Divine|Chaos) Orb$|^(Greater|Perfect) (Exalted|Chaos) Orb$|^Mirror of Kalandra$/, USE = /Orb|Essence|Omen|Scrap|Whetstone|Etcher|Bauble|Prism|Jawbone|Rib|Collarbone|Catalyst|Alloy|Verisium|Iron$|Hide$|Gold$/;
  function other(c) {
    const v = value(c), lv = c.lv, cls = c.cls, rich = v && v.ex >= BIG * means(lv), sold = v && v.ex >= MIN, t = c.text;
    if (/Gem/.test(cls)) {
      if (rich) return sell(c, v);
      const g = c.gem || {};
      if (/Uncut/.test(t)) return g.cut ? A('tailler', 'À tailler', `${g.cut}${g.on ? `, pour ${g.on}` : ''}.`) : g.up ? A('tailler', 'À tailler', `Reprends ${g.up[0]} : niveau ${g.up[1]} vers ${g.up[2]}.`) : g.later ? A('garder', 'À garder', `Pour ${g.later[0]}, au niveau ${g.later[1]}.`) : sold ? sell(c, v) : A('laisser', 'À laisser', `Rien à tailler avec pour ton build${v ? `. Elle vaut ${ex(v.ex)} ex` : ''}.`);
      return g.plan ? A('garder', 'À garder', 'Elle est dans ton plan de gemmes.') : sold ? sell(c, v) : A('laisser', 'À laisser', `Ton build ne s'en sert pas.${v ? ` Elle vaut ${ex(v.ex)} ex.` : ''}`);
    }
    if (c.unid) return A('savoir', 'À identifier', 'Ses lignes sont cachées : impossible de juger avant.');
    if (/Waystone/.test(cls) || /Waystone/.test(c.name)) { const T = +((/Waystone Tier: (\d+)/.exec(t) || /Tier (\d+)/.exec(t) || [])[1] || 0);
      if (c.mk != null && sold) return sell(c, v); return A('garder', 'À garder', lv < 65 ? 'Elle te servira pour les maps, vers le niveau 65.' : c.locked ? `Map${T ? ` de palier ${T}` : ''} prête à lancer.` : c.rar === 'Rare' ? `Map${T ? ` de palier ${T}` : ''} prête à lancer.` : `Map${T ? ` de palier ${T}` : ''} : rends-la rare avant de la lancer.`); }
    if (/Tablet/.test(cls)) return sold ? sell(c, v) : lv < 65 ? A('vendre', 'À vendre', `Inutile avant les maps ; ${v ? `elle vaut ${ex(v.ex)} ex` : unknown(c)}.`) : A('garder', 'À garder', `Pour tes maps${v ? '' : ' ; ' + unknown(c)}.`);
    if (/Coin/.test(cls + ' ' + c.name)) return sold ? sell(c, v) : v ? A('laisser', 'À laisser', `Le marché n'en demande que ${ex(v.ex)} ex.`) : A('savoir', 'Prix à vérifier', `Tout dépend de sa dernière ligne ; ${unknown(c)}.`);
    if (/Jewel/.test(cls)) return rich ? sell(c, v) : c.guide ? A('garder', 'À garder', 'Ton build le prévoit.') : c.useful >= 2 ? A('garder', 'À garder', `${c.useful} lignes utiles à ton build, pour une socket de ton arbre.`) : sold ? sell(c, v) : v ? A('laisser', 'À laisser', `Peu utile à ton build, il ne vaut que ${ex(v.ex)} ex.`) : A('savoir', 'Prix à vérifier', `${c.useful ? 'Une seule ligne utile' : 'Aucune ligne utile'} à ton build ; ${unknown(c)}.`);
    if (/Flask|Charm/.test(cls)) return sold ? sell(c, v) : A('savoir', 'À comparer en jeu', 'Je ne connais pas les flasks et charmes que tu portes.');
    if (c.rar === 'Currency' || /Currency|Socketable|Omen|Rune|Soul Core|Idol|Augment|Essence/.test(cls)) {
      if (MONEY.test(c.name)) return A('garder', 'À garder', 'C\'est la monnaie du jeu, et elle sert à crafter.');
      if (rich) return A('vendre', 'À vendre', `${ex(v.ex)} ex : avec ça tu t'achètes bien mieux à ton niveau.`);
      if (/Rune|Soul Core|Idol/.test(c.name)) return sold ? sell(c, v) : A('garder', 'À garder', 'À mettre dans une socket vide.');
      if (/^Scroll of Wisdom/.test(c.name)) return A('garder', 'À garder', 'Pour identifier tes objets.');
      if (USE.test(c.name)) return A('garder', 'À garder', 'Elle sert à crafter.');
      return sold ? sell(c, v) : v ? A('laisser', 'À laisser', `Il ne vaut que ${ex(v.ex)} ex.`) : A('savoir', 'Prix à vérifier', `Je ne connais pas son usage ; ${unknown(c)}.`);
    }
    return sold ? sell(c, v) : v ? A('laisser', 'À laisser', `Il ne vaut que ${ex(v.ex)} ex.`) : A('savoir', 'Pas d\'avis', `Je ne connais pas cet objet ; ${unknown(c)}.`);
  }
  const advise = c => c.slot ? gear(c) : other(c), html = a => `<div class="pkv av ${CSS[a.k]}"><b>${a.title}</b>${a.why ? `<span>${a.why.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span>` : ''}</div>`;
  const API = { advise, html, sought, reqLv, means };
  if (typeof window !== 'undefined') window.CONSEIL = API; if (typeof module !== 'undefined' && module.exports) module.exports = API;
})();
