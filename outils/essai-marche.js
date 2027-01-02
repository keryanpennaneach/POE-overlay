// Vérifie les recherches au marché sans Internet : conversion du budget, élargissement, mods obligatoires, Currency Exchange.
// node outils/essai-marche.js
const path = require('path'), A = require('assert'), L = path.join(__dirname, '..', 'live');
const RE = require(path.join(L, 'recherche.js')), TC = require(path.join(L, 'tradecheck.js')), MX = require(path.join(L, 'meilleur.js'));
const P = { byName: { 'divine orb': 1, 'chaos orb': 0.05, 'exalted orb': 1 / 360, 'regal orb': 0.0025 }, exalted: 360 };   // 1 div = 360 ex = 20 chaos
const near = (a, b) => A(Math.abs(a - b) < 0.01, a + ' au lieu de ' + b);
const q = (price, stats, status) => ({ query: { status: { option: status || 'securable' }, stats: [{ type: 'and', filters: stats || [] }], filters: { trade_filters: { filters: { price } } } }, sort: { price: 'asc' } });
const st = (id, min) => ({ id, value: { min } });

// 8. 30 chaos = 540 ex : les annonces en exalted, divine et regal passent aussi
let r = RE.prixOuvert(q({ option: 'chaos', max: 30 }), P), T = r.q.query.filters.trade_filters.filters.price;
near(r.lim.max, 540); A(!T.option && T.max >= 540, 'le filtre du site reste bloqué sur une monnaie');
const ok = (amount, currency) => RE.dans(RE.enEx({ amount, currency }, P), r.lim, P);
A(ok(540, 'exalted') && ok(30, 'chaos') && ok(1, 'divine') && ok(100, 'regal'));
A(!ok(600, 'exalted') && !ok(31, 'chaos') && !ok(2, 'divine') && !ok(1, 'inconnue'));
r = RE.prixOuvert(q({ option: 'mirror', max: 1 }), P); A(r.sans && !r.lim && r.q.query.filters.trade_filters.filters.price.option === 'mirror', 'sans taux, la recherche reste telle quelle');

// poe.ninja injoignable : budget en exalted, les autres monnaies ne sont pas jetées, et c'est dit
const P0 = { byName: {}, exalted: 0 }; r = RE.prixOuvert(q({ max: 50 }), P0); A(r.sans === '*' && r.q.query.filters.trade_filters.filters.price.max === 50);
A(RE.dans(null, r.lim, P0) && !RE.dans(null, r.lim, P) && !RE.dans(60, r.lim, P0));

// 9. élargir : jamais le prix, jamais les « +niveaux » ; une stat en moins à la deuxième étape
const E = RE.etapes(q({ max: 10 }, [st('ms', 30), st('res', 33), st('life', 100), st('niv', 3)])), g = E.map(e => e.q.query.stats[0]);
A.equal(E.length, 3); A(E.every(e => e.q.query.filters.trade_filters.filters.price.max === 10 && e.q.query.status.option === 'available'));
A.deepEqual(g[0].filters.map(f => f.value.min), [24, 26, 80, 3]); A(g[1].type === 'count' && g[1].value.min === 3 && g[2].value.min === 2);
A.equal(RE.etapes(q({ max: 10 }, [], 'any')).length, 0, 'rien à élargir');

// 10. le mod qui fait le prix est obligatoire à chaque étape
const ids = {}; for (const k of ['explicit|# to level of all melee skills', 'fractured|# to level of all melee skills', 'explicit|# to maximum life', 'explicit|#% to cold resistance', 'explicit|#% to chaos resistance', 'explicit|# to strength', 'explicit|#% increased mana regeneration rate', 'explicit|#% increased movement speed', 'explicit|#% increased cast speed', 'pseudo|#% increased movement speed', 'pseudo|#% total to cold resistance']) ids[k] = k;
const objet = (cls, base, l, h) => `Item Class: ${cls}\nRarity: Rare\nEssai\n${base}\n--------\n${h || ''}Item Level: 80\n--------\n` + l.map(x => `{ ${/^F /.test(x) ? 'Fractured ' : ''}Prefix Modifier "x" (Tier: 1) }\n${x.replace(/^F /, '')}`).join('\n');
const KEY = 'explicit|# to level of all melee skills', req = o => o.query.stats.find(x => x.type === 'and').filters.filter(f => !f.disabled).map(f => f.id), cnt = o => o.query.stats.find(x => x.type === 'count');
let B = TC.build(objet('Amulets', 'Solar Amulet', ['+3 to Level of all Melee Skills', '+100 to maximum Life', '+33% to Cold Resistance', '+20% to Chaos Resistance', '20% increased Cast Speed']), ids, null), o = B.q, n = 0;
A.deepEqual(req(o), [KEY]); A.equal(o.query.stats.find(x => x.type === 'and').filters[0].value.min, 3); A(!cnt(o).filters.some(f => f.id === KEY)); A.deepEqual(B.main, ['+3 to Level of all Melee Skills']);
for (let l; (l = TC.loosen(o, B.fr, true)) && n < 6; n++) { o = l; A.deepEqual(req(o), [KEY], 'mod principal perdu en élargissant'); } A(n >= 2 && n < 6 && !cnt(o));
B = TC.build(objet('Amulets', 'Solar Amulet', ['F +3 to Level of all Melee Skills', '+100 to maximum Life']), ids, null); A.deepEqual(req(B.q), ['fractured|# to level of all melee skills']); A.deepEqual(req(TC.loosen(B.q, B.fr, true)), [KEY], 'la ligne de forge principale devient une ligne normale');
B = TC.build(objet('Boots', 'Sandsworn Sandals', ['30% increased Movement Speed', '+33% to Cold Resistance'], 'Energy Shield: 202\n--------\n'), ids, null);
A.deepEqual(req(B.q), ['explicit|#% increased movement speed']); A(B.q.query.filters.equipment_filters.filters.es.min <= 202);

// 9 bis. « À améliorer » : deuxième recherche, sur la défense la plus haute
const C = { slot: 'bottes', P: {}, lv: 65, text: 'Energy Shield: 120\n25% increased Movement Speed', ech: { keep: [{ k: 'cold', min: 20 }] }, map: ids, W: [] };
const V = MX.autre(C, { q: q({ max: 10 }), mode: 'poids', keep: [] }, 500); A(V.q.sort.es === 'desc' && V.q.query.filters.equipment_filters.filters.es.min <= 202 && V.q.query.filters.trade_filters);
A.deepEqual(V.q.query.stats[0].filters.map(f => f.value.min), [25, 20]);

// 11. prix des joueurs à l'unité, en exalts : 299 sur une pile de 23 est un prix à l'unité, 7200 sur une pile de 20 est celui de la pile
const pi = (amount, currency, n) => ({ item: { stackSize: n }, listing: { price: { amount, currency } } });
const X = RE.piles([pi(299, 'exalted', 23), pi(7200, 'exalted', 20), pi(17, 'chaos', 1)], P, 360); near(X.first, 299); near(X.ex, 360);
A.deepEqual(RE.verdict(360, 400), { pct: 11, side: 'ce' }); A.equal(RE.verdict(360, 365).side, 'egal'); A.equal(RE.verdict(360, 300).side, 'trade'); A.equal(RE.verdict(0.05, 1), null); A.equal(RE.piles([], P, 360), null);
console.log('Marché : tout est bon.');

// Fiche d'une annonce au survol : paliers, totaux, prix, et rien d'une annonce n'est pris pour du code
const AN = require(path.join(L, 'app', 'annonce.js'));
const mo = (description, tiers, domain) => ({ description, domain: domain || 'explicit', mods: (tiers || []).map(tier => ({ tier })) });
const bague = { name: 'Pain Twirl', typeLine: 'Emerald Ring', rarity: 'Rare', ilvl: 79, requirements: [{ name: 'Level', values: [['48', 0]], displayMode: 0, type: 62 }, { name: '[Dexterity|Dex]', values: [['41', 1]], displayMode: 1, type: 64 }], properties: [{ name: '[Ring]', values: [] }, { name: 'Lasts {0} Seconds', values: [['3', 1]], displayMode: 3 }],
  implicitMods: [mo('+158 to [Accuracy|Accuracy] Rating', [], 'implicit')], explicitMods: [mo('Adds 2 to 4 [Physical|Physical] Damage to [Attack|Attacks]', ['P8', 'P6']), mo('+32% to [Resistances|Fire Resistance]', ['S3']), mo('+18% to [Resistances|Lightning Resistance]', ['S6']), 'Gain <img src=x> 37 Life'] };
const fi = AN.lire(bague), ht = AN.html({ ...fi, r: 'Rare', pr: '1 regal' }), nu = ht.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
for (const x of ['Pain Twirl', 'Item Level: 79', 'Requires: Level 48 , 41 Dex', 'Lasts 3 Seconds', '+158 to Accuracy Rating', 'P8+P6 Adds 2 to 4 Physical Damage to Attacks', 'S3 +32% to Fire Resistance', '+50% total Elemental Resistance', 'Prix : 1 regal']) A(nu.includes(x), 'fiche au survol, il manque : ' + x + '\n' + nu);
A(!/<img/.test(ht) && !/total to/.test(ht));
A.deepStrictEqual(AN.lire({ typeLine: 'X', explicitMods: [mo('+10% to all Elemental Resistances'), mo('+5% to Fire and Cold Resistances')] }).t, ['+15% total to Fire Resistance', '+15% total to Cold Resistance', '+40% total Elemental Resistance']);
AN.html(AN.lire({ typeLine: 'X' })); A(AN.lire(null) === null && AN.attr({}) === '');
A.equal(AN.lire({ typeLine: 'X', requirements: [null] }), null); A.equal(AN.lire({ typeLine: 'X', grantedSkills: [{ name: 'Grants Skill', values: [['Level 11 [Fire|Firebolt]', 0]] }] }).m[0][0][0], 'Grants Skill: Level 11 Firebolt');
console.log('Fiche au survol : bon.');
