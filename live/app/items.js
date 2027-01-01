// Lecture des objets copiés en jeu (Ctrl+C) et comparaison avec le build
{
const num = s => parseInt(s, 10) || 0;
const ATTR = { Strength: 'S', Dexterity: 'D', Intelligence: 'I' };
const RES = { Fire: 'fire', Cold: 'cold', Lightning: 'light', Chaos: 'chaos' };

function parseItem(text) {
  const lines = text.split(/\r?\n/).map(l => l.replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, '').replace(/\(-?[\d.]+\)/g, '').replace(/\s*\((implicit|rune|enchant|crafted|desecrated|fractured|augmented)\)\s*$/i, '').trim());
  const it = { cls: '', name: '', base: '', attr: { S: 0, D: 0, I: 0 }, res: { fire: 0, cold: 0, light: 0, chaos: 0 }, life: 0, ms: 0, flat: 0, evasion: 0, es: 0, projLv: 0, req: { lvl: 0, S: 0, D: 0, I: 0 }, aps: 0, crit: 0, inc: 0, as: 0, critInc: 0, critBonus: 0, extra: 0, armour: 0 };
  const m0 = text.match(/^Item Class: (.+)$/m); it.cls = m0 ? m0[1].trim() : '';
  const head = lines.filter(l => l && !/^(Item Class|Rarity):/.test(l));
  it.name = head[0] || ''; it.base = head[1] && !/^-+$/.test(head[1]) ? head[1] : '';
  it.mods = [];
  let inReq = false, seenSep = 0;
  for (const l of lines) {
    let m;
    if (/^-+$/.test(l)) { inReq = false; seenSep++; continue; }
    if (seenSep >= 2 && l && !/^(Item Level|Requires|Requirements|Level|Str|Dex|Int|Sockets|Quality|Note|Corrupted|Unidentified|Rune|Socketed|Place into|Right click|Can be|Charm Slots|Grants Skill)/.test(l) && !/^\{/.test(l) && /\d|increased|reduced|Adds|Gain|Cannot|chance/i.test(l)) it.mods.push(l);
    if (/^Requirements:$/.test(l)) { inReq = true; continue; }
    if ((m = l.match(/^Requires:? (.+)$/))) {
      for (const p of m[1].split(',')) {
        let q;
        if ((q = p.match(/Level (\d+)/))) it.req.lvl = num(q[1]);
        if ((q = p.match(/(\d+) (Str|Dex|Int)/))) it.req[q[2][0]] = num(q[1]);
      }
      continue;
    }
    if (inReq) {
      if ((m = l.match(/^Level: (\d+)/))) it.req.lvl = num(m[1]);
      if ((m = l.match(/^(Str|Dex|Int)\w*: (\d+)/))) it.req[m[1][0]] = num(m[2]);
      continue;
    }
    if ((m = l.match(/^\+(\d+) to (Strength|Dexterity|Intelligence)$/))) it.attr[ATTR[m[2]]] += num(m[1]);
    else if ((m = l.match(/^\+(\d+) to (Strength|Dexterity|Intelligence) and (Strength|Dexterity|Intelligence)$/))) { it.attr[ATTR[m[2]]] += num(m[1]); it.attr[ATTR[m[3]]] += num(m[1]); }
    else if ((m = l.match(/^\+(\d+) to all Attributes$/))) { for (const k of 'SDI') it.attr[k] += num(m[1]); }
    else if ((m = l.match(/^\+(\d+)% to (Fire|Cold|Lightning|Chaos) Resistance$/))) it.res[RES[m[2]]] += num(m[1]);
    else if ((m = l.match(/^\+(\d+)% to (Fire|Cold|Lightning) and (Fire|Cold|Lightning) Resistances$/))) { it.res[RES[m[2]]] += num(m[1]); it.res[RES[m[3]]] += num(m[1]); }
    else if ((m = l.match(/^\+(\d+)% to all Elemental Resistances$/))) { it.res.fire += num(m[1]); it.res.cold += num(m[1]); it.res.light += num(m[1]); }
    else if ((m = l.match(/^\+(\d+) to maximum Life$/i))) it.life += num(m[1]);
    else if ((m = l.match(/^\+(\d+) to maximum Energy Shield$/i)) && /Rings|Amulets|Belts/.test(it.cls)) it.esg = (it.esg || 0) + num(m[1]);
    else if ((m = l.match(/^\+(\d+) to Evasion Rating$/i)) && /Rings|Amulets|Belts|Quivers/.test(it.cls)) it.evg = (it.evg || 0) + num(m[1]);
    else if ((m = l.match(/^(\d+)% increased Movement Speed$/))) it.ms += num(m[1]);
    else if ((m = l.match(/^Adds (\d+) to (\d+) \w+ Damage/i))) it.flat += (num(m[1]) + num(m[2])) / 2;
    else if ((m = l.match(/^Evasion Rating: (\d+)/))) it.evasion = num(m[1]);
    else if ((m = l.match(/^Energy Shield: (\d+)/))) it.es = num(m[1]);
    else if ((m = l.match(/^\+(\d+) to Level of all (Projectile|Attack) Skills$/))) it.projLv += num(m[1]);
    else if ((m = l.match(/^Physical Damage: (\d+)-(\d+)/)) || (m = l.match(/^(?:Cold|Fire|Lightning) Damage: (\d+)-(\d+)/))) it.wdmg = (it.wdmg || 0) + (num(m[1]) + num(m[2])) / 2;
    else if (/^Elemental Damage: /.test(l)) { for (const q of l.matchAll(/(\d+)-(\d+)/g)) it.wdmg = (it.wdmg || 0) + (num(q[1]) + num(q[2])) / 2; }
    else if ((m = l.match(/^Attacks per Second: ([\d.]+)/))) it.aps = parseFloat(m[1]);
    else if ((m = l.match(/^Critical (?:Hit|Strike) Chance: ([\d.]+)%/))) it.crit = parseFloat(m[1]);
    else if ((m = l.match(/^Armour: (\d+)/))) it.armour = num(m[1]);
    else if ((m = l.match(/^(\d+)% increased (Projectile|Cold|Elemental|Attack|Bow) Damage$/i)) || (m = l.match(/^(\d+)% increased Damage with Bow (?:Attacks|Skills)$/i)) || (m = l.match(/^(\d+)% increased Elemental Damage with Attacks$/i)) || (m = l.match(/^(\d+)% increased Damage$/i))) it.inc += num(m[1]);
    else if ((m = l.match(/^(\d+)% increased Physical Damage$/i))) { if (/Bows|Crossbows/.test(it.cls || '')) it.lphys = (it.lphys || 0) + num(m[1]); else it.inc += num(m[1]) * 0.4; }
    else if ((m = l.match(/^(\d+)% increased Attack Speed$/i))) { if (!/Bows|Crossbows/.test(it.cls)) it.as += num(m[1]); else it.las = (it.las || 0) + num(m[1]); }
    else if ((m = l.match(/^(\d+)% increased Critical (?:Hit|Strike) Chance(?: for Attacks)?$/i))) { if (!/Bows|Crossbows/.test(it.cls)) it.critInc += num(m[1]); }
    else if ((m = l.match(/^(?:\+)?(\d+)% (?:to|increased) Critical (?:Damage Bonus|Strike Multiplier)/i))) it.critBonus += num(m[1]);
    else if ((m = l.match(/^Gain (\d+)% of Damage as Extra (?:Cold|Elemental|Physical|Fire|Lightning) Damage$/i))) it.extra += num(m[1]);
    else if ((m = l.match(/^\+(\d+) to Level of all (?:Bow|Cold) Skills$/i))) it.projLv += num(m[1]);
    else if ((m = l.match(/^\+(\d+) to Spirit$/i))) it.spirit = (it.spirit || 0) + num(m[1]);
  }
  it.weapon = /Bows|Crossbows|Wands|Staves|Sceptres|Quarterstaves|Spears|Daggers|Claws|Maces|Swords|Axes|Talismans/.test(it.cls);
  it.raw = text;
  return it;
}

// Ce que le build veut sur chaque emplacement, selon l'étape du build choisie (guide Ice Shot Deadeye 1.0)
// étapes : camp = campagne · maps = début endgame (maps) · end = endgame (évasion / ES hybride)
const msTarget = lv => lv >= 46 ? 25 : lv >= 30 ? 20 : 10;
const STG = () => (typeof window !== 'undefined' && window.OV_STAGE) || 'camp';
const C = {
  phys: it => ['Dégâts physiques %', (it.lphys || 0) > 0], flat: it => ['Dégâts plats', it.flat > 0], as: (it, b) => ['Vitesse d\'attaque', (it.las || 0) + (it.as || 0) > 0, b],
  proj: (it, b) => ['+niv. projectiles', it.projLv > 0, b], life: (it, b) => ['Vie', it.life > 0, b], res: (it, b) => ['Résistance', sumRes(it) > 0, b], eva: (it, b) => ['Évasion', it.evasion > 0, b],
  es: (it, b) => ['Bouclier (ES)', it.es > 0, b], spirit: (it, b) => ['Spirit', (it.spirit || 0) > 0, b], str: (it, b) => ['Force', (it.attr.S || 0) > 0, b], chaos: (it, b) => ['Rés. chaos', it.res.chaos > 0, b],
};
// Priorités tirées des guides de Fubgun (Mobalytics, 1.0) : leveling pour la campagne, endgame pour Mapping / Endgame
const crit = (it, b) => ['Critique', (it.critInc || 0) + (it.critBonus || 0) > 0 || /Critical/i.test(it.raw || ''), b];
const PLAN = {
  camp: { arme: it => [C.phys(it), C.flat(it), C.as(it, true), C.proj(it, true)], carquois: it => [C.flat(it), C.proj(it, true), C.as(it, true)], gants: it => [C.flat(it), C.life(it), C.res(it)],
    torse: it => [C.life(it), C.res(it), C.eva(it, true)], casque: it => [C.life(it), C.res(it)], amulette: it => [C.life(it), C.res(it), C.spirit(it, true)], anneau: it => [C.flat(it), C.life(it), C.res(it)], ceinture: it => [C.life(it), C.res(it), C.str(it, true)] },
  maps: { arme: it => [C.phys(it), C.flat(it), C.as(it), C.proj(it, true)], carquois: it => [C.flat(it), C.as(it), C.proj(it, true)], gants: it => [C.flat(it), C.life(it), C.res(it)],
    torse: it => [C.eva(it), C.life(it), C.res(it)], casque: it => [C.life(it), C.eva(it), C.res(it)], amulette: it => [C.proj(it), C.spirit(it), C.res(it, true)], anneau: it => [C.flat(it), C.res(it), C.chaos(it, true)], ceinture: it => [C.life(it), C.res(it), C.str(it, true)] },
  end: { arme: it => [C.phys(it), C.flat(it), C.as(it), C.proj(it, true)], carquois: it => [C.flat(it), C.as(it), C.proj(it)], gants: it => [C.flat(it), C.res(it), C.life(it, true)],
    torse: it => [C.eva(it), C.res(it), C.life(it, true)], casque: it => [C.es(it), C.res(it)], amulette: it => [C.proj(it), C.spirit(it), crit(it, true)], anneau: it => [C.flat(it), C.res(it), C.chaos(it, true)], ceinture: it => [C.life(it), C.str(it), C.res(it)] },
};
// sans fiche de build, ou build sans stuff : stats d'après l'arme et les sorts du perso (profil.js), jamais celles de l'arc
const byProf = (k, it) => {
  if (typeof window === 'undefined' || !window.PROFIL || (window.BUILD_CUR || 'none') !== 'none') return null;
  const P = window.OV_PROF || {}, S = window.PROFIL.STAT, martial = k === 'arme' ? P.arme && !window.PROFIL.CASTER.test(P.arme) : k === 'carquois' && window.MAINS.isW(P.off) && !window.PROFIL.CASTER.test(P.off);
  if (martial) return [C.phys(it), C.flat(it), C.as(it, true)];
  const raw = String(it.raw || '').replace(/\([-\d.]+\)/g, '').split(/\r?\n/).map(l => l.replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, '').replace(/\s*\((implicit|rune|crafted|desecrated|fractured)\)\s*$/i, '').trim());
  return window.PROFIL.want(k, P).slice(0, 4).map((x, i) => [S[x][2], raw.some(l => S[x][5].test(l)), i > 1]);
};
// une arme dans la main secondaire se juge comme une arme, pas comme un carquois
const offW = (k, it) => k === 'carquois' && it && typeof window !== 'undefined' && window.MAINS && window.MAINS.isW(it.cls);
// ce que l'arbre rend inutile (noeuds.js) sort de la liste ; vie fixée à 1 : bouclier d'énergie à la place
const DEADN = { Vie: 'life', 'Rés. chaos': 'chaos', Spirit: 'spirit', Critique: 'crit' };
const alive = (L, it) => { const N = typeof window !== 'undefined' && window.NOEUDS && (window.OV_PROF || {}).N; if (!N || !L) return L; const D = k => window.NOEUDS.isDead(N, k);
  return L.map(c => c[0] === 'Vie' && D('life') ? L.some(x => /^Bouclier/.test(x[0])) ? null : C.es(it, c[2]) : DEADN[c[0]] && D(DEADN[c[0]]) ? null : c).filter(Boolean); };
const pl = k => (it, lv) => alive(offW(k, it) && !byProf('arme', it) ? (PLAN[STG()] || PLAN.camp).arme(it, lv) : byProf(k === 'anneau' ? 'anneau1' : k, it) || (typeof window !== 'undefined' && window.GUIDE_WANT && window.GUIDE_WANT(k === 'anneau' ? 'anneau1' : k, it)) || (PLAN[STG()] || PLAN.camp)[k](it, lv), it);
const SLOTS = [
  ['arme', 'Arme', pl('arme')], ['casque', 'Casque', pl('casque')], ['carquois', 'Carquois', pl('carquois')], ['gants', 'Gants', pl('gants')], ['torse', 'Torse', pl('torse')],
  ['amulette', 'Amulette', pl('amulette')], ['anneau1', 'Anneau', pl('anneau')], ['ceinture', 'Ceinture', pl('ceinture')], ['anneau2', 'Anneau 2', pl('anneau')],
  ['bottes', 'Bottes', (it, lv) => alive((typeof window !== 'undefined' && window.GUIDE_WANT && window.GUIDE_WANT('bottes', it)) || [[`Vitesse ${STG() === 'camp' ? msTarget(lv) : 25} %`, it.ms >= (STG() === 'camp' ? msTarget(lv) : 25)], C.life(it), C.res(it)], it)],
];
const sumRes = it => it.res.fire + it.res.cold + it.res.light + it.res.chaos;

// Bonus d'attributs du plan d'arbre (niveau prévu, stat, valeur). "?" = au choix.
const TREE_ATTR = [[6,"D",10],[10,"?",5],[10,"I",5],[10,"S",5],[14,"S",5],[22,"D",5],[23,"D",5],[24,"D",5],[29,"D",5],[30,"D",5],[31,"?",5],[35,"?",5],[36,"S",5],[39,"I",5],[43,"I",5],[44,"I",5],[46,"?",5],[47,"?",5],[51,"S",5],[54,"I",5],[56,"I",5],[59,"I",5],[62,"D",10],[63,"?",5],[64,"?",5],[65,"?",5]];
const BASE = { S: 7, D: 15, I: 7 }; // Ranger
// Résistances des quêtes : [zone, type, valeur]
const QUEST_RES = [["Clearfell", "cold", 10], ["The Spires of Deshar", "light", 10], ["Jiquani's Machinarium", "fire", 10], ["Estate of the High Templar", "chaos", 5]];

const sumR = sumRes;
// Estimation des dégâts (Ice Shot, arc) : arme × vitesse × critique × bonus, pour comparer deux équipements
function dps(items, lv) {
  const w = items.arme; if (!w || !w.wdmg) return 0;
  let flat = 0, inc = 50 + 2 * (lv || 1), as = 0, critInc = 0, bonus = 100, extra = 0, plv = 0;
  for (const [k, it] of Object.entries(items)) { if (!it) continue; if (k !== 'arme') flat += it.flat; inc += it.inc; as += it.as; critInc += it.critInc; bonus += it.critBonus; extra += it.extra; plv += it.projLv; }
  const c = Math.min(1, (w.crit || 5) / 100 * (1 + critInc / 100));
  return (w.wdmg + flat) * (1 + inc / 100) * (1 + extra / 100) * (w.aps || 1.1) * (1 + as / 100) * (1 + c * bonus / 100) * (1 + 0.1 * plv);
}
function totals(items, lv, extraRes) {
  const t = { dps: dps(items, lv), life: 0, es: 0, ev: 0, ms: 0, res: { fire: 0, cold: 0, light: 0, chaos: 0 }, attr: { S: 0, D: 0, I: 0 } };
  for (const it of Object.values(items)) { if (!it) continue; t.life += it.life; t.es += it.es + (it.esg || 0); t.ev += it.evasion + (it.evg || 0); t.ms += it.ms; for (const k in t.res) t.res[k] += it.res[k]; for (const k in t.attr) t.attr[k] += it.attr[k]; }
  for (const k in t.res) t.res[k] += (extraRes || {})[k] || 0;
  return t;
}
window.ITEMS = { dps, totals, sumR, parseItem, SLOTS, TREE_ATTR, BASE, QUEST_RES, msTarget };
}
