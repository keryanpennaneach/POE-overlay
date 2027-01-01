// « Changer de build » : choisir un build, ou en ajouter un depuis un guide Mobalytics.
// Le site interdit la lecture automatique : la personne télécharge le fichier du guide, l'overlay (buildfile.js) le lit.
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const BS = window.BUILDS, TIPS = window.TIPS; let own = {}, st = '', added = '', open = false, state = null, drop = '', link = '', onNew = () => {};
  const $b = () => document.getElementById('bfx');
  function load(list) {
    for (const k in own) { delete BS[k]; delete TIPS[k]; } own = {};
    for (const E of list || []) { try { for (const s of window.BUILDSHEET.sheets(E)) { BS[s.id] = own[s.id] = s; TIPS[s.id] = TIPS.none; } } catch (e) { console.error('build illisible', E && E.id, e); } }
  }
  // build rangé sous un autre nom après une mise à jour du guide : on prend la première variante du même guide
  const resolve = id => { if (BS[id]) return id; const g = /^(g-[a-z0-9-]+)/.exec(id || ''); return (g && Object.keys(own).find(k => own[k].own === g[1])) || 'none'; };
  const who = () => state && state.newChar ? state.newChar.name : (state && state.curChar) || '';
  const clsOf = s => s && s.newChar ? s.newChar.cls : (s && s.charClass) || '';
  const sameCls = B => { const c = clsOf(state); return !B.cls || !c || c === B.cls || c === B.ascN || (Object.values(window.ASCDATA || {}).find(t => t.n === c) || {}).c === B.cls; };
  const MSG = {
    wait: ['go', 'Guide ouvert dans ton navigateur', "Cherche la partie « Build Planner Export » et clique sur <b>Download Build File</b>. L'overlay prend le fichier tout seul dès qu'il arrive."],
    badlink: ['warn', "Ce lien n'est pas un build Mobalytics", 'Il doit ressembler à mobalytics.gg/poe-2/builds/nom-du-build.'],
    bad: ['warn', "Ce fichier n'est pas un build", 'Il faut le fichier .build ou .zip téléchargé sur la page du guide.'],
    late: ['warn', 'Aucun fichier reçu', 'Si tu l\'as téléchargé, prends-le avec « Choisir le fichier ».'],
  };
  function info(B) {
    const g = B.got, ok = [`${g.c} compétence${g.c > 1 ? 's' : ''} et ${g.s} supports`, g.a ? `ascendance ${esc(B.ascN)}` : '', g.n ? `${g.n} passifs` : '', g.g ? `${g.g} pièces de stuff` : ''].filter(Boolean).join(', ');
    return `<p>Trouvé : ${ok}.</p>${B.miss.length ? `<p class="ms">Pas dans le fichier : ${B.miss.map(esc).join(' ; ')}.</p>` : ''}${B.unk.length || B.badN ? `<p class="ms">Inconnu dans la version 1.0 du jeu, laissé de côté : ${[...B.unk.map(esc), B.badN ? B.badN + ' passifs' : ''].filter(Boolean).join(', ')}.</p>` : ''}`;
  }
  function html() {
    const W = who(), cur = state && !state.newChar ? resolve(state.build) : '', has = state && !state.newChar && state.build != null;
    const row = k => { const B = BS[k], on = has && cur === k; return `<div class="bfr ${on ? 'on' : ''}"><button data-bfuse="${esc(k)}" ${W ? '' : 'disabled'}><i></i><span><b>${esc(B.name)}</b><small>${esc([B.ascN || B.cls || '', k === 'none' ? '' : B.src || ''].filter(Boolean).join(' · '))}</small></span></button></div>${(added && B.own === added && Object.values(own).filter(x => x.own === added).length === 1) || on && B.own ? `<div class="bfi">${info(B)}${sameCls(B) ? '' : `<p class="ms">⚠ Ce build est pour ${esc(B.cls)}, ton perso est ${esc(clsOf(state))}.</p>`}</div>` : ''}`; };
    const G = [...new Set(Object.values(own).map(B => B.own))], base = Object.keys(BS).filter(k => !own[k]);
    const mine = G.map(g => { const K = Object.keys(own).filter(k => own[k].own === g); return K.map(row).join('') + `<div class="bfd">${own[K[0]].link ? `<button data-bflink="${esc(own[K[0]].link)}">Rouvrir le guide</button>` : ''}<button data-bfdel="${esc(g)}">${drop === g ? 'Oui, supprimer ce guide' : 'Supprimer'}</button></div>`; }).join('');
    const m = MSG[st], n = added ? Object.values(own).filter(B => B.own === added).length : 0;
    const msg = st === 'ok' ? `<div class="bfm go"><b>Build ajouté</b><p>${n > 1 ? `Ce guide a ${n} versions : choisis celle que tu joues dans la liste.` : autoUse ? 'L\'overlay le suit déjà : arme, conseils et marché sont à jour.' : 'Choisis-le dans la liste pour le suivre.'}</p></div>` : m ? `<div class="bfm ${m[0]}"><b>${m[1]}</b><p>${m[2]}</p>${st === 'wait' ? '<button data-bf="stop">Annuler</button>' : ''}</div>` : '';
    return `<div class="bfb"><header><h3>${W ? `Build de ${esc(W[0] === '~' ? 'ton nouveau perso' : W)}` : 'Builds'}</h3><button data-bf="close">Fermer</button></header>
      ${W ? '' : '<p class="ms">Aucun perso reconnu pour l\'instant : ajoute ton build, tu le choisiras dès que le jeu sera lancé.</p>'}${msg}<section>${mine}${base.map(row).join('')}</section>
      <section class="bfa"><h4>Ajouter un build Mobalytics</h4><p>Colle le lien du guide, puis télécharge son fichier de build sur la page.</p>
      <div class="bfl"><input id="bfLink" type="text" spellcheck="false" placeholder="https://mobalytics.gg/poe-2/builds/…" value="${esc(link)}"><button data-bf="open">Ouvrir le guide</button></div>
      <p class="sm">Fichier déjà téléchargé ? <button data-bf="pick">Choisir le fichier</button></p>
      <p class="sm">Pas de bouton « Download Build File » sur la page ? Ce guide n'a pas de fichier, et Mobalytics interdit aux logiciels de lire ses pages. Demande un fichier .build à la personne qui t'a donné l'overlay.</p></section></div>`;
  }
  let prev = '', autoUse = '';
  function draw(force) {
    let el = $b(); if (!open || !state || !state.appMode) { if (el) el.hidden = true; prev = ''; return; }
    if (!el) { el = document.createElement('div'); el.id = 'bfx'; document.body.appendChild(el); }
    el.hidden = false; const h = html(); if (h === prev && !force) return; prev = h;
    const foc = document.activeElement && document.activeElement.id === 'bfLink', at = foc ? document.activeElement.selectionStart : 0;
    const box = el.firstElementChild, y = box ? box.scrollTop : 0; el.innerHTML = h; if (el.firstElementChild) el.firstElementChild.scrollTop = y;
    if (foc) { const i = document.getElementById('bfLink'); i.focus(); i.setSelectionRange(at, at); }
  }
  document.addEventListener('input', e => { if (e.target.id === 'bfLink') { link = e.target.value; prev = html(); } });
  document.addEventListener('keydown', e => { if (!open || !state || !state.appMode) return; if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); open = false; draw(); } else if (e.target.id === 'bfLink') { e.stopPropagation(); if (e.key === 'Enter') window.ov.builds('open', link); } }, true);
  document.addEventListener('click', e => {
    if (e.target.id === 'bfx') { open = false; return draw(); }
    const b = e.target.closest && e.target.closest('[data-bf],[data-bfuse],[data-bfdel],[data-bflink]'); if (!b) return; e.stopPropagation(); const D = b.dataset;
    if (D.bf === 'show' && state && !state.appMode) { if (state.moveMode) window.ov.moveOff(); window.ov.appMode(true, '#build'); return; }   // appWin : la fiche s'ouvre dans la fenêtre de l'appli
    if (D.bf === 'show') { open = true; added = ''; if (st !== 'wait') st = ''; return draw(); }
    if (D.bf === 'close') { open = false; return draw(); }
    if (D.bfuse) { added = ''; if (st === 'ok') st = ''; window.ov.setBuild(who(), D.bfuse); return; }
    if (D.bflink) return window.ov.builds('open', D.bflink);
    if (D.bfdel) { if (drop === D.bfdel) { drop = ''; added = ''; window.ov.builds('del', D.bfdel); } else { drop = D.bfdel; draw(); } return; }
    window.ov.builds(D.bf, D.bf === 'open' ? link : undefined);
  }, true);
  window.ov.onBuilds && window.ov.onBuilds(m => {
    load(m.list); if (m.st !== undefined) { st = m.st; if (m.st === 'ok') { added = m.id; link = ''; open = true; } }
    // une seule version : le build chargé est suivi tout de suite ; plusieurs : la personne choisit la sienne
    const V = m.st === 'ok' ? Object.keys(own).filter(k => own[k].own === m.id) : []; autoUse = V.length === 1 && who() ? V[0] : ''; if (autoUse) window.ov.setBuild(who(), autoUse);
    onNew(); draw(true);
  });
  window.BUILDUI = { state: s => { state = s; draw(); }, resolve, onNew: f => { onNew = f; }, btn: t => `<button data-bf="show">${t}</button>` };
})();
