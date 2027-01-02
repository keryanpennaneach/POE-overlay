// Page « Filtre » : seuil de valeur, couleurs et légende (la même liste, donc toujours d'accord), paliers de niveau, rappel de rechargement.
// Tout vient de filtre.js ; ici on affiche et on envoie les choix.
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const BEAM = { Red: ['#ff3b30', 'Rouge'], Green: ['#34d058', 'Vert'], Blue: ['#3b82f6', 'Bleu'], Brown: ['#9a6337', 'Brun'], White: ['#ffffff', 'Blanc'], Yellow: ['#ffd60a', 'Jaune'], Cyan: ['#22e0ee', 'Cyan'], Grey: ['#8e8e93', 'Gris'], Orange: ['#ff9f0a', 'Orange'], Pink: ['#ff5fd2', 'Rose'], Purple: ['#a855f7', 'Violet'] };
  const SHAPE = { Star: '★', Circle: '●', Diamond: '◆', Triangle: '▲', Square: '■', Hexagon: '⬢', Pentagon: '⬟', Cross: '✚', Kite: '◆', Moon: '☾', Raindrop: '●', UpsideDownHouse: '▼' };
  const CN = { ex: 'Exalted', ch: 'Chaos', div: 'Divine' }, STEPS = 'En jeu : Options, filtre d\'objets, clique sur la flèche ronde à côté du nom, puis enregistre.';
  let F = null, open = '', list = '', changed = () => {};
  const say = (a, v) => window.ov.filtre && window.ov.filtre(a, v);
  // prix dans la monnaie la plus parlante
  const price = p => { const u = (F.units || []).find(x => p >= x[1] * 0.995) || ['ex', 1], v = p / u[1]; return `${v >= 100 ? Math.round(v) : Math.round(v * 10) / 10} ${{ ex: 'ex', ch: 'chaos', div: 'div' }[u[0]]}`.replace('.', ','); };
  const label = (s, t, k) => `<cu-n class="gl" ${k ? `data-gl="${k}"` : ''} style="--t:${s.t};--b:${s.b};--f:${s.f};--z:${Math.round(10 + s.z / 6)}px">${esc(t)}</cu-n>`;
  const signs = (e, sh, s) => `<span class="fls">${e ? `<i style="color:${BEAM[e][0]}">${SHAPE[sh] || '●'}</i>faisceau ${BEAM[e][1].toLowerCase()}` : 'pas de faisceau'}${s ? ', son' : ', sans son'}</span>`;

  // ---- légende = réglages : un seul tableau ----
  function rows() {
    const e = k => (F.eg[k] || [])[0], FR = window.PROFIL.FR, w = ((cur() || {}).w || []).map(x => FR[x[0]]).find(Boolean) || 'Arme', lo = { small: 'Écrit en petit dans les maps', hide: 'Caché dans les maps', base: 'Laissé au filtre de départ' }[F.opt.low], has = {};
    const ok = F.units.length && !F.opt.off, S = ok ? F.opt.n * (F.units.find(x => x[0] === F.opt.cur) || [0, 1])[1] : 0;
    F.units.forEach((u, i) => { const up = F.units[i - 1]; has[u[0]] = !up || up[1] > S; });   // palier entièrement sous le seuil : jamais utilisé
    // seuil au milieu d'un palier (3 Exalted) : la ligne et l'exemple partent du seuil, pas du palier
    const worth = (c, ex, sub) => { const i = F.units.findIndex(u => u[0] === c), mid = S > F.units[i][1] * 1.005, v = mid ? price(S).replace(/ ex$/, ' Exalted').replace(/ chaos$/, ' Chaos').replace(/ div$/, ' Divine') : '1 ' + CN[c], up = F.units[i - 1]; return [c, `Vaut ${v} ou plus`, sub || `Entre ${v} et 1 ${CN[up[0]]}.`, mid ? (e(c) || ['Objet cher'])[0] : ex]; };
    return [
      ['bt', 'Pour ton build : ramasse', 'Arme rare, base ou unique du guide, bijou rare de haut palier.', w + ' rare'],
      ['bm', 'Pour ton build : utile', 'Arme bleue, armure rare du bon type, bijou rare, sockets de gemmes.', 'Casque rare'],
      ['bl', 'Pour ton build : à crafter', 'Arme blanche, armure bleue du bon type, base du guide.', w + ' blanche'],
      ['gm', 'Gemmes brutes', 'Seulement celles encore utiles pour la zone où tu es.', 'Uncut Skill Gem'],
      ...(ok ? [worth('div', 'Divine Orb', 'Monnaies, runes, gemmes, tablettes, uniques.'), ...(has.ch ? [worth('ch', 'Chaos Orb')] : []), ...(has.ex ? [worth('ex', 'Exalted Orb')] : []), ...(S < 0.995 ? [['mn', 'Au-dessus de ton seuil', 'Moins de 1 Exalted, mais plus que ton seuil.', (e('mn') || ['Petite monnaie'])[0]]] : []),
        ['un', 'Unique au-dessus de ton seuil', 'Tous les uniques possibles sur cette base dépassent ton seuil.', (e('un') || ['', 0, 0, 'Unique'])[3]], ['uv', 'Unique à identifier', 'Plusieurs uniques partagent cette base : il peut valoir très cher, ou presque rien.', (e('uv') || ['', 0, 0, 'Unique'])[3]],
        ['lo', 'Sous ton seuil', lo + '. Pendant la campagne, rien n\'est caché à cause du prix.', (e('lo') || ['Petite monnaie'])[0]]] : []),
    ];
  }
  function row([k, t, d, ex]) {
    const s = F.style[k], n = F.cnt[k] || 0, lowOff = k === 'lo' && F.opt.low !== 'small', def = JSON.stringify(s) === JSON.stringify(F.def[k]), L = F.eg[k] || [];
    const pick = (p, n) => `<label><input type="color" data-flc="${k}|${p}" value="${s[p]}">${n}</label>`;
    return `<li class="${open === k ? 'on' : ''}"><div class="flr">${lowOff ? '<span class="gl0">' + (F.opt.low === 'hide' ? 'rien' : 'variable') + '</span>' : label(s, ex, k)}<div><b>${t}</b><p>${d}</p>${lowOff ? '' : signs(s.e, s.x[3], s.s)}</div><div class="flb">${n ? `<button data-fll="${k}">${list === k ? 'Fermer' : `${n} objet${n > 1 ? 's' : ''}`}</button>` : ''}${lowOff ? '' : `<button data-flo="${k}">${open === k ? 'Fermer' : 'Couleurs'}</button>`}</div></div>
      ${open === k && !lowOff ? `<div class="fle"><div>${pick('t', 'Texte')}${pick('b', 'Bord')}${pick('f', 'Fond')}</div><div class="flbeam"><span>Faisceau</span><button data-fle="${k}|" class="${s.e ? '' : 'on'}">Aucun</button>${Object.keys(BEAM).map(c => `<button data-fle="${k}|${c}" class="sw ${s.e === c ? 'on' : ''}" style="--c:${BEAM[c][0]}" title="${BEAM[c][1]}"></button>`).join('')}</div><div><button data-flson="${k}" class="${s.s ? 'on' : ''}">Son ${s.s ? 'activé' : 'coupé'}</button>${def ? '' : `<button data-flz="${k}">Couleurs d'origine</button>`}</div></div>` : ''}
      ${list === k && L.length ? `<div class="fll">${L.map(x => `<span>${esc(x[2] === 'u' ? `${x[3]} : ${x[0]}` : x[0])}<em>${x[4] && x[4] < x[1] * 0.9 ? `${price(x[4])} à ` : ''}${price(x[1])}</em></span>`).join('')}${n > L.length ? `<small>et ${n - L.length} de plus</small>` : ''}</div>` : ''}</li>`;
  }

  // ---- paliers du guide, avec les mêmes intervalles que ceux écrits dans le filtre ----
  let memo = ['', null], St = null;
  function cur() {
    const B = (window.BUILDS || {})[window.BUILD_CUR], s = St; if (!B || !s) return null; const W = s.weap || {}, k = [window.BUILD_CUR, W.arme, W.off, s.charClass, B.parts && B.parts.length, B.e].join('|'); if (memo[0] !== k) try { memo = [k, window.POSE.filt(B, s).F]; } catch (e) { memo = [k, null]; } return memo[1];
  }
  const DF = { Armour: 'armure', Evasion: 'évasion', 'Energy Shield': "bouclier d'énergie" }, SLF = { Helmets: 'casque', 'Body Armours': 'torse', Gloves: 'gants', Boots: 'bottes' }, SHF = { 'Tower Shields': 'Bouclier Tower', 'Crest Shields': 'Bouclier Crest', Targes: 'Bouclier Targe' };
  function tiers(lv) {
    const C = cur(); if (!C) return ''; const cuts = [...new Set([1, 65, ...[...C.w, ...C.d, ...C.b].flatMap(x => [x[x.length - 2], x[x.length - 1] + 1])])].filter(x => x <= 100).sort((a, b) => a - b), out = [], at = (L, l) => L.filter(x => l >= x[x.length - 2] && l <= x[x.length - 1]);
    for (const a of cuts) {
      const w = [...new Set(at(C.w, a).map(x => x[0]))], sh = w.filter(c => SHF[c]), ar = [...w.filter(c => !SHF[c]).map(c => window.PROFIL.FR[c] || c), ...(sh.length === 3 ? ['Bouclier'] : sh.map(c => SHF[c]))];
      const g = {}; for (const [d, c] of at(C.d, a)) (g[d] = g[d] || []).push(SLF[c]); const same = Object.values(g).every(x => x.length === 4), def = Object.keys(g).map(d => d.split('/').map(x => DF[x]).join(' + ') + (same ? '' : ` (${g[d].join(', ')})`)).join(' ; '), b = at(C.b, a).map(x => x[0]);
      const key = JSON.stringify([ar, def, b, a >= 65]), p = out[out.length - 1]; if (p && p.key === key) continue; if (p) p.z = a - 1; out.push({ a, z: 100, key, ar, def, b });
    }
    return out.map(t => `<li class="${lv >= t.a && lv <= t.z ? 'on' : ''}"><b>${t.a} à ${t.z}</b><div><span>${esc(t.ar.join(', ')) || 'Arme inconnue : choisis-la dans Équipement'}</span>${t.def ? `<small>${esc(t.def)}</small>` : ''}${t.b.length ? `<small>Bases du guide : ${esc(t.b.join(', '))}</small>` : ''}</div></li>`).join('');
  }

  const hour = t => new Date(t).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  function status(s) {
    const box = (c, t, d, b) => `<section class="flst ${c}"><div><b>${t}</b><p>${d}</p></div>${b || ''}</section>`, name = esc(F.f.replace(/\.filter$/i, ''));
    if (!F.f) return s.charClass ? box('', F.err ? 'Filtre pas encore écrit' : 'Pas encore de filtre pour ce build', F.err === 'nodir' ? 'Dossier du jeu introuvable : lance le jeu une fois.' : F.err ? 'L\'écriture a échoué. Réessaie, ou regarde debug.txt.' : 'Ce build n\'a pas de fichier de guide. Je peux faire un filtre d\'après ton arme et ta classe.', `<button class="go" data-flstd="${esc(F.id)}">Créer mon filtre</button>`) : box('', 'Aucun perso reconnu', 'Lance le jeu : le filtre se crée avec ton perso.');
    if (F.st === 'gone') return box('warn', 'Le fichier du filtre a été effacé', `« ${name} » n'est plus dans le dossier du jeu.`, `<button class="go" data-flstd="${esc(F.id)}">Refaire</button>`);
    if (F.st === 'pick') return box('warn', 'Choisis ce filtre dans le jeu', `Options, filtre d'objets, puis « ${name} ».`);
    if (F.st === 'bad') return box('warn', 'Le jeu n\'a pas accepté ce filtre', 'Il garde l\'ancien. Recharge-le une fois. Si ça recommence, préviens la personne qui t\'a donné l\'overlay.');
    if (F.st === 'reload') return box('warn', 'Recharge le filtre dans le jeu', STEPS, '<button data-fllu="1">C\'est fait</button>');
    return box('go', 'Filtre chargé dans le jeu', `« ${name} » est à jour.`);
  }
  function page(s) {
    St = s; if (!F) return '<div class="flt"><p class="wait">Lecture du filtre…</p></div>'; const O = F.opt, lv = s.charLevel || 1, std = ['ex', 'ch', 'div'], free = !(O.n === 1);
    const bt = (on, a, t) => `<button ${a} class="${on ? 'on' : ''}">${t}</button>`, T = tiers(lv);
    return `<div class="flt">${status(s)}
      <section class="flc"><h3>Valeur minimum</h3><div class="flseg">${std.map(c => bt(!free && O.cur === c, `data-flv="${c}"`, '1 ' + CN[c])).join('')}<span class="${free ? 'on' : ''}">Autre <input type="number" min="0.01" step="any" data-fln="1" value="${O.n}"><select data-flcur="1">${std.map(c => `<option value="${c}" ${O.cur === c ? 'selected' : ''}>${CN[c]}</option>`).join('')}</select></span></div>
        <h4>En dessous, dans les maps</h4><div class="flseg">${bt(O.low === 'small', 'data-flw="small"', 'En petit')}${bt(O.low === 'hide', 'data-flw="hide"', 'Caché')}${bt(O.low === 'base', 'data-flw="base"', 'Comme le filtre de départ')}</div>
        <p class="fln">${F.prix ? `Prix poe.ninja du ${hour(F.prix)}, relus toutes les 30 min. Les piles comptent. ${F.unk ? `${F.unk} objets sans prix fiable gardent l'affichage du filtre de départ. ` : ''}Un objet rare n'a pas de prix avant d'être identifié : le filtre ne peut pas le juger.` : 'Prix pas encore reçus : le filtre se met à jour dès qu\'ils arrivent.'}</p></section>
      <section class="flg"><h3>Couleurs et légende<button data-flz="" class="flall">Tout remettre d'origine</button></h3><ul>${rows().map(row).join('')}</ul></section>
      ${F.sm.length ? `<section class="flg"><h3>Le reste, d'après ${F.b ? `« ${esc(F.b.replace(/\.filter$/i, ''))} »` : 'NeverSink'}</h3><ul class="flsm">${F.sm.map(x => `<li><div class="flr">${x.hide ? '<span class="gl0">caché</span>' : label({ t: x.t0, b: x.b === '#000000' ? 'transparent' : x.b, f: x.f, z: x.z }, x.n)}<div><b>${esc(x.t)}</b>${x.hide ? '' : signs(x.e, x.sh, x.s)}</div></div></li>`).join('')}</ul></section>` : ''}
      ${T ? `<section class="flp"><h3>Paliers de ton build</h3><p class="fln">Niveaux du guide. Le jeu ne dit au filtre que le niveau de la zone : une nouvelle arme s'allume 3 niveaux avant, l'ancienne s'éteint 2 niveaux après.</p><ul>${T}</ul></section>` : ''}</div>`;
  }
  // rappel discret, en jeu et dans l'appli : seulement quand ça vaut la peine de recharger
  function card() {
    if (!F || !F.f || !(F.st === 'bad' || F.st === 'reload' && F.why)) return '';
    const t = F.st === 'bad' ? 'Le jeu a refusé le filtre' : F.why === 'prix' ? 'Des prix ont changé' : 'Filtre de loot mis à jour', d = F.why === 'prix' && F.ch.length ? F.ch.map(esc).join(', ') + '. ' : '';
    return `<div class="flcard"><div><b>${t}</b><p>${d}Recharge-le : Options, filtre d'objets, flèche ronde.</p></div><button data-fllu="1">C'est fait</button></div>`;
  }
  const push = () => changed();
  document.addEventListener('input', e => { const c = e.target.dataset && e.target.dataset.flc; if (!c || !F) return; const [k, p] = c.split('|'); F.style[k][p] = e.target.value; document.querySelectorAll(`[data-gl="${k}"]`).forEach(x => x.style.setProperty('--' + p, e.target.value)); });
  document.addEventListener('change', e => {
    const D = e.target.dataset || {}; if (!F) return; if (D.flc) { const [k, p] = D.flc.split('|'); e.target.blur(); return say('style', { k, [p]: e.target.value }); }
    if (D.fln) { const n = parseFloat(String(e.target.value).replace(',', '.')); e.target.blur(); if (n > 0) say('opt', { ...F.opt, n }); else push(); } if (D.flcur) { e.target.blur(); say('opt', { ...F.opt, cur: e.target.value }); }
  });
  document.addEventListener('keydown', e => { if (e.target.dataset && e.target.dataset.fln && e.key === 'Enter') e.target.blur(); });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-flo],[data-fll],[data-fle],[data-flson],[data-flz],[data-flv],[data-flw],[data-fllu],[data-flstd]'); if (!b || !F) return; const D = b.dataset;
    if (D.flo) { open = open === D.flo ? '' : D.flo; return push(); } if (D.fll) { list = list === D.fll ? '' : D.fll; return push(); }
    if (D.fle !== undefined) { const [k, c] = D.fle.split('|'); return say('style', { k, e: c }); } if (D.flson) return say('style', { k: D.flson, s: F.style[D.flson].s ? 0 : 1 });
    if (D.flz !== undefined) return say('reset', D.flz); if (D.flv) return say('opt', { ...F.opt, n: 1, cur: D.flv }); if (D.flw) return say('opt', { ...F.opt, low: D.flw });
    if (D.fllu) return say('lu'); if (D.flstd) return say('std', D.flstd);
  });
  window.ov.onFiltre && window.ov.onFiltre(m => { F = m; push(); }); say('get');
  window.FILTUI = { page, card, dot: () => !!F && !!F.f && F.st !== 'ok', onChange: f => { changed = f; } };
})();
