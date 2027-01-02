// « Changer de build » : choisir un build, ou en ajouter un depuis un guide Mobalytics.
// Le site interdit la lecture automatique : la personne télécharge le fichier du guide, l'overlay (buildfile.js) le lit.
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const BS = window.BUILDS, TIPS = window.TIPS; let own = {}, X = {}, loads = 0, sent = '', st = '', added = '', open = false, state = null, drop = '', link = '', onNew = () => {};
  const $b = () => document.getElementById('bfx');
  // sort de packs et sort de boss choisis par la personne : ils passent devant ceux devinés d'après le fichier
  function roles(B) {
    const R = (X.roles || {})[B.id] || {};
    for (const b of B.data.gems) { if (R.main && b.w[R.main]) { b.w = { [R.main]: b.w[R.main], ...b.w }; b.main = R.main; b.note = b.note.replace(/ Sort principal supposé : [^.]*\./, ''); } if (R.boss && b.w[R.boss]) b.mb = R.boss; }
  }
  // fichier Build Planner et filtre : posés dès que le build est suivi, refaits seulement si le guide ou l'arme choisie change
  let moved = '';
  function pose() {
    if (!state || state.newChar || !state.curChar && !state.charName || !X.list) return; const id = resolve(state.build), B = own[id]; if (window.BUILD_CUR !== id) return;
    if (B && B.stages && state.build !== id && String(state.build).startsWith(id + '.v-')) { if (moved !== state.build) { moved = state.build; window.ov.builds('move', { from: state.build, to: id }); } return; }
    const W = state.weap || {}, sid = B ? '' : window.POSE.stdId(state), on = !B && (X.fstd || {})[sid], k = [id, W.arme, W.off, loads, state.charClass, sid, on, B && B.e].join('|'); if (k === sent) return; sent = k;
    if (!B && !on) return window.ov.filtre && window.ov.filtre('cur', sid);   // pas de fichier importé : le filtre n'est créé que sur demande (page Filtre)
    try { window.ov.builds('apply', B ? window.POSE.spec(B, state) : window.POSE.std(BS[id] || BS.none, state)); } catch (e) { console.error('build non posé', e); }
  }
  function load(list) {
    for (const k in own) { delete BS[k]; delete TIPS[k]; } own = {};
    for (const E of list || []) { try { for (const s of window.BUILDSHEET.sheets(E)) { const fix = x => { if (!x.cls && E.cls) x.cls = E.cls; roles(x); }; if (s.focus) s.fix = fix; fix(s); BS[s.id] = own[s.id] = s; TIPS[s.id] = TIPS.none; } } catch (e) { console.error('build illisible', E && E.id, e); } }
  }
  // build rangé sous un autre nom après une mise à jour du guide : on prend la première variante du même guide
  const resolve = id => { if (BS[id]) return id; const g = /^(g-[a-z0-9-]+)/.exec(id || ''); return (g && Object.keys(own).find(k => own[k].own === g[1])) || 'none'; };
  // étape suivie : la progression (acte le plus avancé, puis maps), sauf choix à la main ; un choix s'efface quand le perso le dépasse
  let acts = null; const nz = z => String(z || '').toLowerCase().replace(/[^a-z]/g, '');
  function autoOf(B, s, lv) {
    if (!acts) { acts = {}; for (const a of (window.CAMPAIGN || {}).ACTS || []) for (const z of [a.town, ...a.zones.map(x => x.z)]) { const k = nz(z); acts[k] = Math.min(acts[k] || 99, a.n); } }
    const act = Math.max(0, ...[...((s && s.zones) || []), (s && s.zone) || ''].map(z => acts[nz(z)] || 0)); return B.auto(act, lv, lv >= 58 && ((s && s.top) || 0) >= 65 || lv >= 70);
  }
  const stageOf = (B, s, lv) => { const a = autoOf(B, s, lv), m = s && !s.newChar && !s.viewing && s.gstep; B.stageAuto = !(m && m.i < B.stages.length && a <= Math.max(m.i, m.at)); return B.stageAuto ? a : m.i; };
  const who = () => state && state.newChar ? state.newChar.name : (state && state.curChar) || '';
  const clsOf = s => s && s.newChar ? s.newChar.cls : (s && s.charClass) || '';
  const sameCls = B => { const c = clsOf(state); return !B.cls || !c || c === B.cls || c === B.ascN || (Object.values(window.ASCDATA || {}).find(t => t.n === c) || {}).c === B.cls; };
  const MSG = {
    wait: ['go', 'Guide ouvert dans ton navigateur', "Cherche la partie « Build Planner Export » et clique sur <b>Download Build File</b>. L'overlay prend le fichier tout seul dès qu'il arrive."],
    badlink: ['warn', "Ce lien n'est pas un build Mobalytics", 'Il doit ressembler à mobalytics.gg/poe-2/builds/nom-du-build.'],
    bad: ['warn', "Ce fichier n'est pas un build", 'Il faut le fichier .build ou .zip téléchargé sur la page du guide.'],
    pobwait: ['go', 'Copie le code du build', "Sur poe.ninja : « <b>Copy PoB code</b> ». Dans Path of Building : Import/Export Build, puis copie le code. L'overlay le lit tout seul. Un lien ne suffit pas."],
    pobsame: ['go', 'Copie le code du build', "Le code que tu as copié en dernier a déjà servi. Copie celui du build, ou reprends le même."],
    latepob: ['warn', 'Aucun code reçu', "Clique de nouveau sur « Coller un code PoB », puis copie le code."],
    badpob: ['warn', 'Ce code ne donne pas de build', "Il ne contient ni arbre ni sorts lisibles."],
    late: ['warn', 'Aucun fichier reçu', 'Si tu l\'as téléchargé, prends-le avec « Choisir le fichier ».'],
  };
  const li = (k, t, b) => `<li class="${k}"><i></i><span>${t}</span>${b || ''}</li>`;
  const ERR = { nodir: "Dossier du jeu introuvable : lance le jeu une fois, puis clique sur « Refaire ».", plan: 'Le fichier Build Planner n\'a pas pu être écrit.', filt: "Le filtre n'a pas pu être écrit." };
  // bilan du build suivi : ce qui est fait, ce qui reste à choisir, ce que le guide ne donne pas
  function info(B, on) {
    const g = B.got, ok = [`${g.c} compétence${g.c > 1 ? 's' : ''}, ${g.s} supports`, g.a ? `ascendance ${esc(B.ascN)}` : '', g.n ? `${g.n} passifs` : '', g.g ? `${g.g} pièces de stuff` : ''].filter(Boolean).join(', ');
    const miss = `${B.miss.length ? `<p class="ms">Pas dans le guide : ${B.miss.map(esc).join(' ; ')}.</p>` : ''}${B.unk.length || B.badN ? `<p class="ms">Inconnu dans la version 1.0 du jeu, laissé de côté : ${[...B.unk.map(esc), B.badN ? B.badN + ' passifs' : ''].filter(Boolean).join(', ')}.</p>` : ''}`;
    if (!on) return `<p>Trouvé : ${ok}.</p>${miss}`;
    const D = (X.posed || {})[B.id] || {}, P = window.OV_PROF && window.BUILD_CUR === B.id ? window.PROFIL.profil(state, state.charLevel || 1) : {}, FR = window.PROFIL.FR, redo = `<button data-bf="redo" data-id="${esc(B.id)}">Refaire</button>`, sup = window.POSE.filt(B, state).sup;
    const KIND = { a: 'attaques', s: 'sorts', m: 'sbires' }, hit = [...new Set(B.data.gems.flatMap(b => Object.keys(b.w)))].filter(n => (Object.values(window.BUILDIDS.gems).find(x => x[0] === n) || [])[4]), lv = (state && state.charLevel) || 1, band = B.data.gems.find(b => lv >= b.from && lv <= b.to) || B.data.gems[0], R = (X.roles || {})[B.id] || {};
    const guess = !P.arme || /^(porté|classe|choix)$/.test(P.src);
    const ask = (r, t, cur, note) => `<div class="bfq"><b>${t}</b>${note ? `<small>${note}</small>` : ''}<div>${hit.slice(0, 10).map(n => `<button data-bfrole="${r}" data-id="${esc(B.id)}" data-n="${esc(n)}" class="${cur === n ? 'on' : ''}">${esc(n)}</button>`).join('')}</div></div>`;
    const f = D.filt, p = D.plan, alt = f && (X.fact || f.b) ? `<div class="bfq"><b>Le filtre part de</b><div><button data-bf="base" data-id="${esc(B.id)}" data-n="" class="${X.fbase !== 'ns' ? 'on' : ''}">Ton filtre actuel</button><button data-bf="base" data-id="${esc(B.id)}" data-n="ns" class="${X.fbase === 'ns' ? 'on' : ''}">NeverSink</button></div></div>` : '';
    const steps = B.stages ? `<div class="bfq"><b>Étape : ${esc(B.stages[B.stage].label)}</b><small>${B.stageAuto ? (B.stages[B.stage].end && B.stages.filter(x => x.end).length > 1 ? 'suit ta progression ; en endgame, choisis la tienne' : 'suit ta progression') : 'choisie par toi'}</small><div>${B.stages.map(x => `<button data-bfstep="${x.i}" data-id="${esc(B.id)}" class="${x.i === B.stage ? 'on' : ''}">${esc(x.label)}</button>`).join('')}${B.stageAuto ? '' : `<button data-bfstep="-1" data-id="${esc(B.id)}">Revenir en automatique</button>`}</div></div>` : '';
    return `${steps}<ul class="bfk">
      ${li('ok', `<b>Fiche du build</b> ${ok}`)}
      ${p ? li(p.ok ? 'ok' : 'no', p.ok ? `<b>Build Planner</b> dans le jeu, choisis « ${esc(p.f.replace(/\.build$/i, ''))} »` : '<b>Build Planner</b> le fichier a été effacé', p.ok ? '' : redo) : ''}
      ${f ? li(f.ok ? 'ok' : 'no', f.ok ? `<b>Filtre de loot</b> dans le jeu : Options, filtre d'objets, choisis « ${esc(f.f.replace(/\.filter$/i, ''))} ». Couleurs, prix et légende : page Filtre.${f.lost.length ? ` Absent du filtre : ${f.lost.map(esc).join(', ')}.` : ''}` : '<b>Filtre de loot</b> le fichier a été effacé', f.ok ? '' : redo) : ''}
      ${D.err ? li('no', esc(ERR[D.err] || D.err), redo) : !p && !f ? li('no', 'Fichiers du jeu en cours de préparation') : ''}
      ${P.arme ? li('ok', `<b>Note, comparaison, marché et craft</b> ${esc([FR[P.arme] + (/^(porté|classe)$/.test(P.src) ? ' (supposé)' : ''), P.off && P.off !== 'none' ? FR[P.off] : '', KIND[P.kind] || ''].filter(Boolean).join(', '))}`) : li('no', '<b>Arme inconnue</b> choisis-la juste en dessous')}
      ${sup.includes('armure') ? li('sp', "<b>Supposé</b> le type d'armure du filtre pour la campagne : le guide ne le dit pas") : ''}</ul>
      ${hit.length > 1 ? ask('main', 'Ton sort pour les packs ?', R.main || (band && band.main), R.main ? '' : 'supposé, clique pour corriger') + ask('boss', 'Ton sort pour les boss ?', R.boss || '', R.boss ? '' : 'le guide ne le dit pas') : ''}${guess ? `<div class="bfq"><b>Ton arme ?</b><small>le guide ne la donne pas</small><div>${(P.opts || window.PROFIL.ARMS).map(c => `<button data-bfarme="${c}" class="${P.arme === c && P.src === 'choix' ? 'on' : ''}">${esc(FR[c])}</button>`).join('')}</div></div>` : ''}${alt}${miss}`;
  }
  function html() {
    const W = who(), cur = state && !state.newChar ? resolve(state.build) : '', has = state && !state.newChar && state.build != null;
    const row = k => { const B = BS[k], on = has && cur === k; return `<div class="bfr ${on ? 'on' : ''}"><button data-bfuse="${esc(k)}" ${W ? '' : 'disabled'}><i></i><span><b>${esc(B.name)}</b><small>${esc([B.ascN || B.cls || '', k === 'none' ? '' : B.src || ''].filter(Boolean).join(' · '))}</small></span></button></div>${(added && B.own === added && Object.values(own).filter(x => x.own === added).length === 1) || on && B.own ? `<div class="bfi">${info(B, on)}${sameCls(B) ? '' : `<p class="ms">⚠ Ce build est pour ${esc(B.cls)}, ton perso est ${esc(clsOf(state))}.</p>`}</div>` : ''}`; };
    const G = [...new Set(Object.values(own).map(B => B.own))], base = Object.keys(BS).filter(k => !own[k]);
    const mine = G.map(g => { const K = Object.keys(own).filter(k => own[k].own === g); return K.map(row).join('') + `<div class="bfd">${own[K[0]].link ? `<button data-bflink="${esc(own[K[0]].link)}">Rouvrir le guide</button>` : ''}<button data-bfdel="${esc(g)}">${drop === g ? 'Oui, supprimer ce guide' : 'Supprimer'}</button></div>`; }).join('');
    const m = MSG[st], n = added ? Object.values(own).filter(B => B.own === added).length : 0;
    const msg = st === 'ok' ? `<div class="bfm go"><b>Build ajouté</b><p>${n > 1 ? `Ce guide a ${n} versions : choisis celle que tu joues dans la liste.` : autoUse ? (own[autoUse] && own[autoUse].stages ? `Ses ${own[autoUse].stages.length} étapes sont réunies : l'overlay passe à la suivante tout seul, avec un seul filtre et un seul fichier Build Planner.` : 'L\'overlay le suit déjà : arme, conseils et marché sont à jour.') : 'Choisis-le dans la liste pour le suivre.'}</p></div>` : m ? `<div class="bfm ${m[0]}"><b>${m[1]}</b><p>${m[2]}</p>${/^(wait|pob)/.test(st) ? `${st === 'pobsame' ? '<button data-bf="pobagain">Reprendre ce code</button>' : ''}<button data-bf="stop">Annuler</button>` : ''}</div>` : '';
    return `<div class="bfb"><header><h3>${W ? `Build de ${esc(W[0] === '~' ? 'ton nouveau perso' : W)}` : 'Builds'}</h3><button data-bf="close">Fermer</button></header>
      ${W ? '' : '<p class="ms">Aucun perso reconnu pour l\'instant : ajoute ton build, tu le choisiras dès que le jeu sera lancé.</p>'}${msg}<section>${mine}${base.map(row).join('')}</section>
      ${window.BIBLIO ? window.BIBLIO.html(clsOf(state), G.map(g => own[Object.keys(own).find(k => own[k].own === g)].link)) : ''}
      <section class="bfa"><h4>Suivre un build poe.ninja ou Path of Building</h4><p>Arbre, gemmes et ascendance viennent du code du build, et servent aussi pour les objectifs de campagne.</p><div class="bfl"><button data-bf="pob">Coller un code PoB</button></div></section>
      <section class="bfa"><h4>Ajouter un build Mobalytics</h4><p>Colle le lien du guide, puis télécharge son fichier de build sur la page.</p>
      <div class="bfl"><input id="bfLink" type="text" spellcheck="false" placeholder="https://mobalytics.gg/poe-2/builds/…" value="${esc(link)}"><button data-bf="open">Ouvrir le guide</button></div>
      <p class="sm">Fichier déjà téléchargé ? <button data-bf="pick">Choisir le fichier</button></p>
      <p class="sm">Pas de bouton « Download Build File » sur la page ? Ce guide n'a pas de fichier, et Mobalytics interdit aux logiciels de lire ses pages. Demande un fichier .build à la personne qui t'a donné l'overlay.</p></section></div>`;
  }
  let prev = '', autoUse = '', seen = false;
  function draw(force) {
    let el = $b(); if (!open || !state || !state.appMode) { if (el) el.hidden = true; prev = ''; seen = false; return; }
    if (!el) { el = document.createElement('div'); el.id = 'bfx'; document.body.appendChild(el); }
    if (!seen) { seen = true; if (window.BIBLIO) window.BIBLIO.open(); }   // fiche qui s'ouvre : la bibliothèque se met à jour
    el.hidden = false; const h = html(); if (h === prev && !force) return; prev = h;
    const foc = document.activeElement && document.activeElement.id === 'bfLink', at = foc ? document.activeElement.selectionStart : 0;
    const box = el.firstElementChild, y = box ? box.scrollTop : 0; el.innerHTML = h; if (el.firstElementChild) el.firstElementChild.scrollTop = y;
    if (foc) { const i = document.getElementById('bfLink'); i.focus(); i.setSelectionRange(at, at); }
  }
  // fermer (bouton, Échap ou clic à côté) annule aussi l'attente d'un code PoB : le prochain code copié sera celui du perso
  function shut() { open = false; if (/^pob/.test(st)) { st = ''; window.ov.builds('stop'); } draw(); }
  document.addEventListener('input', e => { if (e.target.id === 'bfLink') { link = e.target.value; prev = html(); } });
  document.addEventListener('keydown', e => { if (!open || !state || !state.appMode) return; if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); shut(); } else if (e.target.id === 'bfLink') { e.stopPropagation(); if (e.key === 'Enter') window.ov.builds('open', link); } }, true);
  document.addEventListener('click', e => {
    if (e.target.id === 'bfx') return shut();
    const b = e.target.closest && e.target.closest('[data-bf],[data-bfuse],[data-bfdel],[data-bflink],[data-bfrole],[data-bfarme],[data-bfstep]'); if (!b) return; e.stopPropagation(); const D = b.dataset;
    if (D.bf === 'show' && state && !state.appMode) { if (state.moveMode) window.ov.moveOff(); window.ov.appMode(true, '#build'); return; }   // appWin : la fiche s'ouvre dans la fenêtre de l'appli
    if (D.bf === 'show') { open = true; added = ''; if (!/^(wait|pob)/.test(st)) st = ''; return draw(); }
    if (D.bf === 'close') return shut();
    if (D.bfuse) { added = ''; if (st === 'ok') st = ''; window.ov.setBuild(who(), D.bfuse); return; }
    if (D.bfstep) { const B = own[D.id]; return B && window.ov.builds('stage', { id: D.id, i: +D.bfstep, at: autoOf(B, state, state.charLevel || 1) }); }
    if (D.bfarme) return window.ov.setWeap('arme', b.classList.contains('on') ? '' : D.bfarme);
    if (D.bfrole) return window.ov.builds('role', { id: D.id, role: D.bfrole, n: b.classList.contains('on') && !(D.bfrole === 'main' && !((X.roles || {})[D.id] || {}).main) ? '' : D.n });
    if (D.bf === 'redo') return window.ov.builds('redo', { id: D.id }); if (D.bf === 'base') return window.ov.builds('base', { id: D.id, mode: D.n });
    if (D.bflink) return window.ov.builds('open', D.bflink);
    if (D.bfdel) { if (drop === D.bfdel) { drop = ''; added = ''; window.ov.builds('del', D.bfdel); } else { drop = D.bfdel; draw(); } return; }
    if (D.bf === 'pob') { open = true; added = ''; } if (D.bf === 'pobagain') return window.ov.builds('pob', 'again');
    window.ov.builds(D.bf, D.bf === 'open' ? link : undefined);
  }, true);
  window.ov.onBuilds && window.ov.onBuilds(m => {
    const same = JSON.stringify([m.list, m.roles]) === X.sig; X = { ...m, sig: JSON.stringify([m.list, m.roles]) }; if (!same) { loads++; load(m.list); } if (m.st !== undefined) { st = m.st; if (m.st === 'ok') { added = m.id; link = ''; open = true; } }
    // une seule version : le build chargé est suivi tout de suite ; plusieurs : la personne choisit la sienne
    if (m.st !== undefined) { const V = m.st === 'ok' ? Object.keys(own).filter(k => own[k].own === m.id) : []; autoUse = (V.length === 1 || V[0] && own[V[0]].stages) && who() ? V[0] : ''; if (autoUse) window.ov.setBuild(who(), autoUse);
      if (V.length && window.BIBLIO) window.BIBLIO.add(own[V.find(k => own[k].cls) || V[0]]); }
    if (!same) onNew(); pose(); draw(true);
  });
  window.BUILDUI = { stageOf, state: s => { state = s; pose(); draw(); }, resolve, onNew: f => { onNew = f; }, btn: t => `<button data-bf="show">Bibliothèque de builds</button><button data-bf="show">${t}</button>` };
  if (window.BIBLIO) window.BIBLIO.on(() => draw());
})();
