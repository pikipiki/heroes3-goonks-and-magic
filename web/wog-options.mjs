import {getLanguage} from './locale-state.mjs';
import {radioChoicesMarkup,renderMarkup,createAccordion} from './ui/material-components.mjs';
import {createScrollAnchor} from './ui/scroll-anchor.mjs';
import {disposeMaterialRoot,syncMaterialFields} from './ui/mui-runtime.mjs';

const rules = [
  ['Commanders', 'Commandants', 'A commander accompanies each eligible hero.', 'Un commandant accompagne chaque héros compatible.'],
  ['Troop experience', 'Expérience des troupes', 'Troops gain ranks and their associated abilities.', 'Les troupes gagnent des rangs et les capacités associées.'],
  ['WoG map replacements', 'Transformations de la carte WoG', 'Apply the source replacement rules when a new adventure starts.', 'Appliquer les règles de remplacement d’origine au début de l’aventure.'],
  ['Two buildings per day', 'Deux constructions par jour', 'Each town can construct up to two buildings a day.', 'Chaque ville peut construire jusqu’à deux bâtiments par jour.'],
  ['Fourth creature upgrades', 'Quatrièmes évolutions', 'Enable the fourth level-seven variant in the nine original towns.', 'Activer la quatrième variante de niveau sept dans les neuf villes d’origine.'],
  ['Eighth creature families', 'Huitièmes familles de créatures', 'Enable the additional creature tier in the nine original towns.', 'Activer le rang de créatures supplémentaire dans les neuf villes d’origine.'],
  ['Mithril enhancements', 'Améliorations au mithril', 'Spend mithril to enhance sites and towns.', 'Dépenser du mithril pour améliorer les sites et les villes.'],
  ['Daily magic plains', 'Plaines magiques quotidiennes', 'Heroes create magic plains each day on eligible tiles.', 'Les héros créent des plaines magiques chaque jour sur les cases compatibles.'],
  ['All creatures attack twice', 'Deux attaques pour toutes les créatures', 'Eligible creatures gain a second attack.', 'Les créatures compatibles gagnent une seconde attaque.'],
  ['Double hero movement', 'Déplacement des héros doublé', 'Double hero movement on land and at sea.', 'Doubler les déplacements des héros sur terre et en mer.'],
  ['Mines change resources weekly', 'Production des mines modifiée chaque semaine', 'Mines change their resource at the start of each new week.', 'Les mines changent de ressource au début de chaque nouvelle semaine.'],
  ['Multiple Capitols', 'Plusieurs Capitoles', 'Allow a Capitol in every town.', 'Permettre un Capitole dans chaque ville.'],
  ['Breath attacks for all creatures', 'Souffle pour toutes les créatures', 'Eligible creatures strike through two adjacent hexes.', 'Les créatures compatibles frappent à travers deux cases adjacentes.'],
  ['Daily army growth', 'Croissance quotidienne des armées', 'Original hero stacks grow by 4% each day, up to 100,000 creatures.', 'Les groupes des héros d’origine grandissent de 4 % par jour, jusqu’à 100 000 créatures.'],
  ['Grails in all towns', 'Graal dans toutes les villes', 'Build Grails at the start, only if the map contains no Conflux town.', 'Construire les Graals au départ, uniquement si la carte ne contient aucune ville Conflux.'],
  ['Monthly site visits', 'Visites des sites chaque mois', 'Original heroes can revisit stat sites, schools and knowledge sites each month.', 'Les héros d’origine peuvent revisiter les sites de caractéristiques, les écoles et les lieux de savoir chaque mois.'],
  ['Boars in dwellings', 'Sangliers dans les habitations', 'Add twelve boars to eligible original dwellings at the start.', 'Ajouter douze sangliers dans les habitations d’origine compatibles au départ.'],
  ['Grounded fliers without retaliation', 'Créatures volantes au sol sans riposte', 'Flying creatures lose their natural flight and their attacks cannot be retaliated against.', 'Les créatures volantes perdent leur vol naturel et leurs attaques ne provoquent plus de riposte.'],
  ['Inverted creature speeds', 'Vitesses des créatures inversées', 'Invert base speeds around the fastest eligible creature at the start.', 'Inverser les vitesses de base selon la créature compatible la plus rapide au départ.'],
  ['Weekly mithril in gardens and mills', 'Mithril hebdomadaire dans les jardins et moulins', 'Gardens and windmills can yield mithril each Monday. Enhanced mills double their stored weekly reward.', 'Les jardins et moulins à vent peuvent produire du mithril chaque lundi. Les moulins améliorés doublent leur réserve hebdomadaire.'],
  ['Mithril piles and campfires', 'Piles et feux de camp au mithril', 'Place mithril among eligible resource piles and campfires at the start.', 'Placer du mithril parmi les piles de ressources et les feux de camp compatibles au départ.'],
  ['Mithril information', 'Informations sur le mithril', 'Show your mithril total. Enhancements also enable the price list.', 'Afficher votre réserve de mithril. Les améliorations donnent aussi accès aux tarifs.'],
  ['Towns start without fortifications', 'Villes sans fortifications au départ', 'Remove Castles, Citadels and Forts once at the start of the adventure.', 'Retirer les Châteaux, Citadelles et Forts une seule fois au départ de l’aventure.'],
  ['Preserve AI fortifications', 'Préserver les fortifications de l’IA', 'Keep AI towns fortified when starting without forts. Neutral towns still lose their fortifications.', 'Conserver les fortifications des villes de l’IA avec la règle précédente. Les villes neutres les perdent.'],
  ['Double artifact pickups', 'Double ramassage d’artefacts', 'Find a second copy of artifacts present at the start when you do not already own one.', 'Trouver un second exemplaire des artefacts présents au départ si vous n’en possédez pas déjà un.'],
  ['Half-price creatures on Sundays', 'Créatures à moitié prix le dimanche', 'From day two, gold prices are halved on human Sundays and every AI turn. War machines keep their price.', 'À partir du deuxième jour, les prix en or sont divisés par deux le dimanche des joueurs humains et à chaque tour de l’IA. Les machines de guerre conservent leur prix.'],
  ['Automatic level-eight upgrades', 'Évolution automatique au niveau huit', 'From day two, original heroes automatically convert their improved level-seven creatures to the corresponding level-eight creatures.', 'À partir du deuxième jour, les héros d’origine transforment automatiquement leurs créatures de niveau sept améliorées en créatures de niveau huit correspondantes.'],
  ['Melee shooters with more health', 'Tireurs de mêlée plus résistants', 'Natural shooters lose shooting and gain 50% base health. Shooting abilities from troop experience are removed when troop experience is enabled.', 'Les tireurs naturels perdent le tir et gagnent 50 % de points de vie de base. Leurs capacités de tir acquises par expérience sont retirées si l’expérience des troupes est activée.'],
  ['Perpetual darkness', 'Obscurité permanente', 'Explored ground returns to fog after a human hero moves. Owned locations keep their sight.', 'Les zones explorées retournent dans le brouillard après le déplacement d’un héros humain. Les possessions gardent leur champ de vision.'],
  ['Artifacts at each level', 'Artefacts à chaque niveau', 'Heroes receive artifacts for gained levels, using the original separate reward classes for humans and AI.', 'Les héros reçoivent des artefacts pour les niveaux gagnés, avec les classes de récompense d’origine distinctes pour les humains et l’IA.'],
  ['Banners in front of towns', 'Bannières devant les villes', 'Place banners in front of towns of the nine original factions. Their guardians grow over the weeks.', 'Placer des bannières devant les villes des neuf factions d’origine. Leurs gardiens se renforcent au fil des semaines.'],
  ['Roving ambushes', 'Embuscades itinérantes', 'Bands can ambush heroes at eligible sites, once a day per player. Victories on land yield gold.', 'Des bandes peuvent attaquer les héros lors des visites de sites compatibles, une fois par jour et par joueur. Les victoires sur terre rapportent de l’or.'],
  ['Enhanced First Aid', 'Premiers secours améliorés', 'The First Aid Tent can revive some fallen creatures after a victory.', 'La tente de premiers secours peut ressusciter une partie des créatures tombées après une victoire.'],
  ['Enhanced Artillery', 'Artillerie améliorée', 'A hero with Artillery can fire the ballista before the first round.', 'Un héros doté d’Artillerie peut tirer à la baliste avant le premier tour.'],
  ['Enhanced war machines II', 'Machines de guerre améliorées II', 'Ballistics deploys field catapults. Machines cost 1,000 gold, the Ballista has 4–6 base damage, and tents and carts have 150 base health. Tents can restore fallen units in a surviving stack during combat. An equipped cart restores 10 movement points per step on land.', 'Balistique déploie des catapultes en bataille de terrain. Les machines coûtent 1 000 pièces d’or, la baliste inflige 4 à 6 dégâts de base, et la tente et le chariot ont 150 PV de base. En combat, la tente peut ressusciter des créatures dans un groupe qui a survécu. Le chariot équipé rend 10 points de déplacement par pas sur terre.'],
  ['Hero companions', 'Compagnons des héros', 'Choose a creature from the hero’s army as a companion. It fights and gains experience on its own.', 'Choisir dans l’armée du héros une créature qui combat séparément et gagne sa propre expérience.'],
  ['War machine upgrades', 'Niveaux des machines de guerre', 'Buy upgrades for an equipped ballista, First Aid Tent or Ammo Cart at a town that sells it.', 'Acheter des niveaux pour la baliste, la tente ou le chariot équipé dans une ville qui vend cette machine.'],
  ['Heroes start at level five', 'Héros au niveau 5 au départ', 'Starting heroes and the first tavern recruits have at least 5,000 experience.', 'Les héros en jeu et les premières recrues de taverne commencent avec au moins 5 000 XP.'],
  ['Life without towns', 'Survie sans ville', 'Players can remain in the game beyond seven days without a town.', 'Les joueurs peuvent rester en jeu plus de sept jours sans ville.'],
  ['Paid neutral recruitment', 'Ralliement payant des neutres', 'Neutral troops charge gold to join, except stacks set to always join.', 'Les troupes neutres demandent de l’or pour se rallier, sauf celles prévues pour rejoindre automatiquement.'],
  ['Larger neutral stacks', 'Groupes neutres plus nombreux', 'Eligible neutral stacks start with more creatures. Their normal growth rate still applies.', 'Les groupes neutres compatibles commencent avec plus de créatures et conservent leur rythme de croissance.'],
  ['Neutral stack experience', 'Expérience des groupes neutres', 'Neutral defenders gain combat ranks based on difficulty, date, and the attacking hero’s level.', 'Les défenseurs neutres gagnent des rangs en combat selon la difficulté, la date et le niveau du héros attaquant.'],
  ['Longer battles', 'Combats prolongés', 'Creatures have more defence, adjusted health, fewer shots and lower speed. Some upgrades cost rare resources.', 'Les créatures gagnent en défense, leurs PV changent et elles ont moins de tirs et de vitesse. Certaines évolutions coûtent des ressources rares.'],
  ['Universal creature upgrades', 'Améliorations universelles des créatures', 'An upgraded dwelling lets the town upgrade visiting troops of the same tier from other factions.', 'Un logement amélioré permet de faire évoluer les troupes du même rang d’autres factions.'],
  ['Commander sanctuary', 'Résurrection au sanctuaire', 'A sanctuary can revive a fallen commander for two gems or crystals.', 'Un sanctuaire peut ressusciter un commandant tombé contre deux gemmes ou cristaux.'],
  ['Loan bank', 'Banque de prêts', 'Borrow at your marketplace with 30% interest. Half of the available resource pays the debt each day.', 'Emprunte au marché avec 30 % d’intérêt. Chaque jour, la moitié de la ressource disponible rembourse la dette.'],
  ['Town improvements', 'Améliorations de ville', 'Invest in city halls, capitols and upgraded dwellings to raise income or weekly recruitment.', 'Investis dans les hôtels de ville, les capitoles et les logements améliorés pour augmenter les revenus ou le recrutement hebdomadaire.'],
  ['First Aid II', 'Premiers secours II', 'First Aid summons extra tents that cast Cure as they heal. Expert tents cast Mass Cure.', 'Premiers secours invoque des tentes qui lancent Guérison en soignant. Au niveau expert, elles lancent Guérison de masse.'],
  ['Warfare', 'Machines de guerre', 'Artillery, Ballistics and First Aid share one skill slot and apply their effects at the highest learned rank.', 'Artillerie, Balistique et Premiers secours occupent un seul emplacement et appliquent leurs effets au plus haut rang appris.'],
  ['Multiple war machines', 'Plusieurs exemplaires de machines de guerre', 'Buy extra ballistae, tents and ammo carts when they are in stock. They fight as stacks and can take losses.', 'Achète des balistes, des tentes et des chariots supplémentaires quand ils sont en stock. Ils forment des groupes en combat et peuvent subir des pertes.'],
  ['Commander lessons at witch huts', 'Commandants et huttes de sorcière', 'Witch huts can improve a commander’s attributes or teach a special ability, depending on the lesson they offer.', 'Selon la leçon proposée, une hutte de sorcière peut améliorer un attribut du commandant ou lui enseigner une capacité spéciale.'],
  ['Enhanced Commanders', 'Commandants améliorés', 'Commanders gain different stats, a starting ability and revised spells. Power Stones teach skills and abilities.', 'La progression des statistiques change. Chaque commandant débute avec une capacité et des sorts propres à sa classe. Les pierres de pouvoir enseignent des compétences et des capacités.'],
  ['Choose the commander class', 'Choix de la classe du commandant', 'A visiting hero can hire a commander from any faction in a town with a tavern.', 'Un héros en visite dans une ville dotée d’une taverne peut engager un commandant de n’importe quelle faction.'],
  ['Enhanced commander artifacts', 'Artefacts de commandant améliorés', 'Heroes can wear commander artifacts for primary stat bonuses and an extra skill rank. Expert rank is permanent.', 'Les héros peuvent porter les artefacts de commandant pour gagner des points de statistiques et un rang de compétence. Le rang expert est acquis définitivement.'],
  ['Altar of Transformation', 'Autel de transformation', 'Offer mana once a week to transform your troops into creatures of a chosen faction.', 'Offre du mana une fois par semaine pour transformer tes troupes en créatures de la faction choisie.'],
  ['Mysterious Creature Dwelling', 'Habitation mystérieuse', 'Each hero can buy a new army of seven stacks with a mix of base and upgraded creatures.', 'Chaque héros peut acheter une nouvelle armée de sept groupes qui mêle créatures de base et améliorées.'],
  ['Hire freelancers', 'Engager des mercenaires', 'At a Freelancers’ Guild, pay a group to hunt an enemy hero or player. The group starts moving two days later.', 'À la guilde des mercenaires, engage un groupe qui poursuivra un héros ou un joueur ennemi. Il se met en route deux jours plus tard.'],
  [
    'Enhanced Sorcery',
    'Sorcellerie améliorée',
    'Damage spells deal 10%, 20% or 30% more damage at Basic, Advanced or Expert.',
    'Les sorts infligent 10 %, 20 % ou 30 % de dégâts supplémentaires selon le rang.',
  ],
  [
    'Enhanced Armorer',
    'Armurerie améliorée',
    'Troops take 10%, 15% or 20% less physical damage at Basic, Advanced or Expert.',
    'Les troupes subissent 10 %, 15 % ou 20 % de dégâts physiques en moins selon le rang.',
  ],
  [
    'Enhanced Learning',
    'Apprentissage amélioré',
    'From day two, heroes with Learning gain 100, 200 or 300 experience per day while at least two players remain.',
    'Dès le deuxième jour, Apprentissage rapporte 100, 200 ou 300 XP par jour tant qu’au moins deux joueurs sont en jeu.',
  ],
  [
    'Enhanced Navigation',
    'Navigation améliorée',
    'While the hero is aboard a boat, their combat units gain 1, 2 or 3 attack and defense according to skill rank.',
    'Quand le héros est à bord d’un bateau, ses unités gagnent 1, 2 ou 3 points d’attaque et de défense en combat selon le rang.',
  ],
  [
    'Enhanced Pathfinding',
    'Orientation améliorée',
    'For daily movement on land, an army whose slowest unit has a speed below 8 counts as speed 6, 7 or 8 according to skill rank.',
    'Pour le déplacement quotidien à terre, une armée dont la vitesse minimale est inférieure à 8 compte comme une vitesse de 6, 7 ou 8 selon le rang.',
  ],
  [
    'Enhanced Estates',
    'Revenus améliorés',
    'Estates adds 5, 10 or 15 gold per hero level each day. Each rank also grants one recurring resource every week.',
    'Revenus ajoute 5, 10 ou 15 pièces d’or par niveau du héros chaque jour. Chaque rang rapporte aussi une ressource récurrente chaque semaine.',
  ],
  [
    'Enhanced Scholar',
    'Érudition améliorée',
    'Every week, heroes with a spellbook have a 40%, 50% or 60% chance to learn an allowed spell within their Scholar and Wisdom ranks.',
    'Chaque semaine, un héros qui possède un grimoire a 40 %, 50 % ou 60 % de chances d’apprendre un sort autorisé par ses rangs d’Érudition et de Sagesse.',
  ],
  [
    'Enhanced Luck',
    'Chance améliorée',
    'At the start of battle, up to 1, 2 or 3 stacks each have a 10%, 20% or 30% chance to gain +2 attack and defense and receive Fortune.',
    'Au début du combat, jusqu’à 1, 2 ou 3 troupes ont chacune 10 %, 20 % ou 30 % de chances de gagner +2 en attaque et en défense et de recevoir Fortune.',
  ],
  [
    'Enhanced Mysticism',
    'Mysticisme amélioré',
    'In a battle between heroes, the opponent temporarily loses 20%, 30% or 40% of their mana according to skill rank.',
    'Dans un combat entre héros, l’adversaire perd temporairement 20 %, 30 % ou 40 % de son mana selon le rang.',
  ],
  [
    'Enhanced Resistance',
    'Résistance améliorée',
    'Troops gain 10%, 20% or 30% magic resistance according to skill rank. The three resistance artifacts together add 20 percentage points unless either hero equips the Orb of Vulnerability.',
    'Les troupes gagnent 10 %, 20 % ou 30 % de résistance magique selon le rang. Les trois artefacts de résistance portés ensemble ajoutent 20 points, sauf si un héros porte le Globe de Vulnérabilité.',
  ],
  [
    'Enhanced Eagle Eye',
    'Œil d’aigle amélioré',
    'Counters beneficial enemy casts with a 10%, 20% or 30% chance. The three Eagle Eye artifacts can bring this to 80% at Expert.',
    'Contre les sorts bénéfiques adverses avec 10 %, 20 % ou 30 % de chances. Les trois artefacts d’Œil d’aigle peuvent porter cette chance à 80 % au rang Expert.',
  ],
  [
    'Enhanced Scouting',
    'Reconnaissance améliorée',
    'Every step on open land has a 1%, 1.5% or 2% chance of uncovering a resource, a bonus or an encounter.',
    'Chaque pas sur une case libre à terre offre 1 %, 1,5 % ou 2 % de chances de découvrir une ressource, un bonus ou une rencontre.',
  ],
  [
    'Week of Monsters',
    'Semaines des monstres',
    'The weekly calendar changes creature statistics and recruitment or doubles the income of one resource from mines.',
    'Le calendrier hebdomadaire favorise une créature ou double la production minière d’une ressource.',
  ],
  [
    'Enhanced hero specialties',
    'Spécialisations de héros renforcées',
    'Give specialists new effects in combat, including opening spells, temporary mana and commander abilities.',
    'Ajoute des effets en combat aux spécialistes, dont des sorts d’ouverture, du mana temporaire et des capacités de commandant.',
  ],
  [
    'Advanced Classes promotions',
    'Promotions d’Advanced Classes',
    'Earn class points and unlock Master and Grandmaster ranks for the skills supported by this port.',
    'Cumule des points de classe et accède aux rangs Maître et Grand maître pour les compétences portées.',
  ],
  [
    'Spell training',
    'Entraînement des sorts',
    'Heroes improve supported spells by casting them in combat. The spellbook shows how often each has been cast and its training bonus.',
    'Les héros améliorent certains sorts en les lançant en combat. Le grimoire indique le nombre de lancers et le bonus acquis.',
  ],
  [
    'Map rule selection',
    'Sélection des règles de carte',
    'Choose how the map rules are selected. Random modes draw up to two eligible rules at the start of the game.',
    'Choisis comment sélectionner les règles de carte. Le tirage choisit jusqu’à deux règles compatibles au début de la partie.',
  ],
  ['Weekly resource piles', 'Ressources de la semaine sur la carte', 'Resource weeks place piles of the announced resource.', 'Les semaines de ressources ajoutent des piles de la ressource annoncée.'],
  ['Weekly wandering monsters', 'Monstres errants de la semaine', 'Creature weeks can add roaming groups of the featured creature.', 'Les semaines de créatures peuvent ajouter des groupes errants de la créature annoncée.'],
  ['Weekly stationary monsters', 'Monstres fixes de la semaine', 'Creature weeks can add stationary groups of the featured creature.', 'Les semaines de créatures peuvent ajouter des groupes fixes de la créature annoncée.'],
  ['Weekly refugee camp recruitment', 'Camps de réfugiés et semaines des monstres', 'Refugee camps offer the featured creature when it is eligible.', 'Les camps proposent la créature de la semaine si elle est compatible.'],
  ['Trained AI heroes', 'Héros de l’IA entraînés', 'When an AI hero gains a level, it may gain a second primary skill point based on its class. The chance is 0%, 25%, 50%, 75% or 100% according to the difficulty.', 'À chaque niveau, un héros contrôlé par l’IA peut gagner un deuxième point de caractéristique selon sa classe. La chance est de 0 %, 25 %, 50 %, 75 % ou 100 % selon la difficulté.'],
  ['AI team resources', 'Ressources partagées entre IA alliées', 'At the end of its turn, an AI player passes its resources to the next active AI player on the same team.', 'À la fin de son tour, une IA transmet ses ressources à la prochaine IA encore en jeu de son équipe.'],
  ['Capture war machines', 'Capture des machines de guerre', 'After a victory, capture surviving enemy ballistae, tents and carts if a matching slot is free.', 'Après une victoire, récupère les balistes, tentes et chariots ennemis qui ont survécu si leur emplacement est libre.'],
  ['Depleting mines', 'Mines épuisables', 'Owned mines lose one day of reserves after each day of production. Exhausted mines close.', 'Chaque jour de production consomme une journée de réserves. Les mines épuisées ferment.'],
  ['Neutral monster artifacts', 'Artefacts des monstres neutres', 'Some neutral stacks carry an artifact. Its rarity depends on the initial recruitment value of the stack.', 'Certains groupes neutres transportent un artefact. Sa rareté dépend du coût de recrutement initial du groupe.'],
  ['Neutral monster resources', 'Ressources des monstres neutres', 'After defeating a neutral group or letting it flee, collect treasure by spending up to 500 movement points.', 'Après avoir vaincu un groupe neutre ou l’avoir laissé fuir, ramasse son butin en dépensant jusqu’à 500 points de déplacement.'],
  ['Market of Time', 'Marché du temps', 'Visit the Market of Time to forget a secondary skill for 2,000 gold and 500 movement points.', 'Visitez le Marché du temps pour oublier une compétence secondaire contre 2 000 pièces d’or et 500 points de déplacement.'],
  ['Battle Academy', 'Académie de combat', 'Train attack, defense, or a combat skill, or buy the artifact of the day.', 'Entraînez l’attaque, la défense ou une compétence de combat, ou achetez l’artefact du jour.'],
  ['School of Wizardry', 'École de magie', 'Train magic attributes and skills, learn a spell, or copy a scroll into your spellbook.', 'Entraînez les attributs ou compétences magiques, apprenez un sort ou copiez un parchemin dans votre grimoire.'],
  ['Sorcery I: remote visits', 'Sorcellerie I : visites à distance', 'Expert Sorcery lets heroes visit visible sites from a distance. Right-click or long-press an eligible site.', 'La Sorcellerie experte permet de visiter certains sites visibles à distance. Faites un clic droit ou un appui long sur un site concerné.'],
  ['Karmic battles', 'Combats karmiques', 'Wandering monsters may gain battlefield reinforcements that scale with the hero’s previous karmic battles.', 'Les monstres errants peuvent recevoir des renforts en combat. Leur force augmente avec les combats karmiques déjà livrés par le héros.'],
  ['Piercing shot', 'Tir perforant', 'Marksmen become Crossbowmen and trade their second shot for a bolt that can hit an enemy behind the target. Archers and Crossbowmen ignore part of the target’s defense.', 'Les Arbalétriers deviennent des Archers à l’arbalète et remplacent leur second tir par un carreau qui peut toucher un ennemi derrière la cible. Les Archers et les Archers à l’arbalète ignorent une partie de la défense de la cible.'],
  ['Scouting III: espionage', 'Reconnaissance III : espionnage', 'Heroes with Scouting train a spy on leveling up. Order infiltration, reports, theft, sabotage or counter-espionage from the hero’s Skills tab.', 'Les héros qui connaissent la Reconnaissance forment un espion en montant de niveau. Ordonnez une infiltration, demandez un rapport ou lancez une mission de vol, de sabotage ou de contre-espionnage depuis l’onglet Compétences du héros.'],
  ['Bounty hunting', 'Chasse aux primes', 'Outlaw heroes may appear under a free banner. Defeat their leader to claim the reward or recruit them.', 'Des héros hors-la-loi peuvent apparaître sous une bannière libre. Battez leur chef pour toucher la prime ou le recruter.'],
];

const mapRuleModeIndex = 73;
const booleanChoices = [-1, 1, 0];
const mapRuleModeChoices = [-1, 0, 1, 2, 3, 4, 5];

function optionLabels(index, french) {
  if (index === mapRuleModeIndex) {
    return french
      ? ['Carte', 'Choix avec valeurs par défaut', 'Choix sans valeurs par défaut', 'Règles sélectionnées', 'Deux règles au hasard', 'Deux parmi la sélection', 'Aucune règle']
      : ['Map', 'Choose with defaults', 'Choose without defaults', 'Selected rules', 'Two random rules', 'Two from selection', 'No rules'];
  }
  return french ? ['Carte', 'Oui', 'Non'] : ['Map', 'On', 'Off'];
}

export function createWogOptions({menu, command, onChange}) {
  let form, formHost, formEvents, scrollAnchor, pending = null, timer, language, error = '';
  let previousLocation;
  const fields = [];
  function finish(message = '') {
    if(pending)scrollAnchor?.begin();
    clearTimeout(timer);
    pending = null;
    error = message;
  }
  function resizeFields(length) {
    for (const field of fields.splice(length)) {
      disposeMaterialRoot(field, false);
      field.remove();
    }
    const container = form.querySelector('.wog-rules');
    for (let index = fields.length; index < length; index++) {
      const field = document.createElement('fieldset');
      const values = index === mapRuleModeIndex ? mapRuleModeChoices : booleanChoices;
      renderMarkup(field, `<legend id="wog-rule-title-${index}"></legend><p class="lobby-help"></p>${radioChoicesMarkup({name:`wog-${index}`,labelledBy:`wog-rule-title-${index}`,className:"wog-rule-choices",choices:values.map(value=>({value,attributes:`data-wog-option="${index}"`}))})}`);
      fields.push(field);
      container.append(field);
      language = null;
    }
  }
  function unmount(preserveLocation) {
    if (!preserveLocation) previousLocation = undefined;
    if (!form) return;
    if (preserveLocation && formHost.isConnected) {
      previousLocation = {
        parent: formHost.parentElement,
        before: formHost.previousElementSibling,
        after: formHost.nextElementSibling,
        open: form.open,
      };
    }
    formEvents.abort();
    disposeMaterialRoot(formHost, false);
    formHost.remove();
    fields.length = 0;
    form = formHost = formEvents = scrollAnchor = undefined;
  }
  function mount() {
    if (form) unmount(false);
    const parent = menu.querySelector('.lobby-extra-options');
    const saved = previousLocation?.parent === parent ? previousLocation : undefined;
    form = createAccordion({parent,className:'wog-options lobby-panel',open:saved?.open,markup:'<summary></summary><div class="lobby-panel-body"><p class="lobby-help"></p><div class="wog-rules"></div><p class="wog-options-status" role="status"></p></div>'});
    formHost = form.parentElement;
    if (saved?.after?.parentElement === parent) saved.after.before(formHost);
    else if (saved?.before?.parentElement === parent) saved.before.after(formHost);
    previousLocation = undefined;
    formEvents = new AbortController();
    form.addEventListener('change', event => {
      const input = event.target.closest('input[data-wog-option]');
      if (!input || input.disabled || pending) return;
      const request = {index: Number(input.dataset.wogOption), value: Number(input.value)};
      pending = request;
      error = '';
      timer = setTimeout(() => {
        finish(getLanguage() === 'fr' ? 'Réglage non confirmé. Réessaie.' : 'Setting was not confirmed. Please retry.');
        onChange();
      }, 10000);
      onChange();
      command(109, request.index, request.value);
    }, {signal:formEvents.signal});
    scrollAnchor = createScrollAnchor(form);
    language = null;
  }
  return {
    get pending() { return pending !== null; },
    observe(state) {
      if (state.mode !== 'lobby') finish();
      else if (pending && state.wogOptions?.[pending.index] === pending.value) finish();
    },
    update(state, busy = false) {
      const visible = state.mode === 'lobby' && state.wogOptionsEditable && state.wogOptions?.length >= 6;
      if (!visible) {
        unmount(state.mode === 'lobby');
        return;
      }
      if (!form?.isConnected) mount();
      resizeFields(Math.min(state.wogOptions.length, rules.length));
      const feedbackChanged=form.getAttribute('aria-busy')!==String(!!pending);
      if(feedbackChanged)scrollAnchor.begin();
      const fr = getLanguage() === 'fr';
      if (language !== fr) {
        language = fr;
        form.querySelector('[data-ui-accordion-label]').textContent = 'Options WoG';
        form.querySelector('.lobby-panel-body > p').textContent = fr
          ? '« Carte » conserve les règles de son auteur. Ces choix concernent uniquement la nouvelle partie et sont enregistrés avec sa sauvegarde.'
          : '“Map” keeps the author’s rules. These choices apply only to the new game and are stored in its save.';
        fields.forEach((field, index) => {
          field.querySelector('legend').textContent = rules[index][fr ? 1 : 0];
          field.querySelector('p').textContent = rules[index][fr ? 3 : 2];
          const labels = optionLabels(index, fr);
          [...field.querySelectorAll('.ui-radio-label')].forEach((span, i) => { span.textContent = labels[i]; });
        });
      }
      fields.forEach((field, index) => {
        const disabled = busy || !!pending || !state.lobbyReady;
        if (field.disabled !== disabled) field.disabled = disabled;
        for (const input of field.querySelectorAll('input')) {
          const checked = Number(input.value) === (pending?.index === index ? pending.value : state.wogOptions[index]);
          if (input.checked !== checked) input.checked = checked;
          if (input.disabled !== disabled) input.disabled = disabled;
        }
      });
      syncMaterialFields(form);
      const status = form.querySelector('[role=status]');
      const message = error || (pending ? fr ? 'Application du réglage…' : 'Applying setting…' : fr ? 'Options à jour.' : 'Options up to date.');
      if (status.textContent !== message) status.textContent = message;
      const busyValue = String(!!pending);
      if (form.getAttribute('aria-busy') !== busyValue) form.setAttribute('aria-busy', busyValue);
      if(feedbackChanged)scrollAnchor.restore();
    },
  };
}
