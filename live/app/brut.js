// Stats brutes d'un objet : ses lignes, sa base, son implicite et sa forge. Ni qualité, ni ce que donnent les sockets.
// Utilisé partout où deux objets sont comparés : comparaison, « À améliorer », prix et recherches au marché.
(() => {
  const plain = l => l.replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, '').replace(/\s*\((implicit|rune|enchant|crafted|desecrated|fractured|augmented)\)\s*$/i, '').trim();
  const RUNE = /\(rune\)\s*$/i, QUAL = /^Quality(?: \([^)]*\))?: \+?(\d+)%/m;
  const quality = t => +((QUAL.exec(t || '') || [])[1] || 0);
  const ELS = 'Physical|Fire|Cold|Lightning|Chaos';
  function raw(text) {
    text = String(text || ''); const L = text.split(/\r?\n/), runes = L.filter(l => RUNE.test(l)).map(plain), q = quality(text); if (!runes.length && !q) return text;
    const all = L.filter(l => !/^\{/.test(l)).map(plain), inc = (S, re) => S.reduce((a, l) => { const m = /^([\d.]+)% increased (.+)$/.exec(l); return a + (m && re.test(m[2]) ? +m[1] : 0); }, 0);
    const wp = /^Attacks per Second:/m.test(text), Q = 1 + q / 100, flat = {}; if (wp) for (const l of runes) { const m = new RegExp('^Adds ([\\d.]+) to ([\\d.]+) (' + ELS + ') Damage$', 'i').exec(l); if (m) { const f = flat[m[3]] = flat[m[3]] || [0, 0]; f[0] += +m[1]; f[1] += +m[2]; } }
    const shrink = re => { const a = inc(all, re), r = inc(runes, re); return [(100 + a) / 100, (100 + a - r) / 100]; }, one = (v, d) => d ? v.toFixed(d) : String(Math.max(0, Math.round(v)));
    const DEF = { Armour: /\bArmour\b/, 'Evasion Rating': /\bEvasion\b/, 'Energy Shield': /\bEnergy Shield\b/ };
    return L.filter(l => !RUNE.test(l) && !/^Quality(?: \([^)]*\))?:/.test(l)).map(l => {
      let m;
      if (wp && (m = new RegExp('^(' + ELS + ') Damage: (\\d[\\d,]*)-(\\d[\\d,]*)').exec(l))) { const ph = m[1] === 'Physical', [a, b] = ph ? shrink(/^Physical Damage$/i) : [1, 1], q1 = ph ? Q : 1, f = flat[m[1]] || [0, 0], c = (v, x) => one((+v.replace(/,/g, '') / a / q1 - x) * b); return +c(m[3], f[1]) ? `${m[1]} Damage: ${c(m[2], f[0])}-${c(m[3], f[1])}` : ''; }
      // plusieurs éléments : une seule ligne, « Elemental Damage: 27-36 (fire), 9-13 (cold) »
      if (wp && (m = /^Elemental Damage: (.+)$/.exec(l))) {
        const P = m[1].split(/,\s+/).map(x => { const z = /^(\d[\d,]*)-(\d[\d,]*)(?:\s*\((\w+)\))?/.exec(x); if (!z) return x; const k = Object.keys(flat).find(e => e.toLowerCase() === (z[3] || '').toLowerCase()), f = flat[k] || [0, 0], lo = Math.max(0, z[1].replace(/,/g, '') - f[0]), hi = z[2].replace(/,/g, '') - f[1]; return hi > 0.5 ? `${Math.round(lo)}-${Math.round(hi)}${z[3] ? ` (${z[3]})` : ''}` : ''; }).filter(Boolean);
        return P.length ? 'Elemental Damage: ' + P.join(', ') : '';
      }
      if (wp && (m = /^Attacks per Second: ([\d.]+)/.exec(l))) { const [a, b] = shrink(/^Attack Speed$/i); return 'Attacks per Second: ' + one(+m[1] / a * b, 2); }
      if (wp && (m = /^Critical Hit Chance: ([\d.]+)%/.exec(l))) { const [a, b] = shrink(/^Critical Hit Chance$/i); return 'Critical Hit Chance: ' + one(+m[1] / a * b, 2) + '%'; }
      if (!wp && (m = /^(Armour|Evasion Rating|Energy Shield): ([\d,]+)/.exec(l))) { const [a, b] = shrink(DEF[m[1]]), f = runes.reduce((s, r) => { const z = /^\+([\d.]+) to (?:maximum )?(.+)$/.exec(r); return s + (z && DEF[m[1]].test(z[2]) ? +z[1] : 0); }, 0); return `${m[1]}: ${one((+m[2].replace(/,/g, '') / a / Q - f) * b)}`; }
      return l;
    }).filter((l, i, A) => l !== '' || L.includes('')).join('\n');
  }
  const API = { raw, quality };
  if (typeof window !== 'undefined') window.BRUT = API; if (typeof module !== 'undefined' && module.exports) module.exports = API;
})();
