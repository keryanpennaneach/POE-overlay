// Vérifie la lecture d'un code Path of Building comme build à suivre, et les chemins dans l'arbre. Sans Internet.
// node outils/essai-pob.js
const path = require('path'), fs = require('fs'), vm = require('vm'), zlib = require('zlib'), A = require('assert'), L = path.join(__dirname, '..', 'live');
const PB = require(path.join(L, 'pobbuild.js')), PC = require(path.join(L, 'pobcode.js'));
const window = {}, ctx = vm.createContext({ window, console }); for (const f of ['ascdata.js', 'skdata.js', 'skpath.js', 'buildids.js', 'gemsup.js', 'gemfit.js', 'campaign.js', 'buildsheet.js']) vm.runInContext(fs.readFileSync(path.join(L, 'app', f), 'utf8'), ctx, { filename: f });
const P = window.SKPATH, SK = window.SKDATA, key = i => SK.n[i][1], num = k => SK.n[P.ix.get(k)][0];

// un vrai chemin : les 3 notables les plus proches du départ de la Ranger
const st = P.startOf('Deadeye'); A.equal(st, SK.start.Ranger);
const proches = (() => { const d = new Map([[st, 0]]), Q = [st], out = []; while (Q.length && out.length < 3) { const x = Q.shift(); if (P.big(x)) out.push(key(x)); for (const y of P.adj[x]) if (!d.has(y) && !SK.n[y][8] && SK.n[y][3] !== 4) { d.set(y, 1); Q.push(y); } } return out; })();
const tout = P.steps([], proches, 'Ranger'), arbre = tout.out.flatMap(s => s.way.map(key)); A.equal(tout.lost.length, 0); A(proches.every(k => arbre.includes(k)));
const S = P.steps([], arbre, 'Ranger'); A.equal(S.out.length >= 3, true); A(S.out.every(s => s.off === 0), 'un chemin sort du build');
const pris = new Set([st]); for (const i of S.out.flatMap(s => s.way)) { A(P.adj[i].some(y => pris.has(y)), 'nœud proposé sans lien avec ce qui est pris'); pris.add(i); }
A.equal(P.steps(arbre, arbre, 'Ranger').out.length, 0, 'tout est pris'); const un = S.out[0].way.map(key); A.deepEqual(P.steps(un, arbre, 'Ranger').out.length, S.out.length - 1);
A(P.ordered(P.idx(arbre), st) && !P.ordered(P.idx([...arbre].reverse()), st));

// code au format enregistré par Path of Building 2
const nodes = [...arbre].reverse().map(num), asc = Object.entries(SK.a).filter(([, k]) => /^AscendancyRanger1Notable/.test(k)).slice(0, 4).map(x => x[0]);
const gem = (id, n, x) => `<Gem nameSpec="${n}" gemId="${id ? 'Metadata/Items/Gems/' + id : ''}" level="20" quality="0" enabled="${x ? 'false' : 'true'}"/>`, idOf = n => Object.keys(window.BUILDIDS.gems).find(k => window.BUILDIDS.gems[k][0] === n);
const sorts = `<Skill enabled="true" slot="nil">${gem(idOf('Lightning Arrow'), 'Lightning Arrow')}${gem(idOf('Multishot I'), 'Multishot I')}</Skill><Skill enabled="true">${gem(idOf('Ice Shot'), 'Ice Shot')}${gem('', 'Rapid Attacks I')}${gem(idOf('Multishot II'), 'Multishot II', 1)}</Skill><Skill enabled="false">${gem(idOf('Snipe'), 'Snipe')}</Skill><Skill enabled="true" source="Item:1">${gem(idOf('Snipe'), 'Snipe')}</Skill>`;
const xml = specs => `<?xml version="1.0" encoding="UTF-8"?>\n<PathOfBuilding2>\n<Build level="92" className="Ranger" ascendClassName="Deadeye" mainSocketGroup="2"><PlayerStat stat="Life" value="1"/></Build>\n<Tree activeSpec="1">${specs}</Tree>\n<Skills activeSkillSet="1"><SkillSet id="1">${sorts}</SkillSet></Skills>\n<Items activeItemSet="1"><Item id="1">\n\t\t\tRarity: RARE\nSkip &amp; Step\nRawhide Boots\nEvasion: 30\nItem Level: 60\nImplicits: 1\n{enchant}+5% to Fire Resistance\n30% increased Movement Speed\n{range:0.5}+(70-90) to maximum Life\n\t\t<ModRange id="1" range="0.5"/></Item><Item id="2">Rarity: UNIQUE\nHeadhunter\nHeavy Belt\nImplicits: 0\n+40 to Strength</Item><ItemSet id="1"><Slot name="Boots" itemId="1"/><Slot name="Belt" itemId="2"/><Slot name="Helmet" itemId="0"/></ItemSet></Items><Notes>&lt;b&gt;</Notes></PathOfBuilding2>`;
const spec = (t, n, w) => `<Spec title="${t}" treeVersion="1_0" classInternalId="2" ascendancyInternalId="Ranger1" nodes="${[num(key(st)), ...n, ...asc].join()}" masteryEffects=""><URL>x</URL>${w || ''}<Sockets/></Spec>`;
const code = zlib.deflateSync(Buffer.from(xml(spec('', nodes, `<WeaponSet1 nodes="${nodes[0]}"/>`)) + ' '.repeat(600))).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'); A(PC.looksLikeCode(code) && PC.decode(code));
const r = PB.read(PC.decode(code), L), b = r.E.files[0].b; A.equal(r.cls, 'Deadeye'); A.equal(r.lv, 92); A.equal(r.E.cls, 'Ranger'); A.equal(r.main, 'Ice Shot'); A(/^g-pob-[0-9a-f]{10}$/.test(r.E.id));
A.deepEqual(b.passives.map(p => p.id), [...arbre, ...asc.map(a => SK.a[a])], 'arbre remis dans l\'ordre du chemin'); A.equal(b.passives.find(p => p.id === arbre[arbre.length - 1]).weapon_set, 1);
A.deepEqual(b.skills.map(s => s.support_skills.length), [1, 1]); A.equal(b.inventory_slots.length, 2); A.equal(b.inventory_slots[1].unique_name, 'Headhunter'); A.deepEqual(b.inventory_slots[0].level_interval, [65, 100]);

// la fiche du build l'accepte comme un guide
const F = window.BUILDSHEET.sheets(r.E); A.equal(F.length, 1); const B = F[0]; A.equal(B.ascN, 'Deadeye'); A.equal(B.badN, 0); A.deepEqual(B.unk, []); A.equal(B.got.n, arbre.length); A.equal(B.got.a, asc.length); A(B.ascU, 'le code ne donne pas d\'ordre d\'ascendance');
A.deepEqual(Object.keys(B.data.gems[B.data.gems.length - 1].w).sort(), ['Ice Shot', 'Lightning Arrow']); A.equal(B.data.piece('bottes', 'camp', 20), null, 'pas de stuff d\'endgame conseillé en campagne'); A.deepEqual(Array.from(B.data.piece('bottes', 'end', 92).w, w => w[0]), ['Vitesse de déplacement', 'Vie']);

// plusieurs arbres nommés : une étape chacun
const m = PB.read(xml(spec('Act 1 {1}', nodes.slice(-5)) + spec('^xFF0000Act 2 {2}', nodes)), L); A.deepEqual(m.E.files.map(f => f.b.name), ['Act 1', 'Act 2']); A.equal(m.steps, 2); A(m.E.files.every(f => f.b.skills.length === 2));
A.equal(PB.read('<PathOfBuilding2></PathOfBuilding2>', L), null); A.equal(PB.read('n\'importe quoi', L), null);
module.exports = { code, arbre };      // repris par essai.js
console.log('Code Path of Building et arbre : tout est bon.');
