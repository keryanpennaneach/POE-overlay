// Plan des currencies de la page Craft : mêmes places que l'onglet Currency du coffre, l'objet en cours au milieu.
// La prochaine à utiliser est mise en avant, celles des étapes suivantes un peu moins, le reste est grisé. Aucune quantité : l'overlay ne lit pas le coffre.
(function () {
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const three = n => [n, 'Greater ' + n, 'Perfect ' + n];
  // colonnes : gauche, centre haut, droite ; null = case vide
  const LEFT = [three('Orb of Transmutation'), three('Orb of Augmentation'), three('Regal Orb'), three('Exalted Orb'), three('Chaos Orb')];
  const TOP = [['Orb of Alchemy', 'Vaal Orb', 'Orb of Annulment'], ['Orb of Chance', 'Fracturing Orb', 'Divine Orb'], ['Mirror of Kalandra', "Hinekora's Lock"]];
  const BOTTOM = ['Transmutation Shard', 'Regal Shard', 'Chance Shard', "Artificer's Shard"];
  const RIGHT = [["Lesser Jeweller's Orb", "Greater Jeweller's Orb", "Perfect Jeweller's Orb"], [null, null, "Artificer's Orb"], ["Arcanist's Etcher", "Armourer's Scrap", "Blacksmith's Whetstone"], [null, "Glassblower's Bauble", "Gemcutter's Prism"], [null, null, 'Scroll of Wisdom']];
  const TAB = new Set([...LEFT, ...TOP, BOTTOM, ...RIGHT].flat().filter(Boolean));
  const FX = [[/Orb of Transmutation/, 'Objet blanc en bleu, avec 1 ligne.'], [/Orb of Augmentation/, 'Ajoute une 2e ligne à un objet bleu.'], [/Regal Orb/, 'Objet bleu en rare, avec 1 ligne de plus.'], [/Exalted Orb/, 'Ajoute 1 ligne à un objet rare.'], [/Chaos Orb/, 'Enlève 1 ligne au hasard d\'un rare et en met une autre.'],
    [/Orb of Alchemy/, 'Passe en rare avec 4 lignes neuves. Les anciennes sont perdues.'], [/Vaal Orb/, 'Corrompt : résultat au hasard, puis plus aucun craft possible.'], [/Orb of Annulment/, 'Enlève 1 ligne au hasard.'], [/Orb of Chance/, 'Tente d\'en faire un unique. L\'objet peut être détruit.'], [/Fracturing Orb/, 'Fixe pour toujours 1 ligne au hasard d\'un rare qui en a au moins 4.'], [/Divine Orb/, 'Relance les valeurs des lignes, sans les changer.'], [/Mirror of/, 'Crée une copie de l\'objet.'], [/Hinekora/, 'Montre le résultat de la prochaine currency avant de l\'utiliser.'],
    [/Shard$/, '10 éclats donnent 1 orbe.'], [/Jeweller/, 'Ajoute des places de support à une gemme.'], [/Artificer's Orb/, 'Ajoute un emplacement de rune à l\'objet.'], [/Etcher/, 'Ajoute de la qualité à une arme de lanceur de sorts.'], [/Scrap/, 'Ajoute de la qualité à une armure.'], [/Whetstone/, 'Ajoute de la qualité à une arme.'], [/Bauble/, 'Ajoute de la qualité à une fiole.'], [/Prism/, 'Ajoute de la qualité à une gemme.'], [/Wisdom/, 'Identifie un objet.'],
    [/Essence/, 'Passe un objet bleu en rare avec une ligne garantie.'], [/Omen of Sin/, 'Garde-le dans ton inventaire : la prochaine Exalted ajoute un préfixe.'], [/Omen of Dex/, 'Garde-le dans ton inventaire : la prochaine Exalted ajoute un suffixe.'], [/Collarbone|Jawbone|Rib$/, 'Ajoute une ligne désacralisée, à choisir parmi 3 au Puits des âmes.'], [/Iron$|Hide$|Gold$/, 'Marque une ligne inutile, puis reforge chez Varric pour la remplacer.']];
  const fx = n => (/^(Greater|Perfect) /.test(n) && /Orb of (Trans|Aug)|Regal|Exalted|Chaos/.test(n) ? 'Écarte les petits tiers. ' : '') + ((FX.find(f => f[0].test(n)) || [])[1] || '');
  const nf = v => v >= 10 ? Math.round(v).toLocaleString('fr-FR') : String(v >= 1 ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100 || 'moins de 0,01').replace('.', ',');
  // show : étapes de la façon choisie ; item : carte de l'objet déjà mise en forme
  function html(s, show, item, next) {
    const P = s.craftCur || {}, at = {}; (show || []).forEach((t, i) => { for (const n of [t.c, t.omen]) if (n) (at[n] = at[n] || []).push(i + 1); });
    const cell = (n, big) => { if (!n) return '<span class="bs none"></span>'; const a = at[n], st = a ? a[0] === 1 ? 'now' : 'later' : 'off', p = P[n.toLowerCase()], C = window.CURI && window.CURI.has(n);
      return `<span class="bs ${st}${big ? ' wide' : ''}" tabindex="0" aria-label="${esc(n)}" data-sn="${esc(n)}">${C ? window.CURI.html(n) : ''}${a ? `<i class="bn">${a.join(' · ')}</i>` : ''}${big ? `<span class="bw">${esc(n)}</span>` : ''}<span class="bt"><b>${esc(n)}</b><span>${esc(fx(n))}</span>${p != null ? `<em>Environ ${nf(p)} ex</em>` : ''}${a ? `<u>${a[0] === 1 ? 'À utiliser maintenant' : `Étape ${a.join(' et ')}`}</u>` : ''}</span></span>`; };
    const rows = (R, c) => `<div class="bcol ${c}">${R.map(r => `<div class="br">${r.map(n => cell(n)).join('')}</div>`).join('')}</div>`;
    const ext = Object.keys(at).filter(n => !TAB.has(n));
    return `<div class="cboard"><div class="bgrid">${rows(LEFT, 'bl')}<div class="bmid">${TOP.map(r => `<div class="br">${r.map(n => cell(n)).join('')}</div>`).join('')}<div class="bitem">${item}</div><div class="br">${BOTTOM.map(n => cell(n)).join('')}</div></div>${rows(RIGHT, 'bright')}</div>
      ${ext.length ? `<div class="bext"><h4>À prendre dans tes autres onglets</h4><div>${ext.map(n => cell(n, true)).join('')}</div></div>` : ''}${next}</div>`;
  }
  window.CRAFTB = { html };
})();
