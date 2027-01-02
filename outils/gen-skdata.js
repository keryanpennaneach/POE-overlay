// Génère live/app/skdata.js (l'arbre de passifs) depuis pob/src/TreeData/<version>/tree.json. À refaire à chaque ligue.
// usage : node outils/gen-skdata.js tree.json live/app/skdata.js 1_0
const fs = require('fs'), [,, src, out, ver] = process.argv, t = JSON.parse(fs.readFileSync(src));
const C = t.constants, R = C.orbitRadii, K = 0.1, r = v => Math.round(v * K);
const grp = i => Array.isArray(t.groups) ? t.groups[i - 1] : t.groups[i];
const pos = n => { const g = grp(n.group), o = n.orbit || 0, a = C.orbitAnglesByOrbit[o][n.orbitIndex || 0]; return { x: g.x + Math.sin(a) * R[o], y: g.y - Math.cos(a) * R[o], a }; };
// laissés de côté : l'ascendance (elle a sa page), les dessins, les récompenses de quête (gratuites) et les places sans lien (onctions)
const all = Object.values(t.nodes).filter(n => !n.ascendancyName && !n.isOnlyImage && !n.isQuestReward), by = Object.fromEntries(all.map(n => [n.skill, n]));
const linked = new Set(all.flatMap(n => (n.connections || []).filter(c => by[c.id]).flatMap(c => [n.skill, c.id])));
const L = all.filter(n => linked.has(n.skill)), ix = Object.fromEntries(L.map((n, i) => [n.skill, i])), S = [], si = {}, str = s => si[s] ?? (si[s] = S.push(s) - 1);
const stats = a => (a || []).flatMap(x => x.split('\n')).map(str);
const start = {};
const n = L.map((x, i) => {
  const p = pos(x), ty = x.classesStart ? 4 : x.isKeystone ? 2 : x.isNotable ? 1 : x.isJewelSocket ? 3 : x.isAttribute ? 5 : 0, o = [x.skill, x.stringId, str(x.classesStart ? x.classesStart.join(', ') : x.name), ty, r(p.x), r(p.y), stats(x.stats)];
  (x.classesStart || []).forEach(c => { start[c] = i; });
  const alt = x.isSwitchable && x.options && !Array.isArray(x.options) ? Object.entries(x.options).map(([c, q]) => [c, str(q.name || x.name), stats(q.stats)]) : 0, u = x.unlockConstraint ? x.unlockConstraint.ascendancy : 0;
  if (alt || u) o.push(alt); if (u) o.push(u); return o;      // texte propre à une classe ; nœud réservé à une ascendance
});
const seen = new Set(), e = [];
for (const a of L) for (const c of a.connections || []) {
  const b = by[c.id]; if (!b || ix[c.id] == null || b === a) continue; const k = [ix[a.skill], ix[b.skill]].sort((x, y) => x - y).join(); if (seen.has(k)) continue; seen.add(k);
  const p = pos(a), q = pos(b), d = Math.hypot(q.x - p.x, q.y - p.y), ab = Math.abs(c.orbit); let rad = 0, sw = 0;
  if (c.orbit && R[ab] && d < R[ab] * 2) { rad = R[ab]; sw = c.orbit > 0 ? 0 : 1; }
  else if (c.orbit === 0 && a.group === b.group && a.orbit === b.orbit && R[a.orbit || 0]) { let w = q.a - p.a; while (w < 0) w += 2 * Math.PI; rad = R[a.orbit]; sw = w <= Math.PI ? 1 : 0; }
  e.push(rad ? [ix[a.skill], ix[b.skill], r(rad), sw] : [ix[a.skill], ix[b.skill]]);
}
// nœuds d'ascendance : seulement numéro → identifiant, pour lire un code Path of Building
const a = Object.fromEntries(Object.values(t.nodes).filter(x => x.ascendancyName && !x.isAscendancyStart).map(x => [x.skill, x.stringId]));
fs.writeFileSync(out, `// Arbre de passifs PoE 2 ${ver.replace('_', '.')}, généré depuis les données de Path of Building 2 (outils/gen-skdata.js). Ne pas modifier à la main.\nwindow.SKDATA = ${JSON.stringify({ v: ver, start, s: S, n, e, a })};\n`);
console.log(n.length + ' nœuds, ' + e.length + ' liens, ' + fs.statSync(out).size + ' octets');
