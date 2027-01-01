// Ce que l'arbre change dans les stats utiles : immunités, vie fixée à 1, pas de mana, pas de critique…
// Lit le texte des nœuds pris (donné par le moteur de calcul) ; aucun nom de nœud n'est écrit en dur.
// Une seule source pour la note, la comparaison, « À améliorer », le marché et le craft. Chargé par l'appli et par core.js.
(() => {
  const EL = ['fire', 'cold', 'light'], TY = { fire: 'fire', cold: 'cold', lightning: 'light', chaos: 'chaos' };
  // une ligne sous condition n'est pas toujours vraie : on n'en tire rien
  const COND = /\b(if|while|when|whenever|during|unless|until|against|with|per|for|after|before)\b/i;
  const AIL = { Poison: 'poison', Bleeding: 'bleed', Ignite: 'ignite', Chill: 'chill', Freeze: 'freeze', Shock: 'shock' };
  // nodes : [{ n: nom, l: [lignes] }] → { dead: { stat: nœud }, x2: { stat: nœud }, ail: { altération: nœud }, gb }, ou null si rien ne change
  function read(nodes) {
    const dead = {}, x2 = {}, ail = {}; let gb = 0;
    for (const z of Array.isArray(nodes) ? nodes : []) for (const raw of Array.isArray(z.l) ? z.l : []) for (const l of String(raw).split('\n')) {
      const t = l.trim(); if (!t || COND.test(t)) continue; let m; const kill = k => { dead[k] = dead[k] || z.n; };
      if ((m = /^(?:You are )?Immune to (.+)$/i.exec(t))) {
        // « Immune to Chaos Damage and Bleeding » : des dégâts d'un côté, une altération de l'autre, jamais mélangés
        const P = m[1].split(/, | and /).map(x => x.trim()); let dmg = false;
        for (const x of P.reverse()) {
          const d = /^(Fire|Cold|Lightning|Chaos|Elemental)( Damage)?$/i.exec(x); if (!d) { dmg = false; if (AIL[x]) ail[AIL[x]] = ail[AIL[x]] || z.n; continue; }
          dmg = dmg || !!d[2]; if (!dmg) continue; const e = d[1].toLowerCase(); (e === 'elemental' ? EL : [TY[e]]).forEach(kill);
        }
      }
      else if (/^(?:Your )?Maximum Life is 1$/i.test(t)) { kill('life'); kill('regen'); }
      else if (/^Cannot Recover Life other than from Leech$/i.test(t)) kill('regen');
      else if (/^You have no Mana$/i.test(t)) kill('mana');
      else if (/^You have no Spirit$|^(?:You )?Cannot gain Spirit from Equipment$/i.test(t)) kill('spirit');
      else if (/^(?:You )?Never deal Critical Hits$/i.test(t)) kill('crit');
      else if (/^(?:You )?Cannot use Charms$/i.test(t)) kill('charm');
      else if ((m = /^(Fire|Cold|Lightning|Chaos) Resistance is doubled$/i.exec(t))) x2[TY[m[1].toLowerCase()]] = z.n;
      else if (/^You can wield Two-Handed Axes, Maces and Swords in one hand$/i.test(t)) gb = 1;
    }
    return Object.keys(dead).length || Object.keys(x2).length || Object.keys(ail).length || gb ? { dead, x2, ail, ...(gb ? { gb } : {}) } : null;
  }
  const isDead = (N, k) => !!(N && N.dead && N.dead[k]), why = (N, k) => (N && N.dead && N.dead[k]) || '';
  const sig = N => N ? [Object.keys(N.dead).sort(), Object.keys(N.x2).sort(), Object.keys(N.ail).sort()].join('/') : '';
  // résistances d'un calcul du moteur, avec 100 % pour un type de dégâts auquel l'arbre rend immunisé (le plafond habituel ne joue pas)
  const KEY = { fire: 'FireResist', cold: 'ColdResist', light: 'LightningResist', chaos: 'ChaosResist' };
  const res = (b, k) => isDead(b && b.N, k) ? 100 : Math.round((b && b[KEY[k]]) || 0);
  // ce qu'il reste du poids d'une ligne (texte en minuscules, nombres remplacés par #) ; why = le nœud qui la rend inutile
  function factor(N, t) {
    if (!N) return { f: 1 }; const D = k => isDead(N, k), no = k => ({ f: 0, why: N.dead[k] }), part = L => { const a = L.filter(k => !D(k)).length; return a === L.length ? { f: 1 } : { f: a / L.length, why: N.dead[L.find(D)] }; }; let m;
    if (/^(minions|allies|companions|offering)/.test(t)) return { f: 1 };
    if (/resistances?\b/.test(t) && !/enem|penetrat|exposure/.test(t)) {
      if (/all elemental|maximum elemental/.test(t)) return part(EL); if (/all (maximum )?resistances/.test(t)) return part([...EL, 'chaos']);
      const L = [...new Set([...t.matchAll(/\b(fire|cold|lightning|chaos)\b/g)].map(x => TY[x[1]]))]; if (!L.length) return { f: 1 };
      const p = part(L); return p.f === 1 && L.length === 1 && N.x2[L[0]] ? { f: 1.6 } : p;
    }
    if (/maximum life/.test(t) && D('life')) return no('life');
    if (D('regen') && /life regen|regenerate.*life|life recovery|flask life|life per enemy|recouped as life|life flask/.test(t) || D('life') && /leech.*life|life leech|as life/.test(t)) return no(D('regen') ? 'regen' : 'life');
    if (D('mana') && /maximum mana|mana regen|mana recovery|flask mana|mana per enemy|recouped as mana|leech.*mana/.test(t)) return no('mana');
    if (D('spirit') && /to spirit$|increased spirit$/.test(t)) return no('spirit');
    if (D('crit') && /critical/.test(t) && !/against you/.test(t)) return no('crit');
    if (D('charm') && /charm/.test(t)) return no('charm');
    if ((m = /(bleed|poison|ignite|chill|freeze|shock)\w* (?:duration )?on you|^(?:#% )?(?:reduced )?(bleed|poison)\w*.*on you/.exec(t)) && N.ail[m[1] || m[2]] && !/ and /.test(t)) return { f: 0, why: N.ail[m[1] || m[2]] };
    if (D('life') && /energy shield/.test(t)) return { f: 1.8 };   // la vie ne protège plus : tout repose sur le bouclier d'énergie
    return { f: 1 };
  }
  const FR = { fire: 'feu', cold: 'froid', light: 'foudre', chaos: 'chaos' };
  // en clair, pour l'appli : ce que l'arbre rend inutile, et à cause de quel nœud
  function say(N) {
    if (!N) return []; const by = {}; for (const k in N.dead) if (k !== 'regen' || !N.dead.life) (by[N.dead[k]] = by[N.dead[k]] || []).push(FR[k] ? 'résistance ' + FR[k] : { life: 'vie', regen: 'régénération de vie', mana: 'mana', spirit: 'Spirit sur les pièces', crit: 'critique', charm: 'charmes' }[k]);
    return Object.entries(by).map(([n, L]) => ({ n, L }));
  }
  const API = { read, isDead, why, sig, res, factor, say };
  if (typeof window !== 'undefined') window.NOEUDS = API; if (typeof module !== 'undefined' && module.exports) module.exports = API;
})();
