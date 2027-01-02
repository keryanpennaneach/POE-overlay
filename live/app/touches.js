// Raccourcis clavier : la liste, les règles et les noms affichés. Lu par core.js (les touches) et par l'interface (les réglages).
(() => {
  // id, touche d'origine, libellé. G = raccourci Windows : il est retiré aux autres programmes, donc F1 à F24 seulement.
  const ACTS = [
    ['equip', 'Numpad1', 'Équiper l\'objet survolé'], ['equip2', 'Numpad4', 'L\'équiper en 2e anneau ou 2e arme'], ['compare', 'Numpad2', 'Comparer'], ['price', 'Numpad3', 'Prix'], ['price2', 'Ctrl+D', 'Prix (2e raccourci)'], ['craft', 'NumpadMultiply', 'Suivre le craft'],
    ['app', 'Numpad0', 'Passer du jeu à l\'appli'], ['hide', 'Numpad6', 'Masquer, en jeu'], ['toggle', 'F6', 'Masquer ou revoir, partout', 1], ['next', 'Numpad5', 'Onglet suivant'], ['tab', 'F9', 'Onglet suivant (2e raccourci)', 1], ['stuff', 'Numpad8', 'Onglet Stuff'], ['done', 'Numpad7', 'Cocher la prochaine étape de la zone'],
    ['move', 'F8', 'Réglages', 1], ['set', 'Numpad9', 'Réglages (2e raccourci)'], ['pin', 'F10', 'Équiper le dernier objet lu', 1], ['pin2', 'Shift+F10', 'Le dernier objet lu, en 2e place', 1]];
  const DEF = Object.fromEntries(ACTS.map(a => [a[0], a[1]])), BY = Object.fromEntries(ACTS.map(a => [a[0], a]));
  const FIXE = ['toggle', 'move'];   // sans elles, on ne pourrait plus revoir l'overlay ni rouvrir les réglages
  const SIGN = { Multiply: '*', Add: '+', Subtract: '-', Decimal: '.', Divide: '/' }, NAV = { Insert: 'Inser', Home: 'Début', End: 'Fin', PageUp: 'Page préc.', PageDown: 'Page suiv.' };
  const combo = (n, ctrl, shift) => (ctrl ? 'Ctrl+' : '') + (shift ? 'Shift+' : '') + n;
  // une touche du pavé marche aussi quand Ctrl ou Maj est enfoncé, sauf si la combinaison a sa propre action
  const find = (keys, n, ctrl, shift) => { const has = k => (ACTS.find(a => keys[a[0]] === k) || [])[0]; return has(combo(n, ctrl, shift)) || !/^F\d+$/.test(n || '') && has(combo(n, ctrl)) || /^Numpad/.test(n || '') && has(n) || null; };
  // la touche peut-elle servir pour cette action ? { key } ou { err }
  function check(id, n, ctrl, shift, keys) {
    const pad = /^Numpad(\d|Multiply|Add|Subtract|Decimal|Divide)$/.test(n || ''), f = /^F\d+$/.test(n || ''), car = /^[A-Z0-9]$/.test(n || '');
    if (/^Numpad(End|Home|Page|Arrow|Insert|Delete)/.test(n || '')) return { err: 'Allume Verr. Num, puis recommence.' };
    if (n === 'F4') return { err: 'F4 est refusée : avec Alt, elle fermerait le jeu.' };
    if (BY[id][3] && !f) return { err: 'Pour celle-ci, choisis F1 à F12, avec Ctrl ou Maj si tu veux.' };
    if (car && !ctrl) return { err: 'Ajoute Ctrl : seule, cette touche se déclencherait quand tu écris.' };
    if (car && /[CV]/.test(n)) return { err: `Ctrl+${n} sert déjà à copier et coller.` };
    if (!pad && !f && !car && !NAV[n]) return { err: 'Choisis le pavé numérique, F1 à F12, ou Ctrl et une lettre.' };
    if (shift && !pad && /^(equip|compare|price|craft)/.test(id)) return { err: 'Sans Maj pour celle-ci : le jeu pourrait ne pas copier l\'objet.' };
    const key = combo(n, ctrl, shift && !pad), o = ACTS.find(a => a[0] !== id && keys[a[0]] === key);
    return o ? { err: `${label(key, 1)} sert déjà à « ${o[2]} ».` } : { key };
  }
  // réglages relus : une valeur inconnue, interdite ou en double reprend la touche d'origine ; '' = aucune touche
  function clean(k) {
    const out = {}; k = k || {};
    for (const [id, d] of ACTS) { const v = k[id], p = typeof v === 'string' && v.match(/^(Ctrl\+)?(Shift\+)?(\w+)$/);
      out[id] = v === '' && !FIXE.includes(id) ? '' : p && check(id, p[3], !!p[1], !!p[2], {}).key === v ? v : d; }
    const vus = Object.values(out).filter(Boolean); return new Set(vus).size === vus.length ? out : { ...DEF };
  }
  function label(key, long) {
    if (!key) return long ? 'Aucune' : '–';
    const p = key.split('+'), n = p.pop(), m = p.map(x => x === 'Shift' ? 'Maj+' : x + '+').join(''), pad = n.match(/^Numpad(.+)$/);
    return m + (pad ? (SIGN[pad[1]] || pad[1]) + (long ? ' du pavé' : '') : NAV[n] || n);
  }
  const API = { ACTS, DEF, FIXE, find, check, clean, label };
  if (typeof module !== 'undefined') { module.exports = API; return; }

  // ---- interface ----
  let K = { ...DEF }, last = '';
  const SHORT = Object.fromEntries(ACTS.map(a => [label(a[1]), a[0]])), $ = i => document.getElementById(i);
  API.now = id => label(K[id]);
  API.pad = id => /^Numpad/.test(K[id]) ? ' (pavé numérique)' : '';
  window.TOUCHES = API;
  // Dans les textes, <kbd>2</kbd> désigne toujours la touche d'origine : on y écrit celle que le joueur a choisie.
  const swap = e => { if (!e.dataset.k0) { const t = e.textContent.trim(); if (!SHORT[t] || API.now(SHORT[t]) === t) return; e.dataset.k0 = t; } const v = API.now(SHORT[e.dataset.k0]); if (e.textContent !== v) e.textContent = v; };
  new MutationObserver(R => { for (const r of R) for (const n of r.addedNodes) if (n.nodeType === 1) { if (n.tagName === 'KBD') swap(n); n.querySelectorAll('kbd').forEach(swap); } }).observe(document.body, { childList: true, subtree: true });
  function draw(s) {
    const box = $('kbSet'); if (!box || s.isPeek) return;
    const A = s.keyAsk || {}, row = a => `<div class="kbr"><span>${a[2]}</span><button data-kb="${a[0]}" class="${A.id === a[0] && A.wait ? 'on' : ''}">${A.id === a[0] && A.wait ? 'Appuie…' : label(K[a[0]], 1)}</button></div>${A.id === a[0] && (A.err || A.wait) ? `<small class="${A.err ? 'ko' : ''}">${A.err || 'Échap : annuler.' + (FIXE.includes(a[0]) ? '' : ' Retour arrière : aucune touche.')}</small>` : ''}`;
    box.innerHTML = ACTS.map(row).join('') + '<button data-kb="#reset">Remettre les touches d\'origine</button>';
  }
  window.ov.onState(s => {
    const sig = JSON.stringify([s.keys, s.keyAsk]); if (sig === last || !s.keys) return; last = sig; K = { ...DEF, ...s.keys };
    document.querySelectorAll('kbd').forEach(swap);
    for (const [i, t, id] of [['hideBtn', 'Masquer l\'overlay (# pour le réafficher)', 'toggle'], ['setBtn', 'Réglages et déplacement (#)', 'move'], ['appBtn', 'Mode appli, dans sa propre fenêtre (touche #)', 'app'], ['wMin', 'Réduire (#)', 'toggle']]) if ($(i)) $(i).title = t.replace('#', API.now(id));
    if ($('done')) $('done').textContent = `Terminer (${API.now('move')})`;
    draw(s);
  });
  document.addEventListener('click', e => { const b = e.target.closest('[data-kb]'); if (b) window.ov.keyAsk(b.dataset.kb); });
  // pendant le choix, la touche ne doit rien faire d'autre dans la page
  document.addEventListener('keydown', e => { if (/"wait":true/.test(last)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
})();
