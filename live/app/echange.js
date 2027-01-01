// Remplacer une pièce : ce que le perso perd avec l'ancienne, et ce que la nouvelle doit donner pour que rien ne tombe.
// Une seule règle pour « À améliorer », la recherche au marché, l'achat malin et la comparaison. Chargé par l'appli et par core.js.
(() => {
  const ND = typeof window !== 'undefined' ? window.NOEUDS : require('./noeuds.js'), MN = typeof window !== 'undefined' ? window.MAINS : require('./mains.js');   // l'arbre, les deux sets d'armes
  const CAP = 75, EL = ['fire', 'cold', 'light'], ALL = [...EL, 'chaos', 'S', 'D', 'I'];
  const POB = { fire: 'FireResist', cold: 'ColdResist', light: 'LightningResist', chaos: 'ChaosResist', S: 'Str', D: 'Dex', I: 'Int', life: 'Life', spirit: 'Spirit' };
  const FR = { fire: 'Feu', cold: 'Froid', light: 'Foudre', chaos: 'Chaos', S: 'Force', D: 'Dextérité', I: 'Intelligence', life: 'Vie', spirit: 'Spirit', ms: 'Vitesse' };
  const SITE = { fire: 'pseudo|#% total to fire resistance', cold: 'pseudo|#% total to cold resistance', light: 'pseudo|#% total to lightning resistance', chaos: 'pseudo|#% total to chaos resistance', S: 'pseudo|# total to strength', D: 'pseudo|# total to dexterity', I: 'pseudo|# total to intelligence', life: 'pseudo|# total maximum life', spirit: 'explicit|# to spirit' };
  const WORD = { Fire: 'fire', Cold: 'cold', Lightning: 'light', Chaos: 'chaos', Strength: 'S', Dexterity: 'D', Intelligence: 'I' };
  const isRes = k => EL.includes(k) || k === 'chaos', isAttr = k => 'SDI'.includes(k), r0 = v => Math.round(v), unit = k => isRes(k) || k === 'ms' ? ' %' : '';
  // tout ce que donne une pièce, runes et implicites compris
  function gives(text) {
    const o = { fire: 0, cold: 0, light: 0, chaos: 0, S: 0, D: 0, I: 0, life: 0, spirit: 0, ms: 0 };
    for (const raw of String(text || '').split(/\r?\n/)) {
      if (/^\s*\{/.test(raw)) continue;
      const l = raw.trim().replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, '').replace(/\s*\((implicit|rune|enchant|crafted|desecrated|fractured|augmented)\)\s*$/i, ''); let m;
      if ((m = /^([+-]?[\d.]+)% to (.+?) Resistances?$/i.exec(l))) { if (/maximum/i.test(m[2])) continue; for (const k of /^all Elemental$/i.test(m[2]) ? EL : /^all$/i.test(m[2]) ? [...EL, 'chaos'] : m[2].split(/ and |, /).map(w => WORD[w])) if (k) o[k] += +m[1]; }
      else if ((m = /^([+-]?[\d.]+) to (.+)$/.exec(l))) { const w = m[2]; if (/^all Attributes$/i.test(w)) for (const k of 'SDI') o[k] += +m[1]; else if (/^maximum Life$/i.test(w)) o.life += +m[1]; else if (/^Spirit$/i.test(w)) o.spirit += +m[1]; else if (w.split(' and ').every(x => isAttr(WORD[x] || 'x'))) for (const x of w.split(' and ')) o[WORD[x]] += +m[1]; }
      else if ((m = /^([\d.]+)% (increased|reduced) Movement Speed$/i.exec(l))) o.ms += m[2] === 'reduced' ? -m[1] : +m[1];
    }
    return o;
  }
  // attributs demandés pour porter une pièce
  function needs(text) { const o = { S: 0, D: 0, I: 0 }, l = (/^Requires:? (.+)$/m.exec(text || '') || [])[1] || ''; for (const m of l.matchAll(/(\d+)(?:\s*\([^)]*\))? (Str|Dex|Int)/g)) o[m[2][0]] = +m[1]; for (const m of String(text || '').matchAll(/^(Str|Dex|Int)\w*: (\d+)/gm)) o[m[1][0]] = Math.max(o[m[1][0]], +m[2]); return o; }
  // plan(emplacement, pièces portées, calcul du moteur) ; null tant que le perso n'est pas calculé
  // before / after : totaux avec la pièce, puis sans ; keep : minimums à demander, le plus important en premier
  function plan(slot, items, base) {
    if (!base || base.FireResist == null || base.Dex == null) return null;
    const G = gives((items || {})[slot]), own = needs((items || {})[slot]), before = {}, after = {}, need = {}, keep = [], N = base.N, off = k => ND.isDead(N, k);
    // une stat que l'arbre rend inutile ne compte plus : ni à garder, ni à chercher
    for (const k of [...EL, 'chaos', 'life', 'spirit']) if (off(k)) G[k] = 0;
    // arme de l'autre set : les totaux du moteur sont ceux du set calculé, on remplace ses armes par celles de ce set
    const st = MN.hand(slot) ? MN.setOf(slot) : base.WS || 1, W = MN.worn(items, st), sw = k => { if (!MN.hand(slot) || st === (base.WS || 1)) return 0; const g = n => ['arme', 'carquois'].reduce((a, h) => a + (gives((items || {})[MN.inSet(h, n)])[k] || 0), 0); return g(st) - g(base.WS || 1); };
    for (const k of [...ALL, 'life', 'spirit']) { before[k] = off(k) && (EL.includes(k) || k === 'chaos') ? 100 : r0((base[POB[k]] || 0) + sw(k)); after[k] = before[k] - r0(G[k]); }
    // au plafond, le moteur affiche 75 même s'il y a plus : on recompte ce que donnent les pièces pour ne pas réclamer de trop
    for (const k of EL) if (before[k] >= CAP && !off(k)) { const sum = Object.values(W).reduce((a, t) => a + gives(t)[k], 0) - 60; if (sum > before[k]) after[k] = r0(sum - G[k]); }
    for (const k of 'SDI') {   // ce que les gemmes et les autres pièces exigent ; la pièce qui part ne compte plus
      const eng = base['Req' + POB[k]] || 0, oth = Math.max(0, ...Object.entries(items || {}).filter(([s]) => s !== slot).map(([, t]) => needs(t)[k]));
      need[k] = Math.max(oth, eng > own[k] ? eng : 0);
      // le perso porte déjà tout ça : s'il semble lui manquer un attribut, c'est un passif au choix que le journal ne dit pas
      const lack = Math.max(need[k], own[k]) - before[k]; if (lack > 0) { before[k] += lack; after[k] += lack; }
      const miss = Math.min(r0(G[k]), need[k] - after[k]); if (miss > 0) keep.push({ k, min: miss });
    }
    if (G.spirit > 0) keep.push({ k: 'spirit', min: r0(G.spirit) });
    for (const k of EL.filter(k => G[k] > 0).sort((a, b) => after[a] - after[b])) { const m = Math.min(r0(G[k]), CAP - after[k]); if (m > 0) keep.push({ k, min: m }); }
    if (G.chaos > 0 && after.chaos < CAP) keep.push({ k: 'chaos', min: Math.min(r0(G.chaos), CAP - after.chaos) });
    const low = EL.slice().sort((a, b) => after[a] - after[b]);
    return { slot, G, N, before, after, need, keep, low: after[low[0]] < CAP ? low[0] : null, gap: Object.fromEntries(EL.map(k => [k, Math.max(0, CAP - after[k])])), life: r0(G.life) };
  }
  // vraie comparaison : totaux avant → après. grave = à signaler (résistance qui tombe, attribut qui ne suffit plus, Spirit perdu)
  function diff(b, n) {
    const L = []; if (!b || !n || b.FireResist == null) return L;
    for (const k of [...EL, 'chaos']) { if (ND.isDead(b.N, k) && ND.isDead(n.N, k)) continue; const x = r0(b[POB[k]] || 0), y = r0(n[POB[k]] || 0); if (x !== y) L.push({ k, from: x, to: y, bad: y < x && y < (k === 'chaos' ? 0 : 60) && (x - y >= 8 || (y < 0 && x >= 0)) }); }
    for (const k of 'SDI') { const x = r0(b[POB[k]] || 0), y = r0(n[POB[k]] || 0), q = n['Req' + POB[k]] || 0, q0 = b['Req' + POB[k]] || 0; if (x !== y || q - y > Math.max(0, q0 - x)) L.push({ k, from: x, to: y, miss: Math.max(0, q - y - Math.max(0, q0 - x)), bad: q - y > Math.max(0, q0 - x) }); }
    if (b.Spirit != null && n.Spirit != null && !ND.isDead(n.N, 'spirit') && r0(b.Spirit) !== r0(n.Spirit)) L.push({ k: 'spirit', from: r0(b.Spirit), to: r0(n.Spirit), bad: n.Spirit < b.Spirit });
    return L;
  }
  const say = x => `${FR[x.k]} ${x.from} → ${x.to}${x.bad ? ' ⚠' : ''}`;
  const keepTxt = K => K.map(x => `${FR[x.k]} ${x.min}${unit(x.k)}`).join(', ');
  const API = { gives, needs, plan, diff, say, keepTxt, FR, SITE, POB, EL, CAP, isRes, isAttr };
  if (typeof window !== 'undefined') window.ECH = API; if (typeof module !== 'undefined' && module.exports) module.exports = API;
})();
