// Page « Nouveautés » : version, date, ajouts, corrections et auteurs (données : nouveautes.js)
window.NEWS = (() => {
  const esc = t => String(t).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
  const bloc = (l, t, nom) => { const x = l.filter(y => y.t === t); return x.length ? `<h4 class="${t[0]}">${nom}</h4><ul>${x.map(y => `<li><span>${esc(y.x)}</span><small>${esc(y.a)}</small></li>`).join('')}</ul>` : ''; };
  const page = () => `<div class="news">${(window.NOUVEAUTES || []).map((v, i) => `<details${i < 3 ? ' open' : ''}><summary><b>${esc(v.v)}</b>${esc(v.d)}</summary>${bloc(v.l, 'ajout', 'Ajouts') + bloc(v.l, 'correction', 'Corrections') || '<p>Rien de visible en jeu.</p>'}</details>`).join('')}</div>`;
  return { page };
})();
