// Image de chaque currency devant son nom, partout dans l'overlay : reconnaît les noms après affichage, les autres fichiers n'ont rien à faire.
// Noms et adresses : curdata.js. Téléchargement et copie sur le PC : ../curimg.js. Sans image, le texte reste tel quel.
(function () {
  const D = window.CURIMG; if (!D) return;
  const norm = t => t.replace(/’/g, '\'');
  // noms courts écrits dans l'overlay (majuscule obligatoire) et monnaies des prix (après un nombre)
  const SHORT = { Exalted: 'Exalted Orb', Regal: 'Regal Orb', Transmutation: 'Orb of Transmutation', Augmentation: 'Orb of Augmentation', Annulment: 'Orb of Annulment', Alchemy: 'Orb of Alchemy', Divine: 'Divine Orb' };
  const PRICE = { ex: 'Exalted Orb', exalted: 'Exalted Orb', exalts: 'Exalted Orb', div: 'Divine Orb', divine: 'Divine Orb', chaos: 'Chaos Orb', regal: 'Regal Orb', alch: 'Orb of Alchemy', annul: 'Orb of Annulment', vaal: 'Vaal Orb', mirror: 'Mirror of Kalandra', transmute: 'Orb of Transmutation', aug: 'Orb of Augmentation' };
  for (const n in D.n) if (/^(Greater|Perfect) .*Orb/.test(n)) PRICE[n.toLowerCase().replace(/'/g, '').replace(/ /g, '-')] = n;
  const E = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/'/g, '[\'’]'), by = L => L.sort((a, b) => b.length - a.length).map(E).join('|');
  const RX = new RegExp(`(?<![\\w'’-])(?:(${by(Object.keys(D.n))})s?(?![\\w-])|(${by(Object.keys(SHORT))})s?(?![\\w-]| [A-Z][a-z])|(Chaos)(?= et Annulment)|(?<=\\d[\\s]?)(${by(Object.keys(PRICE))})(?![\\w'’-]| (?:damage|res))|(ex)(?![\\w.'’-]))`, 'g');
  const SKIP = 'script,style,select,option,datalist,textarea,title,svg,cu-n';
  // Greater et Perfect ont la même image que l'orbe normale dans le jeu : un petit II ou III les distingue
  const rank = n => /^Greater /.test(n) && D.n[n] === D.n[n.slice(8)] ? 'II' : /^Perfect /.test(n) && D.n[n] === D.n[n.slice(8)] ? 'III' : '';
  const have = new Map(), ask = new Set(), asked = new Map(); let timer = 0;

  function pic(n) {
    const u = D.p + D.u[D.n[n]], b = document.createElement('cu-i'), i = document.createElement('img'); i.alt = ''; i.draggable = false; b.dataset.u = u; b.hidden = true; const r = rank(n); if (r) b.dataset.r = r; b.append(i);
    if (have.has(u)) show(b, have.get(u)); else if (Date.now() - (asked.get(u) || 0) > 120000) { ask.add(u); if (!timer) timer = setTimeout(() => { timer = 0; const L = [...ask]; ask.clear(); for (const x of L) asked.set(x, Date.now()); if (window.ov && window.ov.curImg) window.ov.curImg(L); }, 0); }
    return b;
  }
  function show(b, src) { const i = b.firstChild; i.onerror = () => { b.hidden = true; }; i.src = src; b.hidden = false; }
  function one(x) {
    const p = x.parentElement; if (!p || x.data.length < 2 || p.closest(SKIP)) return;
    RX.lastIndex = 0; const M = [...x.data.matchAll(RX)]; if (!M.length) return;
    const f = document.createDocumentFragment(); let i = 0;
    for (const m of M) {
      const n = m[1] ? norm(m[1]) : m[2] ? SHORT[m[2]] : m[3] ? 'Chaos Orb' : PRICE[m[4] || m[5]]; if (!n || D.n[n] == null) continue;
      if (m.index > i) f.append(x.data.slice(i, m.index));
      // l'image et le premier mot ne se séparent jamais en fin de ligne
      const w = document.createElement('cu-n'), k = document.createElement('cu-r'), t = m[0], c = t.indexOf(' '); if (m[4] || m[5]) w.className = 'px';
      k.append(pic(n), c < 0 ? t : t.slice(0, c)); w.append(k); if (c > 0) w.append(t.slice(c)); f.append(w); i = m.index + t.length;
    }
    if (!i) return; if (i < x.data.length) f.append(x.data.slice(i));
    // dans une rangée flex, chaque morceau deviendrait une colonne : on garde le texte d'un seul tenant
    if (/flex|grid/.test(getComputedStyle(p).display)) { const g = document.createElement('cu-l'); g.append(f); x.replaceWith(g); } else x.replaceWith(f);
  }
  function scan(r) {
    if (!r.isConnected) return; if (r.nodeType === 3) return one(r); if (r.nodeType !== 1 || r.closest(SKIP)) return;
    const W = document.createTreeWalker(r, NodeFilter.SHOW_TEXT), L = []; let t; while ((t = W.nextNode())) L.push(t); L.forEach(one);
    // image demandée par son nom exact, sans texte : <span data-cur="Greater Exalted Orb"></span>
    const C = [...r.querySelectorAll('[data-cur]')]; if (r.matches('[data-cur]')) C.push(r); for (const e of C) if (D.n[norm(e.dataset.cur)] != null && !e.querySelector('cu-i')) e.prepend(pic(norm(e.dataset.cur)));
  }
  const O = new MutationObserver(R => { const S = new Set(); for (const r of R) for (const n of r.addedNodes) S.add(n); for (const n of S) try { scan(n); } catch (x) { console.warn('currencies', x); } O.takeRecords(); });
  if (window.ov && window.ov.onCurImg) window.ov.onCurImg((u, src) => {
    if (!src) return; have.set(u, src); for (const b of document.querySelectorAll('cu-i[hidden]')) if (b.dataset.u === u) show(b, src);
    if (typeof peekMeasure === 'function') requestAnimationFrame(() => peekMeasure());   // la bulle peut changer de hauteur
  });
  const start = () => { scan(document.body); O.observe(document.body, { childList: true, subtree: true }); };
  document.body ? start() : document.addEventListener('DOMContentLoaded', start);
  // CURI.html(nom) : l'image seule, avec II ou III ; taille donnée par --cur (30px par défaut). CURI.has(nom) : image connue ou non
  const has = n => D.n[norm(n)] != null, html = n => has(n) ? `<span class="cim" data-cur="${norm(n).replace(/"/g, '&quot;')}"></span>` : '';
  window.CURI = { RX, has, html, names: t => [...t.matchAll(RX)].map(m => m[1] ? norm(m[1]) : m[2] ? SHORT[m[2]] : m[3] ? 'Chaos Orb' : PRICE[m[4] || m[5]]) };
})();
