// Bibliothèque commune, dans la fenêtre « Changer de build » : choisir un guide déjà importé par quelqu'un.
// Mobalytics réserve ses fichiers à un usage personnel : on partage le lien, et chacun télécharge le fichier sur la page du guide.
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), MAX = 40;
  const key = u => (/\/poe-2\/((?:profile\/[\w-]+\/)?builds\/[\w-]+)/i.exec(String(u || '')) || ['', ''])[1].toLowerCase();
  let X = { list: [], on: true, ko: false }, fc = null, fa = '', all = false, draw = () => {};
  const A = () => Object.values(window.ASCDATA || {});
  // classe du perso : le jeu donne parfois le nom de l'ascendance
  const base = c => (A().find(t => t.n === c) || {}).c || (A().some(t => t.c === c) ? c : '');
  const opt = (v, t, on) => `<option value="${esc(v)}"${on ? ' selected' : ''}>${esc(t)}</option>`;
  function html(cls, links) {
    const mine = base(cls), C = fc === null ? mine : fc, have = new Set(links.map(key)), cl = [...new Set(X.list.map(x => x.classe))].sort();
    if (C && !cl.includes(C)) cl.push(C); const inC = X.list.filter(x => !C || x.classe === C), asc = [...new Set(inC.map(x => x.ascendance).filter(Boolean))].sort(), a = asc.includes(fa) ? fa : '';
    const L = inC.filter(x => !a || x.ascendance === a).sort((p, q) => q.jour.localeCompare(p.jour) || p.nom.localeCompare(q.nom)), S = all ? L : L.slice(0, MAX);
    const row = x => `<div class="bibr"><span><b>${esc(x.nom[0].toUpperCase() + x.nom.slice(1))}</b><small>${esc([x.ascendance, x.classe].filter(Boolean).join(' · '))}</small></span>${have.has(key(x.lien)) ? '<em>Déjà ajouté</em>' : `<button data-bib="go" data-l="${esc(x.lien)}">Choisir</button>`}</div>`;
    return `<section class="bfa" id="bib"><h4>Bibliothèque de builds</h4><p>Les guides importés par tous les joueurs de l'overlay. Choisis-en un : sa page s'ouvre, clique sur <b>Download Build File</b>, le filtre et le Build Planner se font tout seuls.</p>
      <div class="bibf"><select data-bibf="c" aria-label="Classe">${opt('', 'Toutes les classes', !C)}${cl.map(c => opt(c, c, c === C)).join('')}</select><select data-bibf="a" aria-label="Ascendance">${opt('', 'Toutes les ascendances', !a)}${asc.map(n => opt(n, n, n === a)).join('')}</select></div>
      ${S.map(row).join('') || `<p class="sm">${!X.list.length ? (X.ko ? 'Bibliothèque injoignable pour l\'instant.' : 'La bibliothèque est vide.') : `Aucun build ${esc(C)} pour l'instant. Ajoute le tien juste en dessous.`}</p>`}${L.length > S.length ? `<p class="sm"><button data-bib="all">Voir les ${L.length} builds</button></p>` : ''}${X.ko && X.list.length ? '<p class="sm">Pas de connexion : liste de la dernière fois.</p>' : ''}
      <p class="sm"><label><input type="checkbox" data-bibon="1"${X.on ? ' checked' : ''}> Partager les guides que j'importe</label><br>Seuls partent le lien du guide, sa classe et son ascendance, dans une liste publique. Ni ton perso ni ton compte du jeu. Le lien peut contenir le pseudo de l'auteur du guide.</p></section>`;
  }
  document.addEventListener('change', e => {
    const D = e.target.dataset || {}; if (D.bibon) return window.ov.biblio('set', e.target.checked);
    if (D.bibf === 'c') { fc = e.target.value; fa = ''; } else if (D.bibf === 'a') fa = e.target.value; else return; all = false; draw();
  });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-bib]'); if (!b) return; e.stopPropagation();
    if (b.dataset.bib === 'all') { all = true; return draw(); }
    const box = b.closest('.bfb'); if (box) box.scrollTop = 0;   // la suite à faire s'affiche en haut
    window.ov.builds('open', b.dataset.l);
  }, true);
  window.ov.onBiblio && window.ov.onBiblio(m => { X = { list: m.list || [], on: m.on !== false, ko: !!m.ko }; draw(); });
  window.BIBLIO = { html, on: f => { draw = f; }, open: () => { fc = null; fa = ''; all = false; window.ov.biblio('load'); }, add: B => { if (B && B.link && B.cls) window.ov.biblio('add', { lien: B.link, classe: base(B.cls), ascendance: B.ascN && B.ascN !== B.cls ? B.ascN : '' }); } };
})();
