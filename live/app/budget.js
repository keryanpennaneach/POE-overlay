// Champ « budget » commun au craft en cours et aux recherches au marché : un montant et sa currency.
// Un budget b = { n: nombre, c: 'Divine Orb' }, ou null. Rien n'est gardé ici : chacun enregistre le sien. Chargé par l'appli et par core.js.
(() => {
  const SITE = { 'Exalted Orb': 'exalted', 'Divine Orb': 'divine', 'Chaos Orb': 'chaos', 'Regal Orb': 'regal', 'Orb of Annulment': 'annul', 'Vaal Orb': 'vaal' };
  const SHORT = { 'Exalted Orb': 'Exalted', 'Divine Orb': 'Divine', 'Chaos Orb': 'Chaos', 'Regal Orb': 'Regal', 'Orb of Annulment': 'Annulment', 'Vaal Orb': 'Vaal' };
  const CURS = Object.keys(SITE), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = v => { const n = parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.')); return n > 0 && isFinite(n) ? Math.min(n, 1e7) : 0; };
  const nf = v => v >= 100 ? Math.round(v).toLocaleString('fr-FR') : String(v >= 1 ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100).replace('.', ',');
  // prix en exalts, noms en minuscules (s.craftCur) ; null si le prix manque
  const rate = (c, P) => c === 'Exalted Orb' ? 1 : P && P[String(c).toLowerCase()] > 0 ? P[String(c).toLowerCase()] : null;
  const toEx = (b, P) => { const r = b && b.n > 0 ? rate(b.c, P) : null; return r == null ? null : b.n * r; };
  const fromEx = (ex, c, P) => { const r = rate(c, P); return r == null ? null : ex / r; };
  const txt = b => b && b.n > 0 ? `${nf(b.n)} ${b.c}` : '';
  const pic = c => typeof window !== 'undefined' && window.CURI && window.CURI.has(c) ? window.CURI.html(c) : '';
  // le choix de la currency reste visible même sans montant : o.c = celle à montrer alors
  const field = (id, b, o) => { const c = (b && b.c) || (o && o.c) || 'Exalted Orb';
    return `<span class="budf" data-bud="${esc(id)}" data-budc="${esc(c)}"><label>${esc((o && o.label) || 'Budget max')} <input type="text" inputmode="decimal" id="bud-${esc(id)}" data-budn="1" autocomplete="off" placeholder="Aucun" value="${b && b.n ? esc(String(b.n).replace('.', ',')) : ''}"></label><span class="budcs" role="group" aria-label="Currency du budget">${CURS.map(x => `<button type="button" data-budset="${esc(x)}" aria-pressed="${x === c}" title="${esc(x)}">${pic(x)}<span class="nopic">${SHORT[x]}</span></button>`).join('')}</span>${b && b.n ? '<button type="button" class="budx" data-budclr="1" title="Enlever le budget">✕</button>' : ''}</span>`; };
  // à appeler dans les écouteurs change et click : { id, b, c } si l'événement vient du champ, sinon null (b = null : pas de budget, c : currency choisie)
  function read(e) {
    const t = e && e.target, R = t && t.closest && t.closest('[data-bud]'); if (!R) return null;
    const set = t.closest('[data-budset]'), clr = t.closest('[data-budclr]'); if (e.type === 'click' ? !set && !clr : !t.matches('[data-budn]')) return null;
    // un clic fait redessiner la page : le champ retiré enverrait alors un second « change » avec l'ancienne currency
    if (e.type === 'click') R.dataset.done = '1'; else if (R.dataset.done) return null;
    const c = set ? set.dataset.budset : R.dataset.budc, n = clr ? 0 : num(R.querySelector('[data-budn]').value);
    return { id: R.dataset.bud, b: n ? { n, c } : null, c };
  }
  // le montant en cours de saisie ne doit pas être perdu quand on clique sur une currency
  if (typeof document !== 'undefined') document.addEventListener('mousedown', e => { if (e.target.closest && e.target.closest('[data-budset],[data-budclr]')) e.preventDefault(); });
  const BUD = { CURS, SITE, SHORT, num, nf, rate, toEx, fromEx, txt, field, read };
  if (typeof window !== 'undefined') window.BUD = BUD; if (typeof module !== 'undefined' && module.exports) module.exports = BUD;
})();
