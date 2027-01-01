// Pourquoi cette note : points gagnés et perdus ligne par ligne, et quoi changer en premier (calcul dans note.js)
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const side = s => s === 'P' ? 'préfixe' : 'suffixe';
  const fixTxt = f => f.how === 'add' ? `<b>${esc(f.fr)}</b><span>à ajouter, tu as un ${side(f.s)} libre</span>` : f.how === 'up' ? `<b>${esc(f.fr)}, mais en mieux</b><span>vise T${f.tier} au lieu de T${f.r.tier || '?'}</span>` : `<b>${esc(f.fr)}</b><span>à la place de ${esc(f.r.fr)}</span>`;
  function why(r, text) {
    if (!r) { const u = /^Rarity: Unique/m.test(text || ''), j = u && window.NOTE.uniqueRolls(text); return `<div class="why"><p class="whn">${u ? `Pas de note : les lignes d'un unique n'ont pas de tier.${j == null ? '' : ` Ses valeurs sont à ${j} % de leur maximum.`} Pour savoir s'il vaut le coup, compare-le en jeu avec la touche <kbd>2</kbd>.` : /^Rarity: Normal/m.test(text || '') ? 'Objet blanc : aucune ligne à noter.' : 'Objet à identifier ou base inconnue.'}</p></div>`; }
    const row = x => x.none ? '' : `<li class="${x.free ? 'fr' : x.low ? 'lo' : ''}"><i>${x.free ? '·' : x.tier ? 'T' + x.tier : '?'}</i><span>${x.free ? `Place libre (${side(x.s)})` : `${esc(x.fr)}${x.val ? ` <em>${esc(x.val)}</em>` : ''}${x.forge ? ' <small>forgée</small>' : ''}${x.low ? ' <small>peu utile</small>' : ''}`}</span><u><s style="width:${Math.min(100, x.show / Math.max(1, x.max) * 100)}%"></s></u><b>${x.show}<small>/${Math.round(x.max)}</small></b></li>`;
    const B = r.base.max ? `<li><i>·</i><span>Base <em>${esc(r.base.name)}</em></span><u><s style="width:${r.base.pts / r.base.max * 100}%"></s></u><b>${r.base.pts}<small>/${r.base.max}</small></b></li>` : '';
    return `<div class="why"><p class="whh"><b class="${r.col}">${r.lab}</b> pour le niveau ${r.lv}, où le maximum est ${r.cap}</p>${r.off ? '<p class="whn">Ce type d\'arme ne va pas avec ton build.</p>' : ''}
      ${r.fix.length ? `<h4>${r.locked ? 'Ce qu\'il faudrait (objet corrompu, à remplacer)' : 'À changer en premier'}</h4><ol>${r.fix.map(f => `<li>${fixTxt(f)}<em>+${Math.round(f.gain)} pts</em></li>`).join('')}</ol>` : ''}
      <h4>Détail des ${r.v} points</h4><ul>${r.rows.map(row).join('')}${B}</ul><p class="whf">Runes et qualité ne comptent pas : tu peux en mettre sur n'importe quel objet.</p></div>`;
  }
  // barre de note avec le repère du maximum au niveau du perso
  const bar = r => `<div class="nbar"><i style="width:${r ? r.v : 0}%"></i>${r ? `<u style="left:${Math.min(99, r.cap)}%" title="Maximum possible au niveau ${r.lv} : ${r.cap}"></u>` : ''}</div>`;
  Object.assign(window.NOTE, { why, bar });
})();
