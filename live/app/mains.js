// Armes : deux sets, deux mains. Quel emplacement pour quelle pièce, et avec quoi la comparer.
// arme / carquois = main et main secondaire du set 1 ; arme2 / carquois2 = celles du set 2. Chargé par l'appli et par core.js.
(() => {
  const clsOf = t => ((/^Item Class: (.+)$/m.exec(t || '') || [])[1] || '').trim();
  const OFF = ['Quivers', 'Shields', 'Bucklers', 'Foci'], ONE = ['Claws', 'Daggers', 'Flails', 'Spears', 'One Hand Swords', 'One Hand Axes', 'One Hand Maces'];
  const TWO = /^(Two Hand|Quarterstaves|Staves|Bows|Crossbows|Talismans)/, BIG = /^Two Hand (Swords|Axes|Maces)$/;
  const isW = c => !!c && (ONE.includes(c) || TWO.test(c) || c === 'Wands' || c === 'Sceptres');
  const SET2 = { arme: 'arme2', carquois: 'carquois2' }, b0 = sl => sl === 'arme2' ? 'arme' : sl === 'carquois2' ? 'carquois' : sl, hand = sl => /^(arme|carquois)2?$/.test(sl || '');
  const setOf = sl => /^(arme|carquois)2$/.test(sl || '') ? 2 : 1, inSet = (sl, n) => n === 2 ? SET2[sl] || sl : b0(sl), other = sl => inSet(b0(sl) === 'arme' ? 'carquois' : 'arme', setOf(sl));
  // pièces vraiment portées avec ce set : sans les armes de l'autre
  const worn = (items, n) => Object.fromEntries(Object.entries(items || {}).filter(([k]) => !hand(k) || setOf(k) === (n || 1)));
  // types possibles dans la main secondaire ; gb : Giant's Blood, des armes à deux mains tenues à une main
  function offs(main, gb) {
    if (main === 'Bows') return ['Quivers']; const S = ['Shields', 'Bucklers', 'Foci'];
    if (BIG.test(main)) return gb ? [...S, 'Sceptres', ...ONE.filter(c => c !== 'Spears'), 'Two Hand Swords', 'Two Hand Axes', 'Two Hand Maces'] : [];
    if (TWO.test(main || '')) return []; if (/^(Wands|Sceptres)$/.test(main)) return [...S, 'Sceptres'];
    return [...S, ...ONE.filter(c => c !== 'Spears'), 'Sceptres', ...(gb ? ['Two Hand Swords', 'Two Hand Axes', 'Two Hand Maces'] : [])];
  }
  // ces deux pièces tiennent-elles ensemble ? Les exceptions de l'arbre (Focus avec un bâton, Sceptre avec un Talisman, baguette avec un arc) sont laissées passer
  const fits = (main, off, gb) => !main || !off || offs(main, gb).includes(off) || main === 'Staves' && off === 'Foci' || main === 'Talismans' && off === 'Sceptres' || main === 'Bows' && off === 'Wands';
  // emplacements à comparer pour cette pièce : chaque main et chaque set qui porte une pièce du même type, sinon l'emplacement habituel
  function slots(items, cls, n, gb) {
    items = items || {}; const A = inSet('arme', n), O = inSet('carquois', n), c = k => clsOf(items[k]);
    if (!isW(cls)) { const L = [O], x = inSet('carquois', n === 2 ? 1 : 2); if (c(x) === cls) c(O) === cls ? L.push(x) : items[O] ? L.splice(0, 1, x) : L.push(x); return L; }
    const all = [A, O, inSet('arme', n === 2 ? 1 : 2), inSet('carquois', n === 2 ? 1 : 2)], same = all.filter(k => c(k) === cls && (b0(k) === 'arme' || fits(c(other(k)), cls, gb)));
    if (!same.length || !items[A]) { const L = [A, ...same.filter(k => k !== A)]; if (c(O) && isW(c(O)) && !same.includes(O) && fits(c(A), cls, gb)) L.push(O); return L; }
    return same;
  }
  const API = { clsOf, isW, ONE, TWO, BIG, OFF, b0, hand, setOf, inSet, other, worn, offs, fits, slots };
  if (typeof window !== 'undefined') window.MAINS = API; if (typeof module !== 'undefined' && module.exports) module.exports = API;
})();
