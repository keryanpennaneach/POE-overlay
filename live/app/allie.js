// Quand ce n'est pas toi qui tapes : Squire (Knight), sbires, compagnons.
// Squire : ses objets et ses compétences sont rangés à part (s.squire), le moteur calcule ses dégâts avec ton arbre et ton stuff.
// Ce que le moteur ne sait pas calculer est écrit sur la page, pas inventé.
(() => {
  const NODE = 'AscendancyDuelist2Notable1', STURDY = 'duelist_minions11', PRE = 'Squire : ';
  const SL = [['arme', 'Arme de mêlée'], ['carquois', 'Bouclier ou 2e arme'], ['casque', 'Casque'], ['torse', 'Torse'], ['gants', 'Gants'], ['bottes', 'Bottes']];
  const OFPOB = { arme: 'Weapon 1', carquois: 'Weapon 2', casque: 'Helmet', torse: 'Body Armour', gants: 'Gloves', bottes: 'Boots' };
  const CLS = /^(Quarterstaves|Spears|Flails|Daggers|Claws|(One|Two) Hand (Maces|Swords|Axes)|Shields|Bucklers|Helmets|Body Armours|Gloves|Boots)$/;
  const clsOf = t => ((/^Item Class: (.+)$/m.exec(t || '') || [])[1] || '').trim(), esc = x => String(x == null ? '' : x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const T = n => ((window.GEMTAGS || {}).g || {})[n], melee = n => { const g = T(n); return !!g && g[0] === 'a' && /M/.test(g[2]); };
  // compétences qu'il peut prendre : attaques de mêlée, warcries, marks
  const canUse = n => melee(n) || /\b(Cry|Mark)\b/.test(n);
  // état du Squire : pris dans l'arbre, équipé, et qui tape (choix de la personne, sinon automatique)
  function st(s) {
    const Q = (s && s.squire) || {}, P = (s && s.passives) || [], taken = P.includes(NODE), items = Q.items || {}, SU = (s && s.setup) || {}, sk = Object.keys(Q.sk || {}).filter(n => SU[n] && Q.sk[n]), hit = sk.filter(melee);
    const ready = taken && !!items.arme && !!hit.length, show = taken || Object.keys(items).length > 0 || /^Knight$/.test((s && s.charClass) || '');
    return { taken, items, sk, hit, ready, show, mode: Q.mode || '', on: ready && Q.mode !== 'perso', sturdy: P.includes(STURDY), miss: !taken ? [] : [items.arme ? '' : 'son arme', hit.length ? '' : 'sa compétence d\'attaque'].filter(Boolean) };
  }
  const can = (s, t) => CLS.test(clsOf(t)) && st(s).show, name = n => PRE + n, bare = n => String(n || '').replace(PRE, '');
  // ce qu'on envoie au moteur. gem(n) → { l, p, sup, real, at, lv } : même lecture que tes sorts
  function forPob(s, lv, gem, gemMax) {
    const A = st(s); if (!A.taken || !(A.items.arme || A.sk.length)) return null;
    const own = Object.keys(s.gems || {}).find(n => /^Summon Squire$/.test(n)), G = own ? gem(own) : null, sk = A.sk.map(n => ({ n, ...gem(n) }));
    const items = {}; for (const k in A.items) if (OFPOB[k]) items[OFPOB[k]] = A.items[k];
    return { req: { gem: G ? G.l : gemMax(lv), q: G ? G.q || 0 : 0, items, skills: sk.map(k => [`${k.n} ${k.l}/0  1`, ...k.sup.map(x => `${x} 1/0  1`)].join('\n')) }, sk: sk.map(k => ({ ...k, n: name(k.n) })), est: !G };
  }
  // ---- page Équipement > Squire ----
  function page(s, lv, h) {
    const A = st(s), P = s.pob || {}, R = P.squire, I = window.ITEMS, li = s.lastItem, nf = v => v >= 100 ? Math.round(v).toLocaleString('fr-FR') : (+v || 0).toFixed(1).replace('.', ','), last = li && CLS.test(clsOf(li.text)) ? li : null;
    const who = `<nav class="eqtabs sqw">${[['', 'Automatique'], ['perso', 'Ton perso'], ['squire', 'Ton Squire']].map(([k, n]) => `<button data-sqm="${k}" class="${A.mode === k ? 'on' : ''}">${n}</button>`).join('')}</nav>`;
    const now = !A.taken ? 'Esteemed Mentor n\'est pas encore pris dans ton arbre : c\'est ton perso qui tape, et tout est calculé sur lui.' : A.on ? 'C\'est ton Squire qui tape : gains, comparaison et recherches sont calculés sur lui.' : A.mode === 'perso' ? 'Tu as choisi ton perso : tout est calculé sur lui.' : `C'est encore ton perso qui est calculé. Il manque au Squire ${A.miss.join(' et ')}.`;
    const top = `<section class="sqc"><h3>Qui fait les dégâts ?</h3>${who}<p>${esc(now)}</p></section>`;
    const put = last && !Object.values(A.items).includes(last.text) ? `<div class="sqlast"><span>Dernier objet lu : <b>${esc(I.parseItem(last.text).name)}</b></span><button class="dfix" data-sqa="wear1">Donner au Squire</button>${A.items.arme && !/^(Two Hand|Quarterstaves)/.test(clsOf(A.items.arme)) && /^(One Hand|Spears|Flails|Daggers|Claws)/.test(clsOf(last.text)) ? '<button class="ghost" data-sqa="wear2">En 2e arme</button>' : ''}</div>` : '<p class="bnote">En jeu, survole un objet de ton Squire (panneau des compétences) et appuie sur <kbd>2</kbd>, puis reviens ici pour le lui donner.</p>';
    const gear = SL.map(([k, l]) => { const t = A.items[k], it = t && I.parseItem(t), sc = t ? h.score(t, { ...s, noteCode: 'AmP' }) : null, two = k === 'carquois' && /^(Two Hand|Quarterstaves)/.test(clsOf(A.items.arme)); return two && !t ? '' : `<div class="sqr"><span>${l}</span><b>${esc(it ? it.name : 'Vide')}</b><em>${sc ? sc.v + '/100' : ''}</em>${t ? `<button class="x" data-sqd="${k}" title="Retirer">✕</button>` : ''}${s.viewing || !A.taken ? '' : h.mk('sq_' + k)}</div>`; }).join('');
    const SU = Object.keys(s.setup || {}).filter(n => canUse(n) || A.sk.includes(n)), cur = (R && R.skills) || [];
    const sk = SU.map(n => { const on = A.sk.includes(n), d = cur.find(x => bare(x.n) === n); return `<button class="sqs ${on ? 'on' : ''}" data-sqk="${esc(n)}"><i></i><b>${esc(n)}</b>${on && d && d.dps > 0 ? `<em>${nf(d.dps)} dégâts/s</em>` : on && d && melee(n) ? '<em>pas calculé par le moteur</em>' : ''}</button>`; }).join('') || '<p class="bnote">Lis d\'abord ses compétences : survole-les en jeu et appuie sur <kbd>1</kbd>, puis leurs supports.</p>';
    const at = R && R.attr ? `<p>Ses attributs : ${Math.round(R.attr.Str)} Force, ${Math.round(R.attr.Dex)} Dextérité, ${Math.round(R.attr.Int)} Intelligence${A.sturdy ? ' (ta Force comprise, grâce à Sturdy Ally)' : '. Ta Force ne compte pas pour lui tant que Sturdy Ally n\'est pas pris'}.</p>` : '';
    const lost = (P.allyLost || []).length ? `<p class="miss">Pas reconnu par le moteur : ${esc(P.allyLost.join(', '))}.</p>` : '';
    const how = `<section class="sqc"><h3>Comment c'est calculé</h3>${at}${lost}<p><b>Compté :</b> son arme et ses objets, ses compétences et leurs supports, son niveau (le tien moins un), ses attributs, tes lignes « Companions » et « Minions », +20 % par compétence différente.</p><p><b>Pas compté :</b> sa survie, le temps où il ne tape pas, et tes bonus qui dépendent du combat. Sa précision est supposée parfaite. Le chiffre sert à comparer deux objets, pas à prévoir ses dégâts exacts en jeu.</p>${P.sqEst ? '<p>Niveau de Summon Squire supposé d\'après ton niveau : survole la compétence et appuie sur <kbd>1</kbd> pour le vrai.</p>' : ''}</section>`;
    return `<div class="sqp"><div>${top}<section class="sqc"><h3>Son équipement</h3>${put}${gear}</section></div><div><section class="sqc"><h3>Ses compétences</h3><p class="bnote">Coche celles que tu lui as données.</p><div class="sqk">${sk}</div></section>${how}</div></div>`;
  }
  const API = { st, can, name, bare, forPob, page, canUse, PRE, SL };
  if (typeof window !== 'undefined') {
    window.ALLY = API;
    document.addEventListener('click', e => { const q = (k, f) => { const b = e.target.closest('[data-' + k + ']'); if (b && window.ov && window.ov.squire) { f(b.dataset[k]); return true; } return false; }; q('sqm', v => window.ov.squire('mode', v)) || q('sqa', v => window.ov.squire(v)) || q('sqd', v => window.ov.squire('drop', v)) || q('sqk', v => window.ov.squire('sk', v)); });
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})();
