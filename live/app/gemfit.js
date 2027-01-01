// Un support va-t-il sur cette compétence ? Une compétence se met-elle dans cette gemme méta ? Mêmes règles que Path of Building.
// true / false, ou null quand la gemme est inconnue : dans ce cas on ne dit rien, on n'invente pas.
(() => {
  const D = window.GEMSUP || { s: {}, c: {}, h: {} };
  // expression en notation postfixée : numéros de type, puis A (et), O (ou), N (non)
  function match(E, T, M) {
    const P = [];
    for (const x of E) {
      if (x === 'A') { const o = P.pop(); P.push(P.pop() && o); } else if (x === 'O') { const o = P.pop(); P.push(P.pop() || o); } else if (x === 'N') P.push(!P.pop());
      else P.push(T.includes(x) || !!M && M.includes(x));
    }
    return P.some(Boolean);
  }
  const ok = (S, T, M) => !(S[1].length && match(S[1], T)) && (!S[0].length || match(S[0], T, S[3] ? null : M));
  // avec : les autres supports posés au même endroit, car certains ajoutent un type à la compétence
  // hote : la gemme méta où la compétence est posée, qui peut aussi lui ajouter des types (Cast on Critical la rend « déclenchée »)
  function fits(sup, skill, avec, hote) {
    const S = D.s[sup], C = D.c[skill]; if (!S || !C) return null;
    return C.some(c => {
      if (!c) return false;
      const T = [...c[0]], rest = [...(hote && D.h[hote]) || [], ...(avec || []).filter(x => x !== sup && D.s[x]).map(x => D.s[x])];
      for (let more = true; more;) { more = false; for (const r of rest) if (r[2].some(t => !T.includes(t)) && ok(r, T, c[1])) { T.push(...r[2]); more = true; } }
      return ok(S, T, c[1]);
    });
  }
  function holds(host, skill) { const H = D.h[host], C = D.c[skill]; if (!D.c[host] || !C) return null; return !!H && H.some(h => C.some(c => c && ok(h, c[0], c[1]))); }
  window.GEMFIT = { fits, holds };
})();
