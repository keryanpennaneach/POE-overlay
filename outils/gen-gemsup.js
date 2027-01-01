// Génère live/app/gemsup.js : quels supports vont sur quelle compétence, et ce qu'on peut mettre dans une gemme méta (Summon Squire, Cast on…)
// Usage : node gen-gemsup.js <pob/src> <sortie>
const fs = require('fs'), path = require('path'), [src, out] = process.argv.slice(2), D = path.join(src, 'Data');
const TY = [], ix = t => { let i = TY.indexOf(t); if (i < 0) i = TY.push(t) - 1; return i; };
const FX = {};
for (const f of fs.readdirSync(path.join(D, 'Skills')).filter(x => x.endsWith('.lua'))) {
  for (const b of fs.readFileSync(path.join(D, 'Skills', f), 'utf8').replace(/\r/g, '').split(/^skills\["/m).slice(1)) {
    const id = b.slice(0, b.indexOf('"')), line = k => (new RegExp('^\\t' + k + ' = \\{(.*)\\}', 'm').exec(b) || [])[1] || '', flag = k => new RegExp('^\\t' + k + ' = true', 'm').test(b);
    const L = k => [...line(k).matchAll(/SkillType\.(\w+)/g)].map(m => /^(AND|OR|NOT)$/.test(m[1]) ? m[1][0] : ix(m[1]));
    FX[id] = flag('support') ? { s: [L('requireSkillTypes'), L('excludeSkillTypes'), L('addSkillTypes'), flag('ignoreMinionTypes') ? 1 : 0] } : { c: flag('cannotBeSupported') ? null : [[...new Set(L('skillTypes'))], [...new Set(L('minionSkillTypes'))]] };
  }
}
const S = {}, C = {}, H = {}, lost = [];
for (const b of fs.readFileSync(path.join(D, 'Gems.lua'), 'utf8').replace(/\r/g, '').split(/\n\t\["/).slice(1)) {
  const s = k => (new RegExp('\\n\\t\\t' + k + ' = "([^"]*)"').exec(b) || [])[1], n = (s('name') || '').replace(/:? ?\{0\}/, ''); if (!n) continue;
  const ids = [s('grantedEffectId'), ...[...b.matchAll(/\n\t\tadditionalGrantedEffectId\d+ = "([^"]*)"/g)].map(m => m[1])].filter(Boolean), F = ids.map(i => FX[i]);
  if (!F[0]) { lost.push(n); continue; }
  if (s('gemType') === 'Support') { if (F[0].s) S[n] = F[0].s; else lost.push(n); continue; }
  const c = C[n] = C[n] || [];
  F.forEach(x => { if (x && x.c && !c.some(y => JSON.stringify(y) === JSON.stringify(x.c))) c.push(x.c); });
  if (/\n\t\t\tmeta = true/.test(b)) { const h = F.slice(1).filter(x => x && x.s).map(x => x.s); if (h.length) H[n] = h; }
}
fs.writeFileSync(out, '// Données générées (outils/gen-gemsup.js) : ne pas modifier à la main. Source : Path of Building PoE2.\nwindow.GEMSUP = ' + JSON.stringify({ s: S, c: C, h: H }) + ';\n');
console.log(Object.keys(S).length, 'supports', Object.keys(C).length, 'compétences', Object.keys(H).length, 'gemmes méta', 'ignorés :', lost.join(', ') || 'aucun');
