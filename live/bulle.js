// Place de la bulle Alt. Calcul seul, sans fenêtre : testable à part (outils/bulle/essai.js).
// L'overlay ne connaît pas la place de l'infobulle du jeu, il la suppose d'après la souris :
//  - souris sur le panneau de droite (inventaire) ou de gauche (coffre, marchand) : l'infobulle, avec Alt et la
//    comparaison du jeu, peut aller du bord de l'écran jusqu'à 1,04 fois sa hauteur ;
//  - ailleurs : 0,4 fois la hauteur de chaque côté de la souris ;
//  - objet au sol : l'infobulle est en bas à droite.
const PANEL = 0.62, WIDE = 1.04, HALF = 0.40, GAP = 12, M = 8, GROW = 60;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const inside = (r, p, m = 0) => p.x >= r.x - m && p.x <= r.x + r.width + m && p.y >= r.y - m && p.y <= r.y + r.height + m;
// zone que l'infobulle du jeu peut occuper autour de la souris
function band(p, b) {
  const r = b.x + b.width;
  if (b.width >= b.height * PANEL * 2) {
    if (p.x >= r - b.height * PANEL) return [r - b.height * WIDE, r];
    if (p.x <= b.x + b.height * PANEL) return [b.x, b.x + b.height * WIDE];
  }
  return [p.x - b.height * HALF, p.x + b.height * HALF];
}
const size = (wa, w, h) => ({ w: Math.min(Math.round(w), wa.width - 2 * M), h: clamp(Math.round(h), 60, wa.height - 2 * M) });
function auto(p, b, wa, w0, h0) {
  const { w, h } = size(wa, w0, h0), [l, r] = band(p, b), x0 = wa.x + M, x1 = wa.x + wa.width - M - w;
  const L = l - GAP - w, R = r + GAP, y0 = wa.y + M, y1 = wa.y + wa.height - M;
  let x, right = false;
  if (L >= x0) x = L;
  else if (R <= x1) { x = R; right = true; }
  else {   // pas la place des deux côtés : le bord qui mord le moins, jamais sous la souris
    const okL = p.x > x0 + w + GAP, okR = p.x < x1 - GAP;
    right = okL && okR ? r - x1 < x0 + w - l : okR || !okL; x = right ? x1 : x0;
  }
  let y = p.y - 60; if (right) y = Math.min(y, b.y + b.height * 0.55 - h);   // en bas à droite : infobulle des objets au sol
  y = clamp(y, y0, Math.max(y0, y1 - Math.min(h + GROW, y1 - y0)));            // un peu de marge : le prix arrive après
  return { x: Math.round(x), y: Math.round(y), width: w, height: h };
}
// place choisie à la main : gardée en proportion de l'écran, accrochée au bord le plus proche (haut ou bas)
function keep(r, wa) {
  const free = Math.max(1, wa.width - r.width), down = r.y + r.height / 2 > wa.y + wa.height / 2;
  return { fx: clamp((r.x - wa.x) / free, 0, 1), side: down ? 'b' : 't', fy: clamp(down ? (wa.y + wa.height - r.y - r.height) / wa.height : (r.y - wa.y) / wa.height, 0, 1) };
}
function fixed(k, wa, w0, h0) {
  const { w, h } = size(wa, w0, h0), fx = clamp(+k.fx || 0, 0, 1), d = clamp(+k.fy || 0, 0, 1) * wa.height;
  return fit({ x: wa.x + fx * (wa.width - w), y: k.side === 'b' ? wa.y + wa.height - d - h : wa.y + d, width: w, height: h }, wa);
}
function fit(r, wa) {
  const w = Math.min(r.width, wa.width), h = Math.min(r.height, wa.height);
  return { x: Math.round(clamp(r.x, wa.x, wa.x + wa.width - w)), y: Math.round(clamp(r.y, wa.y, wa.y + wa.height - h)), width: Math.round(w), height: Math.round(h) };
}
// la bulle change de hauteur (prix reçu) : elle ne bouge que si elle sortait de l'écran
function grow(r, h0, side, wa) {
  const h = size(wa, r.width, h0).h;
  return fit({ ...r, y: side === 'b' ? r.y + r.height - h : r.y, height: h }, wa);
}
module.exports = { auto, band, keep, fixed, fit, grow, inside, DEF: { fx: 0.28, side: 't', fy: 0.1 } };
