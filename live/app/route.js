// Conseils de la feuille de route, rangés au moment où ils servent.
// [clé, acte, avant l'étape n° (ordre de CAMPAIGN.RUN), niveau, titre, détail]
// Sources : guide de leveling Fubgun 1.0 (Mobalytics) pour l'arc, le craft, les flasks, les runes, le gamble ; route ConquestCapped 1.0 pour les bottes et les lieux.
(() => {
  const arc = [
    ['arme5', 1, 4, 5, 'Améliore l\'arc trouvé', 'Transmutation puis Augmentation. Garde tes Regal et Exalted pour le niv. 16'],
    ['arme11', 1, 9, 11, 'Nouvel arc : Warden Bow', 'chez les marchands, avant l\'Executioner'],
    ['arme16', 2, 1, 16, 'Crafte ton arc : Recurve Bow', 'Bon préfixe de dégâts (% physique ou élémentaire plat), Regal ou Essence, puis 3 Exalted. Il dure jusqu\'au niv. 33'],
    ['rune16', 2, 1, 16, 'Runes et qualité sur cet arc', 'runes de dégâts + Blacksmith\'s Whetstone'],
    ['arme33', 3, 3, 33, 'Crafte un nouvel arc : Dualstring ou Cultist Bow', 'Niveau d\'objet 33 minimum (touche Alt). Même craft, puis tes runes'],
    ['arme46', 4, 0, 46, 'Crafte un nouvel arc : Artillery Bow', 'Niveau d\'objet 46 minimum (touche Alt). Même craft, puis tes runes'],
  ];
  const libre = [
    ['arme5', 1, 4, 5, 'Améliore l\'arme trouvée', 'Transmutation puis Augmentation. Garde tes Regal et Exalted pour le niv. 16'],
    ['arme11', 1, 9, 11, 'Nouvelle arme', 'chez les marchands, avant l\'Executioner'],
    ['arme16', 2, 1, 16, 'Crafte ton arme', 'Bon préfixe de dégâts, Regal ou Essence, puis 3 Exalted'],
    ['rune16', 2, 1, 16, 'Runes et qualité sur cette arme', ''],
    ['arme33', 3, 3, 33, 'Crafte une nouvelle arme', 'Niveau d\'objet 33 minimum (touche Alt)'],
    ['arme46', 4, 0, 46, 'Crafte une nouvelle arme', 'Niveau d\'objet 46 minimum (touche Alt)'],
  ];
  const commun = [
    ['bottes10', 1, 1, 1, 'Bottes 10 % de vitesse', 'butin ou boutique de Renly'],
    ['flask4', 1, 2, 4, 'Flasks Medium vie et mana', ''],
    ['flask10', 1, 9, 10, 'Flasks Greater vie et mana', 'sur la vie, cherche la récupération instantanée'],
    ['whet', 1, 10, 12, 'Recycle tes armes avec qualité', 'donne des Blacksmith\'s Whetstones pour ta prochaine arme'],
    ['bottes15', 2, 1, 16, 'Bottes 15 %, flasks Grand', ''],
    ['flask23', 2, 6, 23, 'Flasks Giant vie et mana', ''],
    ['orbe28', 2, 13, 28, 'Artificer\'s Orb à Deshar', 'squelette sur le mur extérieur, près de l\'entrée'],
    ['bottes20', 3, 1, 30, 'Bottes 20 %, flasks Colossal', ''],
    ['gamble', 3, 10, 36, 'Vends tes rares, puis gamble', 'bon moment pour remplacer tes pièces faibles'],
    ['flask40', 3, 12, 40, 'Flasks Gargantuan vie et mana', ''],
    ['bottes25', 4, 0, 46, 'Bottes 25 % de vitesse', 'aussi chez Marius (Arastas) et Ruhaki (Ngakanu)'],
    ['flask50', 4, 5, 50, 'Flasks Transcendent vie et mana', ''],
    ['flask60', 6, 0, 60, 'Flasks Ultimate vie et mana', ''],
  ];
  window.TIPS = { iceshot: [...commun, ...arc], none: [...commun, ...libre] };
  // changements de sorts du build : niveau → [acte, avant l'étape n°]
  window.SWAPAT = { 15: [2, 1], 22: [2, 6], 31: [3, 1], 42: [3, 13] };
})();
