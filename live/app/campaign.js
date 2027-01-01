// Campagne PoE 2 1.0 : zones dans l'ordre, boss et récompenses permanentes.
// r = [type, texte]. Types : pts (points de passif), spirit, res, life, mana, choix, asc (ascendance), charm.
// Source : liste "don't-miss" et zones de metabot.gg (leveling 1.0).
const ACTS = [
 { n: 1, town: "Clearfell Encampment", lv: "1-15", zones: [
  { z: "The Riverbank", b: "The Bloated Miller", note: "Pas de waypoint." },
  { z: "Clearfell", b: "Beira of the Rotten Pack", r: [["res", "+10 % résistance au froid : tue Beira (vers le milieu de la zone)"]] },
  { z: "Mud Burrow", b: "The Devourer (optionnel, loot seulement)" },
  { z: "The Grelwood", b: "The Brambleghast" },
  { z: "The Red Vale", b: "The Rust King", note: "Coffres Refined Arms : nouvelle base d'arme vers le niveau 5." },
  { z: "The Grim Tangle", b: "The Rotten Druid", note: "Tu peux invoquer Una ici après avoir libéré le Hooded One." },
  { z: "Cemetery of the Eternals", b: "Lachlann of Endless Lament" },
  { z: "Mausoleum of the Praetor", b: "Draven, the Eternal Praetor", note: "Fais le Mausolée AVANT la Tomb of the Consort (meilleur niveau d'objets)." },
  { z: "Tomb of the Consort", b: "Asinia, the Praetor's Consort" },
  { z: "Hunting Grounds", b: "The Crowbell", r: [["pts", "+2 points de passif : tue The Crowbell (derrière un portail en bois)"]] },
  { z: "Freythorn", r: [["spirit", "+30 Spirit : allume les autels du Rituel et bats The King in the Mists"]] },
  { z: "Ogham Farmlands", r: [["pts", "+2 points de passif : rapporte le luth d'Una à Una"]] },
  { z: "Ogham Village", b: "The Executioner", note: "Passe en ville avant l'Executioner (niveau 10-11)." },
  { z: "The Manor Ramparts" },
  { z: "Ogham Manor", b: "Count Geonor (boss de l'acte)", r: [["life", "+20 vie max : tue Candlemass, the Living Rite (1er étage)"]], note: "Geonor : arrête d'attaquer à mi-vie et attends sa forme finale." },
 ]},
 { n: 2, town: "The Ardura Caravan", lv: "16-31", zones: [
  { z: "Vastiri Outskirts", b: "Rathbreaker", note: "Garde Regal et Exalted pour crafter ton arme au niveau 16." },
  { z: "Mawdun Quarry" },
  { z: "Mawdun Mine", b: "Rudja, the Dread Engineer" },
  { z: "Traitor's Passage", b: "Balbala, the Traitor" },
  { z: "The Halani Gates", b: "Jamanra, the Risen King" },
  { z: "Trial of the Sekhemas", r: [["asc", "1re ascendance : finis le Trial of the Sekhemas"]] },
  { z: "Mastodon Badlands", note: "Lesser Jeweller's Orb sur le boss Mastodon : à confirmer en jeu." },
  { z: "The Bone Pits", b: "Ekbab, Ancient Steed", r: [["charm", "Relique du Sun Clan (1 sur 2) : sur les hyènes, à garder pour la Valley of the Titans", "Valley of the Titans|0"]], note: "Le mur du checkpoint indique le chemin vers Iktab." },
  { z: "Keth", b: "Kabala, Constrictor Queen", r: [["pts", "+2 points de passif : tue Kabala"], ["charm", "Relique de Kabala (1 sur 2) : sur les serpents, à garder pour la Valley of the Titans", "Valley of the Titans|0"]] },
  { z: "The Lost City" },
  { z: "Buried Shrines", b: "Azarian, the Forsaken Son" },
  { z: "Valley of the Titans", r: [["charm", "Pose les 2 reliques (hyènes de The Bone Pits, serpents de Keth) : +1 emplacement de charm"]] },
  { z: "The Titan Grotto", b: "Zalmarath, the Colossus" },
  { z: "Deshar", r: [["pts", "+2 points de passif : apporte la Final Letter à Shambrin"]] },
  { z: "Path of Mourning" },
  { z: "The Spires of Deshar", b: "Tor Gul, the Defiler", r: [["res", "+10 % résistance à la foudre : active l'autel des Sisters of Garukhan"]] },
  { z: "The Dreadnought's Wake" },
  { z: "Dreadnought", b: "Jamanra, the Abomination (boss de l'acte)" },
 ]},
 { n: 3, town: "Ziggurat Encampment", lv: "33-45", zones: [
  { z: "Sandswept Marsh", b: "Rootdredge (optionnel, loot seulement)" },
  { z: "Jungle Ruins", b: "Mighty Silverfist", r: [["pts", "+2 points de passif : tue Mighty Silverfist"]] },
  { z: "The Venom Crypts", r: [["choix", "Rapporte la Venom Vial à Servi : seuil d'étourdissement, d'altération ou régén. de mana"]] },
  { z: "Infested Barrens" },
  { z: "Chimeral Wetlands", b: "Xyclucian, the Chimera" },
  { z: "The Temple of Chaos" },
  { z: "The Trial of Chaos", r: [["asc", "2e ascendance : finis le Trial of Chaos"]] },
  { z: "Jiquani's Machinarium", b: "Blackjaw, the Remnant", r: [["res", "+10 % résistance au feu : tue Blackjaw (Small Soul Core sur un autel)"]] },
  { z: "Jiquani's Sanctum", b: "Zicoatl, Warden of the Core" },
  { z: "The Matlan Waterways" },
  { z: "The Azak Bog", b: "Ignagduk, the Bog Witch", r: [["spirit", "+30 Spirit : tue Ignagduk (crâne Gemrot)"]] },
  { z: "The Drowned City" },
  { z: "The Molten Vault", b: "Mektul, the Forgemaster", note: "Passe-la si tes dégâts sont faibles, reviens plus tard." },
  { z: "Apex of Filth", b: "The Queen of Filth" },
  { z: "Temple of Kopec", b: "Ketzuli, High Priest of the Sun", note: "Pas de waypoint." },
  { z: "Utzaal", b: "Viper Napuatzi", r: [["choix", "Sacrificial Heart : tue les Vaal Goliaths ici ou dans Aggorat, à garder pour l'autel d'Aggorat", "Aggorat|0"]] },
  { z: "Library of Kamasa" },
  { z: "Aggorat", r: [["pts", "+2 points de passif : sacrifie le Sacrificial Heart sur l'autel"]] },
  { z: "The Black Chambers", b: "Doryani (boss de l'acte)" },
 ]},
 { n: 4, town: "Kingsmarch", free: "Arastas", lv: "46-53", zones: [
  { z: "Isle of Kin", b: "The Blind Beast" },
  { z: "Volcanic Warrens", b: "Krutog, Lord of Kin" },
  { z: "Kedge Bay" },
  { z: "Journey's End", b: "Captain Hartlin", r: [["pts", "+2 points de passif : tue Omniphobia, Fear Manifest, puis parle à Tujen (quête Dark Mists)"]] },
  { z: "Abandoned Prison", r: [["choix", "Bénédiction de la Goddess of Justice : bonus de récupération des flasks"]] },
  { z: "Solitary Confinement", b: "The Prisoner" },
  { z: "Whakapanu Island", b: "Great White One", r: [["choix", "Tue Great White One, donne l'aileron à Kaimana : Kaom's Lesson ou Rakiata's Lesson"]] },
  { z: "Singing Caverns", b: "Diamora, the Song of Death" },
  { z: "Shrike Island", b: "Scourge of the Skies" },
  { z: "Eye of Hinekora", r: [["mana", "+5 % mana max : rends hommage dans le Silent Hall (derrière un checkpoint, vers la fin)"]] },
  { z: "Halls of the Dead", b: "Yama The White", r: [["choix", "3 tatouages : Tawhoa (+5 Dex ou +5 % foudre), Tasalio (+5 Int ou +5 % froid), Ngamahu (+5 For ou +5 % feu)"], ["pts", "Bats Yama The White (pour les 2 points de la zone suivante)", "Trial of the Ancestors|0"]] },
  { z: "Trial of the Ancestors", r: [["pts", "+2 points de passif : parle à Hinekora après Yama"]] },
  { z: "Arastas", b: "Torvian, Hand of the Saviour" },
  { z: "The Excavation", b: "Benedictus, First Herald of Utopia" },
  { z: "Isle of Decay" },
  { z: "Ngakanu", note: "Greater Jeweller's Orb à Ngakanu : à confirmer en jeu." },
  { z: "Heart of the Tribe", b: "Tavakai, the Chieftain (boss de l'acte)" },
  { z: "Plunder's Point" },
  { z: "Brinerot Cove" },
 ]},
 { n: 5, town: "The Hideaway", lv: "54-60", zones: [
  { z: "Oriath Harbour", b: "Odyg, the Watch Sergeant" },
  { z: "Slums of Theopolis", b: "Ursea, Matron of the Slumborn", note: "Pas de waypoint." },
  { z: "The Cisterns", b: "The Vermin Lord", r: [["life", "+5 % vie max : dégage le bouchon des Cisterns"]] },
  { z: "Plaza of Patrons", b: "The Profane Colossus" },
  { z: "The Grand Arena", b: "Thrax, Cyclops of Trarthus", r: [["pts", "+2 points de passif : tue Thrax, puis rapporte Veronica à la Hideaway"]] },
  { z: "Eternal Pantheon", b: "Phanos, Last Disciple of Auria" },
  { z: "The Hallowed Tombs", b: "Caelus, Blighted Knight (optionnel, loot seulement)" },
  { z: "Blighted Crypt", b: "Heart of the Blight", r: [["spirit", "+40 Spirit : explore la crypte et prends le crâne Gemcrust"]] },
  { z: "Gardens of Cecilia" },
  { z: "Fallen Estates" },
  { z: "Den of Pleasure", b: "Armando, the Showman", r: [["pts", "+2 points de passif : tue Armando"]] },
  { z: "Estate of the High Templar", b: "Siro, the Tortured Beast", r: [["res", "+5 % résistance au chaos : livre de la bibliothèque (à confirmer en jeu)"]] },
  { z: "The Undercroft" },
  { z: "Cradle of the Nine", b: "Paulius, Protector of the Nine" },
  { z: "The Procession Hall", b: "Nero, Pontifex of Utopia" },
  { z: "Noble Terraces", b: "Magnus, Gavel of the Saviour" },
  { z: "Square of the Saviour", b: "Lumerius, the Saviour (boss de l'acte)" },
 ]},
 { n: 6, town: "All That Remains", lv: "61-64", zones: [
  { z: "Corrupted Expanse" },
  { z: "Asala's Dream", b: "Asala, the Divine Sekhema" },
  { z: "Doryani's Dream", b: "Doryani, the Prodigium" },
  { z: "Tavakai's Dream", b: "Tavakai, the Ngakuramakoi" },
  { z: "Oriana's Dream", b: "Oriana, the Fractured", r: [["pts", "+2 points de passif : tue Oriana"]] },
  { z: "Domain of the Beast", note: "Suis les cristaux d'essence jusqu'à la Bête." },
  { z: "Nexus of Nightmare", b: "The Beast (fin de la campagne)", r: [["pts", "+2 points de passif : tue The Beast, puis parle à Doryani (Ziggurat Refuge)"], ["asc", "3e ascendance : après la campagne"]] },
 ]},
];
// Rappels liés au niveau du perso
const LEVEL_TIPS = [
 [1, "Bottes avec 10 % de vitesse de déplacement dès que possible."],
 [10, "Améliore tes flasks (vie et mana)."],
 [16, "Crafte ton arc (Recurve Bow) avec tes Regal et Exalted. Améliore tes flasks."],
 [23, "Améliore tes flasks."],
 [24, "Tu peux utiliser tes gemmes non taillées niveau 6-7 maintenant."],
 [30, "Bottes 20 % de vitesse (niv. 30-33). Améliore tes flasks."],
 [31, "ICE SHOT débloqué ! Passe au setup « Niveau 31 jusqu'aux maps »."],
 [40, "Améliore tes flasks."],
 [41, "Tornado Shot débloqué."],
 [46, "Bottes 25 % de vitesse."],
 [50, "Améliore tes flasks."],
 [60, "Améliore tes flasks."],
];
window.CAMPAIGN = { ACTS, LEVEL_TIPS };
// Onglet Stuff : priorités d'équipement et d'attributs (guide Maxroll aer0, campagne)
// [niveau min, niveau max, catégorie, texte court, détail]
window.CAMPAIGN.STUFF = [
 [14, 18, 'arc', 'Craft de l\'arc', "Niv. 16 : Recurve Bow avec tes Regal et Exalted."],
 [1, 29, 'bottes', 'Bottes 10 %', "Vitesse de déplacement minimum."],
 [30, 45, 'bottes', 'Bottes 20 %', "Vise 20 % de vitesse (niv. 30-33)."],
 [46, 100, 'bottes', 'Bottes 25 %', "Vise 25 % de vitesse."],
 [1, 100, 'arc', 'Arc', "Nouveau tous les 5-10 niveaux · dégâts plats phys/froid."],
 [1, 100, 'degats', 'Gants · anneaux · carquois', "Gros dégâts plats aux attaques."],
 [1, 100, 'def', 'Défense', "Vie + résistances · armures évasion ou évasion/ES."],
 [1, 100, 'attr', 'Attributs', "Dex et Int pour les gemmes, le reste en Force."],
 [1, 100, 'attr', 'Gemme grisée ?', "Attribut manquant en rouge sur la gemme → rune, nœud d'attribut ou respec."],
];
window.CAMPAIGN.FLASKS = [10, 16, 23, 30, 40, 50, 60];
// Onglet Gemmes : ordre de priorité du guide Maxroll (aer0), par palier de niveau.
// [ordre, nom, type (C = compétence, S = support, E = Spirit), pour quelle compétence]
window.CAMPAIGN.GEMS = [ // plan de gemmes de Fubgun (leveling 1.0) : [tier de la gemme non taillée, gemme, C=compétence / S=support / E=esprit, sur quelle compétence]
 { from: 1, to: 14, t: 'Niveaux 1 à 14 (acte 1)', spirit: ["Herald of Thunder"], packs: [["Lightning Arrow", "en boucle : l'éclair rebondit d'un monstre à l'autre"], ["Frost Bomb", "sur un rare ou un gros pack"]], boss: [["Frost Bomb", "exposition -20 % aux éléments, à relancer toutes les 8 s"], ["Lightning Rod ×3-4", "pose les baguettes autour du boss"], ["Lightning Arrow en boucle", "les flèches rebondissent du boss sur les baguettes"]], note: "Lightning Arrow pour les packs, Lightning Rod à côté, Frost Bomb pour l'exposition. Herald of Thunder dès que tu as du Spirit.", w: {"Lightning Arrow": ["Innervate", "Elemental Armament I"], "Lightning Rod": ["Concentrated Area", "Elemental Armament I"], "Frost Bomb": [], "Herald of Thunder": ["Concentrated Area"]}, g: [
  [1, "Lightning Arrow", "C"], [2, "Innervate", "S", "Lightning Arrow"], [3, "Elemental Armament I", "S", "Lightning Arrow"], [4, "Lightning Rod", "C"], [5, "Concentrated Area", "S", "Lightning Rod"], [6, "Elemental Armament I", "S", "Lightning Rod"], [7, "Frost Bomb", "C"], [8, "Herald of Thunder", "E"], [9, "Concentrated Area", "S", "Herald of Thunder"] ] },
 { from: 15, to: 21, t: 'Niveaux 15 à 21 (acte 2)', spirit: ["Herald of Ice"], packs: [["Ice Shot", "en boucle : gèle et traverse le pack"], ["Freezing Salvo", "sur un rare ou un gros pack, gèle tout d'un coup"]], boss: [["Frost Bomb", "exposition"], ["Freezing Salvo", "monte le gel très vite"], ["Ice Shot", "jusqu'à ce que le boss soit gelé"], ["Barrage", "copie le timing parfait de Snipe"], ["Snipe", "seulement sur boss gelé, lâche au moment où tu brilles"]], note: "Passe sur Ice Shot (tier 5). Snipe sur les boss gelés, Freezing Salvo pour geler, Barrage avant Snipe. Herald of Ice remplace Herald of Thunder.", w: {"Ice Shot": ["Ice Bite I", "Elemental Armament I"], "Snipe": ["Concentrated Area", "Elemental Armament I", "Window of Opportunity I"], "Frost Bomb": [], "Herald of Ice": ["Magnified Area I", "Elemental Armament I"], "Barrage": [], "Freezing Salvo": ["Concentrated Area", "Freeze"]}, g: [
  [1, "Ice Shot", "C"], [2, "Ice Bite I", "S", "Ice Shot"], [3, "Elemental Armament I", "S", "Ice Shot"], [4, "Snipe", "C"], [5, "Concentrated Area", "S", "Snipe"], [6, "Elemental Armament I", "S", "Snipe"], [7, "Window of Opportunity I", "S", "Snipe"], [8, "Herald of Ice", "E"], [9, "Magnified Area I", "S", "Herald of Ice"], [10, "Elemental Armament I", "S", "Herald of Ice"], [11, "Barrage", "C"], [12, "Freezing Salvo", "C"], [13, "Concentrated Area", "S", "Freezing Salvo"], [14, "Freeze", "S", "Freezing Salvo"] ] },
 { from: 22, to: 30, t: 'Niveaux 22 à 30', spirit: ["Herald of Ice"], packs: [["Ice Shot", "en boucle"], ["Freezing Mark", "sur le rare du pack"], ["Freezing Salvo", "si le pack résiste"]], boss: [["Freezing Mark", "garde-la toujours sur le boss (gel + dégâts)"], ["Frost Bomb", "exposition"], ["Freezing Salvo + Ice Shot", "jusqu'au gel"], ["Barrage", ""], ["Snipe", "timing parfait sur boss gelé"]], note: "Freezing Mark pour geler les boss plus vite. Elemental Armament II sur Snipe dès que possible.", w: {"Ice Shot": ["Ice Bite I", "Elemental Armament I"], "Snipe": ["Concentrated Area", "Window of Opportunity I", "Elemental Armament II"], "Freezing Mark": ["Prolonged Duration I"], "Herald of Ice": ["Concentrated Area", "Elemental Armament I"], "Barrage": ["Cooldown Recovery I"], "Freezing Salvo": ["Freeze", "Concentrated Area"], "Frost Bomb": []}, g: [
  [1, "Freezing Mark", "C"], [2, "Prolonged Duration I", "S", "Freezing Mark"], [3, "Elemental Armament II", "S", "Snipe"], [4, "Concentrated Area", "S", "Herald of Ice"], [5, "Cooldown Recovery I", "S", "Barrage"] ] },
 { from: 31, to: 41, t: 'Niveaux 31 à 41', spirit: ["Herald of Ice", "Combat Frenzy"], packs: [["Ice-Tipped Arrows", "active avant d'entrer dans le pack"], ["Ice Shot", "en boucle"], ["Freezing Mark", "sur les rares"]], boss: [["Freezing Mark", "toujours active sur le boss"], ["Ice-Tipped Arrows", "à relancer dès que possible"], ["Freezing Salvo + Ice Shot", "jusqu'au gel"], ["Barrage", ""], ["Snipe", "timing parfait sur boss gelé"]], note: "Ice-Tipped Arrows à utiliser en boucle. Rapid Attacks II et Elemental Armament II sur Ice Shot.", w: {"Ice Shot": ["Rapid Attacks II", "Elemental Armament II", "Ice Bite I"], "Snipe": ["Concentrated Area", "Window of Opportunity I", "Elemental Armament II"], "Freezing Mark": ["Prolonged Duration I", "Eternal Mark"], "Herald of Ice": ["Magnified Area I", "Elemental Armament II", "Elemental Focus"], "Barrage": ["Cooldown Recovery I"], "Ice-Tipped Arrows": ["Magnified Area I", "Elemental Armament II"], "Freezing Salvo": ["Freeze", "Concentrated Area"], "Combat Frenzy": ["Lunar Bombardment"]}, g: [
  [1, "Ice-Tipped Arrows", "C"], [2, "Magnified Area I", "S", "Ice-Tipped Arrows"], [3, "Elemental Armament II", "S", "Ice-Tipped Arrows"], [4, "Combat Frenzy", "E"], [5, "Lunar Bombardment", "S", "Combat Frenzy"], [6, "Rapid Attacks II", "S", "Ice Shot"], [7, "Elemental Armament II", "S", "Ice Shot"], [8, "Eternal Mark", "S", "Freezing Mark"], [9, "Magnified Area I", "S", "Herald of Ice"], [10, "Elemental Armament II", "S", "Herald of Ice"], [11, "Elemental Focus", "S", "Herald of Ice"] ] },
 { from: 42, to: 100, t: 'Niveau 42 jusqu\'aux maps', spirit: ["Herald of Ice", "Combat Frenzy", "Wind Dancer"], packs: [["Tornado Shot", "pose la tornade dans le pack"], ["Ice Shot", "tire à travers la tornade, elle renvoie tes flèches"], ["Ice-Tipped Arrows", "active en permanence"], ["Freezing Mark", "sur les rares"]], boss: [["Freezing Mark", "toujours active sur le boss"], ["Tornado Shot", "pose la tornade entre toi et le boss"], ["Ice-Tipped Arrows", ""], ["Ice Shot", "tire dans la tornade et le boss jusqu'au gel"], ["Barrage", ""], ["Snipe", "timing parfait sur boss gelé, recommence la boucle si besoin"]], note: "Tornado Shot entre toi et les ennemis. Fork et Ice Bite II sur Ice Shot. Wind Dancer en esprit.", w: {"Ice Shot": ["Rapid Attacks II", "Elemental Armament II", "Ice Bite II", "Fork"], "Snipe": ["Concentrated Area", "Window of Opportunity II", "Elemental Armament II", "Elemental Focus"], "Freezing Mark": ["Charged Mark", "Prolonged Duration II", "Eternal Mark"], "Herald of Ice": ["Magnified Area I", "Elemental Armament II", "Elemental Focus"], "Barrage": ["Cooldown Recovery I", "Rapid Casting II"], "Ice-Tipped Arrows": ["Short Fuse I", "Elemental Armament II", "Magnified Area I"], "Combat Frenzy": ["Charge Profusion I", "Lunar Bombardment"], "Wind Dancer": ["Knockback"], "Tornado Shot": ["Prolonged Duration II", "Overabundance II", "Rapid Attacks II"]}, g: [
  [1, "Wind Dancer", "E"], [2, "Knockback", "S", "Wind Dancer"], [3, "Tornado Shot", "C"], [4, "Prolonged Duration II", "S", "Tornado Shot"], [5, "Overabundance II", "S", "Tornado Shot"], [6, "Rapid Attacks II", "S", "Tornado Shot"], [7, "Ice Bite II", "S", "Ice Shot"], [8, "Fork", "S", "Ice Shot"], [9, "Window of Opportunity II", "S", "Snipe"], [10, "Elemental Focus", "S", "Snipe"], [11, "Charged Mark", "S", "Freezing Mark"], [12, "Prolonged Duration II", "S", "Freezing Mark"], [13, "Rapid Casting II", "S", "Barrage"], [14, "Short Fuse I", "S", "Ice-Tipped Arrows"], [15, "Charge Profusion I", "S", "Combat Frenzy"] ] },
];
// Onglet Ladder : ce que jouent les Ice Shot Deadeye du ladder (poe.ninja, niveaux 85 à 100, 8 240 persos, relevé du 31/12/2026)
window.CAMPAIGN.LADDER = {
 src: 'poe.ninja · 8 240 Ice Shot Deadeye niv. 85-100 · relevé du 31/12',
 items: [['Rare Ring', 100], ['Rare Boots', 96], ['Rare Helmet', 96], ['The Flame of Hope', 95], ['Rare Amulet', 94], ['Rare Bow', 93], ['Rare Gloves', 92], ['Rare Jewel', 89], ['Heart of the Well', 77], ['Nascent Hope', 63]],
 weapon: [['Arc + carquois', 89], ['Arc + baguette', 6], ['Arc seul', 5]],
 skills: [['Herald of Ice', 98], ['Blazing Vortex', 94], ['Freezing Mark', 90], ['Snipe', 89], ['Barrage', 77], ['Ice-Tipped Arrows', 49], ['Frost Bomb', 21], ['Tornado Shot', 16]],
 iceshot: [['Elemental Armament II', 100], ['Ice Bite II', 90], ['Rapid Attacks II', 79], ['Fork', 75], ['Heavy Projectiles II', 55], ['Cold Attunement', 24], ['Execute III', 17], ['Deliberation', 13]],
 spirit: [['Herald of Ice', 99], ['Mirage Deadeye', 96], ['Ghost Dance', 75], ['Projected Mirage', 71], ['Wind Dancer', 65], ['Combat Frenzy', 34]],
 passives: [['Projectile Proximity Specialisation', 100], ['Endless Munitions', 98], ['Gathering Winds', 97], ['Mirage Deadeye', 94], ['Point Blank', 89], ['Far Shot', 11]],
 anoint: [['Honed Blade', 36], ["Zarokh's Gift", 21]],
};

// ordre des points du guide Maxroll (campagne), pour le prochain point conseillé
window.CAMPAIGN.GUIDE_TREE = ["projectiles15", "projectiles22", "projectiles8", "projectiles14", "ranger_huntress_notable2", "projectiles16", "projectiles23", "projectiles17", "ranged6", "dexterity19", "dexterity20", "attributes29", "attack35", "attack36", "elemental54", "elemental55", "elemental56", "dexterity34", "elemental28", "elemental25", "elemental18", "elemental32", "elemental16", "elemental26", "elemental27", "attributes36", "dexterity12_", "elemental_attacks6", "elemental_attacks8", "dexterity40", "dexterity54", "attack6", "attack2", "attack5", "dexterity55", "dexterity82_", "movement_speed5", "movement_speed4", "movement_speed9", "dexterity52", "dexterity51", "heralds12_", "heralds10", "heralds16_", "attributes10", "cold48", "exploiting_elemental_ailments8", "exploiting_elemental_ailments10", "cold45", "cold44", "elemental_attacks12", "dexterity39", "attack_speed57", "attack_speed58", "attack_speed60_", "dexterity11", "dexterity10", "dexterity5", "dexterity6", "attack41__", "cold29", "cold39__", "cold28", "shadow_monk_notable2", "azmerianimals38", "azmerianimals40", "azmerianimals41", "azmerianimals42", "dexterity36", "dexterity38", "frenzy_charges2", "frenzy_charges1", "frenzy_charges7_", "attack51", "attack50", "attack46", "dexterity50", "attack_speed37", "attack_speed46", "shadow_monk_notable1", "evasion_and_energy_shield27", "evasion_and_energy_shield35_", "evasion_and_energy_shield26", "jewel_slot1963", "azmerianimals39"]; // arbre de Fubgun (Mobalytics, 1.0), ordre de prise

// changements de sorts imposés par le build (Fubgun) : niveau → [titre, étapes]
window.CAMPAIGN.SWAPS = {"15": ["Passe sur Ice Shot", ["Ice Shot remplace Lightning Arrow (Ice Bite I + Elemental Armament I)", "Snipe remplace Lightning Rod (Concentrated Area + Elemental Armament I + Window of Opportunity I)", "Herald of Ice remplace Herald of Thunder (Magnified Area I + Elemental Armament I)", "Ajoute Barrage, et Freezing Salvo (Concentrated Area + Freeze)"]], "22": ["Ajoute Freezing Mark", ["Freezing Mark (Prolonged Duration I)", "Snipe : Elemental Armament II remplace le I", "Herald of Ice : Concentrated Area remplace Magnified Area I", "Barrage : Cooldown Recovery I"]], "31": ["Ajoute Ice-Tipped Arrows et Combat Frenzy", ["Ice-Tipped Arrows (Magnified Area I + Elemental Armament II)", "Combat Frenzy en esprit (Lunar Bombardment)", "Ice Shot : Rapid Attacks II + Elemental Armament II + Ice Bite I", "Freezing Mark : Eternal Mark", "Herald of Ice : Magnified Area I + Elemental Armament II + Elemental Focus", "Retire Frost Bomb"]], "42": ["Ajoute Tornado Shot", ["Tornado Shot (Prolonged Duration II + Overabundance II + Rapid Attacks II)", "Ice Shot : Ice Bite II + Fork", "Snipe : Window of Opportunity II + Elemental Focus", "Freezing Mark : Charged Mark + Prolonged Duration II", "Wind Dancer en esprit (Knockback)", "Retire Freezing Salvo"]]};
window.CAMPAIGN.XP = [0, 525, 1760, 3781, 7184, 12186, 19324, 29377, 43181, 61693, 85990, 117506, 157384, 207736, 269997, 346462, 439268, 551295, 685171, 843709, 1030734, 1249629, 1504995, 1800847, 2142652, 2535122, 2984677, 3496798, 4080655, 4742836, 5490247, 6334393, 7283446, 8348398, 9541110, 10874351, 12361842, 14018289, 15859432, 17905634, 20171471, 22679999, 25456123, 28517857, 31897771, 35621447, 39721017, 44225461, 49176560, 54607467, 60565335, 67094245, 74247659, 82075627, 90631041, 99984974, 110197515, 121340161, 133497202, 146749362, 161191120, 176922628, 194049893, 212684946, 232956711, 255001620, 278952403, 304972236, 333233648, 363906163, 397194041, 433312945, 472476370, 514937180, 560961898, 610815862, 664824416, 723298169, 786612664, 855129128, 929261318, 1009443795, 1096169525, 1189918242, 1291270350, 1400795257, 1519130326, 1646943474, 1784977296, 1934009687, 2094900291, 2268549086, 2455921256, 2658074992, 2876116901, 3111280300, 3364828162, 3638186694, 3932818530, 4250334444]; // XP totale pour atteindre chaque niveau (poe2db)
// stuff conseillé par Fubgun, par étape et par pièce : [base, stats, astuce]
window.CAMPAIGN.REC = {"camp": {"arme": ["Warden Bow au niveau 11, puis Recurve Bow à crafter au niveau 16", "% dégâts physiques > dégâts élémentaires plats > vitesse d'attaque", "Prends l'arc au plus haut DPS : runes et qualité comptent beaucoup."], "carquois": ["N'importe quel carquois", "Dégâts plats aux attaques, +projectiles en bonus", ""], "casque": ["Base évasion", "Vie + résistances", ""], "torse": ["Base évasion", "Vie + résistances, évasion en bonus", ""], "gants": ["Base évasion", "Dégâts plats aux attaques + vie + résistances", ""], "bottes": ["Base évasion", "Vitesse de déplacement obligatoire, puis vie et résistances", ""], "amulette": ["", "Vie + résistances, Spirit en bonus", ""], "anneau1": ["", "Dégâts plats aux attaques + vie + résistances", "Garde des anneaux de résistances différentes à échanger contre un boss d'un seul élément."], "ceinture": ["", "Vie + résistances, Force en bonus", ""]}, "maps": {"arme": ["Warmonger Bow ou Obliterator Bow", "% dégâts physiques, dégâts plats, vitesse d'attaque", ""], "carquois": ["", "Dégâts plats ou dégâts à l'arc + vitesse d'attaque", ""], "casque": ["Base évasion", "Vie + évasion + résistances", ""], "torse": ["Base évasion", "Évasion + vie + résistances", ""], "gants": ["Base évasion", "Dégâts plats aux attaques + vie + résistances", ""], "bottes": ["Base évasion", "25 % de vitesse de déplacement + résistances", ""], "amulette": ["", "Niveaux aux compétences de projectile + Spirit", ""], "anneau1": ["", "Dégâts plats + résistances, chaos en bonus", ""], "ceinture": ["", "Vie + résistances + Force", ""]}, "end": {"arme": ["Obliterator Bow ou Warmonger Bow haut de gamme", "% dégâts physiques, dégâts plats, vitesse d'attaque, +projectiles", ""], "carquois": ["", "Dégâts plats + vitesse d'attaque + projectiles", ""], "casque": ["Base bouclier d'énergie", "Bouclier d'énergie pur + résistances", ""], "torse": ["Base évasion", "Évasion maximale + résistances", ""], "gants": ["Base évasion", "Dégâts plats + résistances, vie en bonus", ""], "bottes": ["Base évasion", "25 % de vitesse de déplacement + résistances", ""], "amulette": ["", "Niveaux aux projectiles + critique + 30 Spirit", ""], "anneau1": ["", "Dégâts plats + résistances, chaos en bonus", ""], "ceinture": ["Headhunter (unique)", "En attendant : vie + Force + résistances", ""]}};
window.CAMPAIGN.REC_G = {"camp": "Pas besoin du cap de résistances en campagne, mais prends-en quand tu peux.", "maps": "Vise 75 % de résistances élémentaires et 30 à 50 % de chaos.", "end": "75 % de résistances, 30 à 50 % de chaos, environ 100 % de rareté."};
// fiches de build : une entrée par build, avec l'ordre d'ascendance et le choix à faire sur les nœuds à options.
// Pour un nouveau build ou une nouvelle saison : ajouter / mettre à jour une entrée ici, puis la choisir dans BUILD_CUR.
window.BUILDS = {
 "iceshot": {
  "name": "Ice Shot Deadeye · Fubgun 1.0",
  "src": "Guides Fubgun 1.0 (Mobalytics)",
  "asc": [
   {
    "k": "AscendancyRanger1Notable2_Choice",
    "n": "Projectile Proximity Specialisation",
    "ch": "Option 2 : +20 % de dégâts dans les 3,5 premiers mètres (baisse jusqu'à 0 % à 7 m)",
    "why": "« Point blank » : le build tire de près, approche-toi des boss.",
    "via": "avec le petit nœud Projectile Speed sur le chemin"
   },
   {
    "k": "AscendancyRanger1Notable1",
    "n": "Endless Munitions",
    "why": "Tes compétences tirent une flèche en plus."
   },
   {
    "k": "AscendancyRanger1Notable3",
    "n": "Gathering Winds",
    "why": "Tailwind à chaque compétence utilisée : plus de vitesse."
   },
   {
    "k": "AscendancyRanger1Notable4",
    "n": "Mirage Deadeye",
    "why": "Donne la compétence Mirage Deadeye."
   }
  ]
 }
};
window.BUILD_CUR = 'iceshot';
// 7e valeur d'une étape : récompense d'une autre zone qu'elle valide ; 8e : n° gardé pour sa coche, quand sa place a changé
// feuille de route speedrun (ConquestCapped 1.0) + « ensuite » (retours en ville, poe2forge 1.0) : [zone, à faire, à sauter, repère, zones rattachées, ensuite]
window.CAMPAIGN.RUN = {"1": {"lv": "13–14", "s": [["The Riverbank", "Cours au boss au bout de la rive", "les monstres", "longe la rive", [], "Continue vers Clearfell : le camp est sur le chemin"], ["Clearfell", "Tue Beira (+10 % rés. froid) : suis son chant", "Mud Burrow (Devourer), sauf si tu veux son support", "sortie Grelwood en haut à droite", [], "Clic droit sur la Head of the Winter Wolf (la résistance), puis va au Grelwood"], ["The Grelwood", "Hutte d'Areagne : flasks + support, ne la rate pas", "le Brambleghast", "entrée Red Vale près de l'arène du Brambleghast", [], "Red Vale d'abord, puis reviens au Tree of Souls avec les Runed Spikes : ça libère le Hooded One et ouvre le Grim Tangle"], ["The Red Vale", "Tue le Rust King, ouvre les coffres Refined Arms (arme), nettoie pour l'XP", "", "3 obélisques en boucle", [], "Passe au camp (Renly : Runed Spikes), puis plante-les autour du Tree of Souls, au Grelwood"], ["The Grim Tangle", "Va tout droit au Cemetery", "le Rotten Druid", "attends au checkpoint pendant le chant d'Una, les racines s'ouvrent plus tôt", [], "Continue vers le Cemetery"], ["Cemetery of the Eternals", "Mausoleum d'abord, puis Tomb, puis reviens tuer Lachlann", "", "sarcophage de l'anneau au bord de la zone", ["Mausoleum of the Praetor", "Tomb of the Consort"], "Avec les 2 clés des tombes, ouvre la Memorial Gate. Après Lachlann, donne Count Lachlann's Ring à Una au camp"], ["Hunting Grounds", "Tue Crowbell (+2 points) derrière un portail en bois, repère l'entrée de Freythorn", "", "longe un mur, près d'une arène enfoncée", [], "Parle à Delwyn, puis va à Freythorn"], ["Freythorn", "Allume les 3 autels, tue le King in the Mists (+30 Spirit)", "", "les traînées sombres relient les rituels", [], "Clic droit sur le Gembloom Skull (+30 Spirit), puis continue"], ["Ogham Farmlands", "Prends le luth d'Una (+2 points) dans les huttes derrière les charrettes", "le Crop Circle", "route principale jusqu'au barrage", [], "Rapporte le luth à Una au camp de Clearfell (à ta prochaine visite en ville)"], ["Ogham Village", "Prends les outils de Renly + le coffre, tue l'Executioner", "", "grand bâtiment avec une enseigne d'enclume", [], "Rapporte les outils à Renly en ville : ça débloque le Salvaging Bench"], ["The Manor Ramparts", "Clique le pendu du gibet par le bas. Grosse visite en ville ici", "", "", [], "Continue vers Ogham Manor"], ["Ogham Manor", "Candlemass au 1er étage (+20 vie), puis Count Geonor en haut", "", ""]]}, "2": {"lv": "28–29", "s": [["Vastiri Outskirts", "Suis les lances jusqu'à Rathbreaker", "", "combats loin des falaises", [], "Continue jusqu'à l'Ardura Caravan"], ["Mawdun Quarry", "Va à la mine", "le Faridun War Cache s'il n'est pas sur ta route", "ne traverse que les ponts avec un checkpoint avant"], ["Mawdun Mine", "Tue Rudja", "l'ascenseur", "pause au chargement et respawn au checkpoint pour démarrer en bas", [], "Libère Risu, puis parle à Risu et à Asala à la caravane : elles ouvrent le Traitor's Passage"], ["Traitor's Passage", "Tue Balbala et garde sa Barya pour le Trial of the Sekhemas", "", "traînée de papiers, sceau près d'un pilier", [], "Continue vers les Halani Gates : le Trial n'est pas encore ouvert"], ["The Halani Gates", "Passe les portes, tue Jamanra (Risen King)", "", "la 3e porte est cassée", [], "Va jusqu'à la tempête de sable, puis parle à Zarka et Asala à la caravane : le Trial of the Sekhemas apparaît sur la Desert Map", "", 5], ["Trial of the Sekhemas", "1re ascendance, avec la Barya de Balbala", "", "", [], "", "", 4], ["Mastodon Badlands", "Longe le mur extérieur jusqu'aux Bone Pits", "", "sortie le long du mur extérieur"], ["The Bone Pits", "Tue des hyènes jusqu'à la relique du Sun Clan, puis Iktab et Ekbab", "", "change de côté au 2e checkpoint", [], "Garde la relique du Sun Clan pour la Valley of the Titans"], ["Keth", "Tue des serpents jusqu'à la relique de Kabala, puis Kabala (+2 points)", "", "Kabala est dans une fosse vers le milieu", [], "Garde la relique de Kabala pour la Valley of the Titans"], ["The Lost City", "Prends la gemme Spirit du Golden Tomb si tu la vois", "le Gilded Beetle", ""], ["Buried Shrines", "Tue Azarian, prends l'Essence of Water. Nettoie les 2 ponts si tu es en retard de niveau", "", "2 ponts avec des packs magiques"], ["Valley of the Titans", "Pose les 2 reliques (+1 emplacement de charm) et active les 3 sceaux", "", "autel à côté du waypoint ; reliques : hyènes de The Bone Pits et serpents de Keth", [], "Va ensuite à la Titan Grotto"], ["The Titan Grotto", "Tue Zalmarath", "l'épée si elle n'est pas sur ta route", "", [], "Avec la Flame Ruby, les Mastodon Tusks et l'Essence of Water, parle à Zarka à la caravane, puis sonne le cor face à la tempête : Deshar s'ouvre"], ["Deshar", "Prends la Final Letter pour Shambrin (+2 points)", "", ""], ["Path of Mourning", "Fonce : saut ou dash au-dessus des trous", "", ""], ["The Spires of Deshar", "Sisters of Garukhan (+10 % rés. foudre) à la fourche du checkpoint, prie au sanctuaire avant Tor Gul", "", "", [], "À la caravane, donne la Final Letter à Shambrin et parle à Asala : elle ouvre le Dreadnought"], ["Dreadnought", "Tue Jamanra. En retard de niveau : reset au dernier checkpoint", "", "", ["The Dreadnought's Wake"]]]}, "3": {"lv": "≈ 41", "s": [["Sandswept Marsh", "Prends le Lesser Jeweller's Orb au camp Orok", "Rootdredge", "", [], "Continue jusqu'au Ziggurat Encampment"], ["Jungle Ruins", "Tue Mighty Silverfist (+2 points), puis fais tout de suite la Venom Crypts", "", ""], ["The Venom Crypts", "Prends le venin, portail vers la ville", "", "pas de waypoint"], ["Infested Barrens", "Longe le mur extérieur jusqu'aux Chimeral Wetlands", "", ""], ["Chimeral Wetlands", "Prends le waypoint du Temple of Chaos, tue Xyclucian", "", "", [], "Prends son Inscribed Ultimatum : il ouvre le Trial of Chaos"], ["The Trial of Chaos", "2e ascendance", "", ""], ["Jiquani's Machinarium", "Tue Blackjaw (+10 % rés. feu), 1er Small Soul Core dans une salle près de l'entrée", "", ""], ["Jiquani's Sanctum", "Trouve les Medium Soul Cores près des générateurs", "", "un reset au checkpoint peut déplacer un core manquant", [], "Jungle Ruins : active l'autel de pierre, il ouvre les Matlan Waterways"], ["The Matlan Waterways", "Prends le waypoint à mi-chemin (utile pour l'Azak Bog), tire le grand levier au bout", "", "", [], "Azak Bog, puis parle à Alva au camp : elle ouvre la Drowned City"], ["The Azak Bog", "Tue Ignagduk (+30 Spirit). En retard : nettoie, reset, recommence", "", ""], ["The Drowned City", "Avance", "la Molten Vault, sauf si tes dégâts sont hauts", "évite l'orbe turquoise"], ["Apex of Filth", "Va droit au centre, tue la Queen of Filth", "", "", [], "Apporte l'idole à Alva au camp, puis Temple of Kopec"], ["Temple of Kopec", "Tue le boss. Portail en ville quand Alva dit « Wait! »", "", "", [], "Continue vers Utzaal"], ["Utzaal", "Tue les Vaal Goliaths sur ta route (Sacrificial Heart), puis Viper Napuatzi", "les rues de côté", ""], ["Aggorat", "Autel du Blood Sacrifice sur le chemin (+2 points)", "", "", [], "Pose le Sacrificial Heart sur l'autel, puis prends la Sacrificial Dagger juste à côté. Pas de cœur : tue des Vaal Goliaths"], ["The Black Chambers", "Tue Doryani dans le Testing Pit", "", ""]]}, "4": {"lv": "≈ 48", "s": [["Isle of Kin", "Lesser Jeweller's Orb, tue Krutog", "", "", ["Volcanic Warrens"], "Libère Matiki si sa cage est ici (l'île change) : il ouvre l'Eye of Hinekora"], ["Kedge Bay", "Tue Hartlin, apporte les Verisium Ingots à Dannig (Kingsmarch), libère Freya avec les Spikes, tue Omniphobia, puis parle à Tujen (+2 points)", "", "", ["Journey's End"]], ["Abandoned Prison", "Bonus de flasks à la chapelle, tue le Prisoner", "", "", ["Solitary Confinement"]], ["Whakapanu Island", "Tue Great White One et Diamora, libère Matiki si sa cage est ici", "", "", ["Singing Caverns"], "Apporte l'aileron du Great White One à Kaimana (bateau Karui à Kingsmarch, ou Ngakanu)"], ["Shrike Island", "Tue le Scourge of the Skies", "", ""], ["Eye of Hinekora", "Les 3 Tests of Mettle (ils ouvrent les Halls), bonus de mana, les 3 tatouages, tue Yama, donne la Silver Coin à Navali, puis parle à Hinekora (+2 points)", "", "", ["Halls of the Dead", "Trial of the Ancestors"], "Rends les Blank Tattoos au Totem of Hinekora. Avec les 3 pièces de l'arme, parle au Hooded One à Kingsmarch : il t'envoie à Arastas"], ["Arastas", "Sonne les 2 cloches dorées (Regal + Exalted), tue Torvian", "", ""], ["The Excavation", "Nettoie en passant (bonne XP), tue Benedictus", "", "", [], "À Kingsmarch, parle au Hooded One puis à Rhodri : il t'emmène à Ngakanu"], ["Ngakanu", "Regarde la boutique de Ruhaki, tue Tavakai", "", "", ["Heart of the Tribe"]]]}, "5": {"lv": "54–55", "s": [["Oriath Harbour", "Libère Cedrus, tue Odyg", "", "", [], "À la Hideaway, demande à Elwynian pour le puits avant de partir"], ["Slums of Theopolis", "Va droit aux Cisterns d'un coup", "Ursea", "pas de waypoint"], ["The Cisterns", "Détruis les nids de cafards (+5 % vie), tue le Vermin Lord", "", "", [], "Retourne voir Elwynian : +5 % vie"], ["Plaza of Patrons", "Invoque Cedrus, fais la Grand Arena d'abord", "le Profane Colossus", ""], ["The Grand Arena", "Tue Thrax (+2 points), waypoint retour", "", "", [], "Rapporte la dague Veronica à Cedrus, lis le Book of Specialisation"], ["Eternal Pantheon", "Parle à Innocence", "le coffre de la statue, Phanos", ""], ["The Hallowed Tombs", "Prends le chemin de côté vers la Blighted Crypt", "Caelus", ""], ["Blighted Crypt", "Invoque Elwynian. À faire absolument : seul Spirit de l'acte (+40)", "", ""], ["Gardens of Cecilia", "Cours aux Fallen Estates", "le labyrinthe de haies", ""], ["Fallen Estates", "Va à la porte, lis Valora's Diary (grand bâtiment à colonnes) : il révèle l'entrée du Den of Pleasure", "", ""], ["Den of Pleasure", "Tue Armando (+2 points)", "", ""], ["Estate of the High Templar", "Les 4 bustes en une boucle, tue Siro, livre de la bibliothèque (+5 % chaos, à confirmer)", "", ""], ["The Undercroft", "Trouve le Cradle of the Nine", "Rafe", ""], ["Cradle of the Nine", "Tue Paulius puis Nero (Nero résiste à la foudre)", "", "", ["The Procession Hall"]], ["Noble Terraces", "Tue Magnus (le levier ouvre la Sea Gate), puis Lumerius", "", "", ["Square of the Saviour"], "Tire le levier du clocher pour ouvrir la Sea Gate"]]}, "6": {"lv": "58+", "s": [["Corrupted Expanse", "Hub des rêves : prends chaque waypoint de rêve", "", "", [], "Après les 3 rêves, parle au Hooded One ici : il ouvre Oriana's Dream"], ["Asala's Dream", "Les 3 rêves dans l'ordre que tu veux : commence par le boss contre lequel tes rés. tiennent le mieux", "", "", ["Doryani's Dream", "Tavakai's Dream"]], ["Oriana's Dream", "Tue Oriana (+2 points)", "", ""], ["Domain of the Beast", "Tue la Bête. Cristaux d'essence si ton stuff en a besoin", "", "", ["Nexus of Nightmare"], "Ouvre le coffre de la Bête, puis Doryani t'emmène à Utzaal"], ["The Ziggurat Refuge", "Parle à Doryani : il donne les 2 points de la Bête", "", "", [], "", "Nexus of Nightmare|0"]]}};
window.CAMPAIGN.GEAR = [[1, "Bottes 10 % vitesse (drop ou Renly)"], [4, "Flasks Medium Life et Mana"], [5, "Arme des coffres de la Red Vale + Transmutation / Augmentation"], [10, "Greater Life Flask"], [11, "Warden Bow + socket + Lesser Storm Rune"], [16, "Craft de l'arc (Regal + Exalted), bottes 15 %, Grand Life Flask"], [23, "Nouveau flask de vie"], [30, "Bottes 20 %, amulette Spirit, nouvel arc chez les marchands"], [40, "Nouveau flask de vie"], [46, "Bottes 25 %, nouvel arc (Marius à Arastas, Ruhaki à Ngakanu)"], [50, "Nouveau flask de vie"], [60, "Nouveau flask de vie"]];

// ---- profils de build : chaque build apporte ses gemmes, son stuff conseillé, ses changements de sorts, son arbre et ses étapes de stuff ----
// sort de boss du guide, par palier (le sort de packs est le premier de « w »)
window.CAMPAIGN.GEMS.forEach(b => { b.mb = b.from < 15 ? 'Lightning Arrow' : 'Snipe'; });
window.BUILDS.iceshot.cls = 'Ranger';
window.BUILDS.iceshot.data = { gems: window.CAMPAIGN.GEMS, rec: window.CAMPAIGN.REC, recG: window.CAMPAIGN.REC_G, swaps: window.CAMPAIGN.SWAPS, tree: window.CAMPAIGN.GUIDE_TREE, gear: window.CAMPAIGN.GEAR, diag: true };
// poids particuliers pour la note des objets (note.js) : [étapes, pièces, ligne, poids de 0 à 10] ; tout le reste suit le type de build
window.BUILDS.iceshot.note = { main: 'Ice Shot', w: [
  [['end'], ['casque'], /energy shield$/, 8], [['maps', 'end'], ['torse', 'casque'], /evasion rating$/, 7], [['end'], ['torse'], /evasion rating$/, 9], [['maps', 'end'], ['ceinture'], /to strength$/, 6],
] };
window.BUILDS.none = { name: 'Sans build (campagne seule)', data: { gems: [{ from: 1, to: 100, t: 'Tous niveaux', g: [], note: '' }], rec: {}, recG: { camp: 'Vie et résistances en priorité, bottes avec vitesse de déplacement.', maps: 'Vise 75 % de résistances élémentaires.', end: 'Vise 75 % de résistances élémentaires.' }, swaps: {}, tree: [], diag: false,
  gear: [[1, 'Bottes 10 % vitesse (drop ou Renly)'], [4, 'Flasks Medium Life et Mana'], [5, 'Nouvelle arme (coffres de la Red Vale) + Transmutation / Augmentation'], [10, 'Greater Life Flask'], [11, 'Nouvelle arme + socket + rune'], [16, 'Craft de ton arme (Regal + Exalted), bottes 15 %, Grand Life Flask'], [23, 'Nouveau flask de vie'], [30, 'Bottes 20 %, amulette Spirit, nouvelle arme chez les marchands'], [40, 'Nouveau flask de vie'], [46, 'Bottes 25 %, nouvelle arme (Marius à Arastas, Ruhaki à Ngakanu)'], [50, 'Nouveau flask de vie'], [60, 'Nouveau flask de vie']] } };
