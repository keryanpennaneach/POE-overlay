// Pourquoi cette note : points gagnés et perdus ligne par ligne, et quoi changer en premier (calcul dans note.js)
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const side = s => s === 'P' ? 'préfixe' : 'suffixe';
  const fixTxt = f => f.how === 'add' ? `<b>${esc(f.fr)}</b><span>à ajouter sur ${side(f.s)} libre</span>` : f.how === 'up' ? `<b>${esc(f.fr)}, mais en mieux</b><span>vise T${f.tier} au lieu de T${f.r.tier || '?'}</span>` : `<b>${esc(f.fr)}</b><span>à la place de ${esc(f.r.fr)}</span>`;
  // les deux parts de la note : ce que l'objet donne maintenant, ce que ses places libres peuvent donner
  const split = r => r.pot ? `<p class="nsp"><span><i></i><b>${r.now}</b> maintenant</span><span><i class="po"></i><b>+${r.pot}</b> de potentiel</span></p>` : '';
  function why(r, text) {
    if (!r) { const u = /^Rarity: Unique/m.test(text || ''), j = u && window.NOTE.uniqueRolls(text); return `<div class="why"><p class="whn">${u ? `Pas de note : les lignes d'un unique n'ont pas de tier.${j == null ? '' : ` Ses valeurs sont à ${j} % de leur maximum.`} Pour savoir s'il vaut le coup, compare-le en jeu avec la touche <kbd>2</kbd>.` : 'Objet à identifier ou base inconnue.'}</p></div>`; }
    const row = x => x.none ? '' : `<li class="${x.free ? 'fr' + (x.show ? ' po' : '') : x.low ? 'lo' : ''}"><i>${x.free ? '·' : x.tier ? 'T' + x.tier : '?'}</i><span>${x.unk ? 'Ligne non reconnue <small>lue avec Alt</small>' : x.free ? `Place libre (${side(x.s)})${x.show ? ' <small>potentiel</small>' : ''}` : `${esc(x.fr)}${x.val ? ` <em>${esc(x.val)}</em>` : ''}${x.forge ? ' <small>forgée</small>' : ''}${x.dead ? ` <small>inutile avec ${esc(x.dead)}</small>` : x.low ? ' <small>peu utile</small>' : ''}`}</span><u><s style="width:${Math.min(100, x.show / Math.max(1, x.max) * 100)}%"></s></u><b>${x.show}<small>/${Math.round(x.max)}</small></b></li>`;
    const B = r.base.max ? `<li><i>·</i><span>Base <em>${esc(r.base.name)}</em></span><u><s style="width:${r.base.pts / r.base.max * 100}%"></s></u><b>${r.base.pts}<small>/${r.base.max}</small></b></li>` : '';
    return `<div class="why">${split(r)}<p class="whh"><b class="${r.col}">${r.lab}</b> ${r.v > r.cap ? `pour le niveau ${r.lv}, surtout pour ce qu'il peut devenir` : `pour le niveau ${r.lv}, où le maximum est ${r.cap}`}</p>${r.off ? '<p class="whn">Ce type d\'arme ne va pas avec ton build.</p>' : ''}
      ${r.fix.length ? `<h4>${r.locked ? 'Ce qu\'il faudrait (objet corrompu, à remplacer)' : `À changer en premier${r.pot ? ' <small>(points gagnés maintenant)</small>' : ''}`}</h4><ol>${r.fix.map(f => `<li>${fixTxt(f)}<em>+${Math.round(f.gain)} pts</em></li>`).join('')}</ol>` : ''}
      <h4>Détail des ${r.v} points${r.pot ? ` : ${r.now} maintenant, ${r.pot} de potentiel` : ''}</h4><ul>${r.rows.map(row).join('')}${B}</ul>${r.rows.some(x => x.free && !x.none && !x.unk) ? `<p class="whf">${r.locked ? 'Une place libre ne vaut rien ici : cet objet ne se crafte plus.' : 'Une place libre vaut plus sur une bonne base, un objet de haut niveau et avec de bonnes lignes déjà là.'}</p>` : ''}<p class="whf">Runes et qualité ne comptent pas : tu peux en mettre sur n'importe quel objet.</p></div>`;
  }
  // barre de note avec le repère du maximum au niveau du perso
  const bar = r => `<div class="nbar"><i style="width:${r ? r.now : 0}%"></i>${r && r.pot ? `<i class="po" style="left:${r.now}%;width:${r.pot}%" title="Potentiel : ${r.pot}"></i>` : ''}${r ? `<u style="left:${Math.min(99, r.cap)}%" title="Maximum possible au niveau ${r.lv} : ${r.cap}"></u>` : ''}</div>`;
  Object.assign(window.NOTE, { why, bar, split });
})();
