export type LocalizedName = readonly [english: string, french: string]
type LocalizedNames = Readonly<Record<string, LocalizedName>>

export const setNames: LocalizedNames = {
  dragon: ["Dragon's Fire", 'Feu du dragon'],
  elemental: ['Elemental Unity', 'Unité élémentaire'],
  wizard: ['Wizard’s Knowledge', 'Savoir du magicien'],
  champion: ['Champion’s Honor', 'Honneur du champion'],
  adventurer: ['Adventurer’s Fidelity', 'Fidélité de l’aventurier'],
  light: ['Priest of Light', 'Prêtre de la lumière'],
  dark: ['Priest of Darkness', 'Prêtre des ténèbres'],
  venom: ['Basilisk Venom', 'Venin du basilic'],
  resistance: ['Resistance', 'Résistance'],
  pegasus: ['Pegasus Harness', 'Harnais du pégase'],
  archdevil: ['Archdevil’s Suite', 'Parure de l’archidiable'],
  alliance: ['Angelic Alliance', 'Alliance angélique'],
  battleMage: ['Battle Mage’s War Dress', 'Tenue du mage de guerre'],
  scouting: ['Scouting', 'Éclaireur'],
  warrior: ['Warrior’s Set', 'Ensemble du guerrier'],
  mage: ['Mage’s Set', 'Ensemble du mage'],
  adventurerClass: ['Adventurer’s Set', 'Ensemble de l’aventurier'],
}

export const statNames: LocalizedNames = {
  attack: ['Attack', 'Attaque'],
  defense: ['Defense', 'Défense'],
  damage: ['Damage', 'Dégâts'],
  health: ['HP', 'PV'],
  speed: ['Speed', 'Vitesse'],
  power: ['Spell Power', 'Puissance'],
  knowledge: ['Knowledge', 'Connaissance'],
  magic: [
    'Commander spell power and duration',
    'Puissance et durée des sorts du commandant',
  ],
  flatSpeed: ['Speed points', 'Points de vitesse'],
  morale: ['army morale', 'moral de l’armée'],
  healthPercent: ['army HP', 'PV de l’armée'],
  enemyLuck: ['enemy luck', 'chance ennemie'],
  enemyMorale: ['enemy morale', 'moral ennemi'],
  commanderStats: ['commander stats', 'caractéristiques du commandant'],
  spellDamage: ['spell damage', 'dégâts des sorts'],
  fireSpellDamage: [
    'Fireball, Inferno, Armageddon, Land Mine and Fire Wall damage',
    'dégâts de Boule de feu, Inferno, Armageddon, Mines et Mur de feu',
  ],
  earthSpellDamage: [
    'Implosion, Meteor Shower and Death Ripple damage',
    'dégâts d’Implosion, Pluie de météores et Onde mortelle',
  ],
  destroyUndead: [
    'Destroy Undead damage',
    'dégâts de Destruction des morts-vivants',
  ],
  deathRipple: ['Death Ripple damage', 'dégâts d’Onde mortelle'],
  magicCriticalChance: ['spell crit chance', 'chance de critique magique'],
  physicalCriticalChance: ['melee crit chance', 'chance de critique en mêlée'],
  criticalDamage: [
    'spell and melee crit damage',
    'dégâts des critiques magiques et de mêlée',
  ],
  magicCriticalDamage: ['spell crit damage', 'dégâts des critiques magiques'],
  physicalCriticalDamage: [
    'melee crit damage',
    'dégâts des critiques en mêlée',
  ],
  enemyMagicCriticalChance: [
    'enemy spell crit chance',
    'chance de critique magique ennemie',
  ],
  enemyMagicCriticalDamage: [
    'enemy spell crit damage',
    'dégâts des critiques magiques ennemis',
  ],
  slowestSpeed: [
    'speed for the slowest stack',
    'vitesse pour la troupe la plus lente',
  ],
  attackDamage: ['flat damage per attack', 'dégâts fixes par attaque'],
  resurrection: ['HP restored by Resurrection', 'PV rendus par Résurrection'],
  animateDead: [
    'HP restored by Animate Dead',
    'PV rendus par Animation des morts',
  ],
  resistSpell: [
    'chance to resist hostile spells',
    'chance de résister aux sorts hostiles',
  ],
  reduceMagic: [
    'incoming spell damage reduction',
    'réduction des dégâts magiques reçus',
  ],
}

export const flatStats = new Set([
  'attack',
  'defense',
  'damage',
  'health',
  'speed',
  'power',
  'knowledge',
  'flatSpeed',
  'morale',
  'enemyLuck',
  'enemyMorale',
  'slowestSpeed',
  'attackDamage',
])

export const uniqueEffects: LocalizedNames = {
  bless: [
    'Casts Bless on allied troops at battle start',
    'Lance Bénédiction sur les alliés au début du combat',
  ],
  curse: [
    'Casts Curse on enemies at battle start',
    'Lance Malédiction sur les ennemis au début du combat',
  ],
  poison: [
    'Poisons enemies for 2 rounds at battle start',
    'Empoisonne les ennemis pendant 2 rounds au début du combat',
  ],
  mirrorAndProtection: [
    'Grants Magic Mirror and a random elemental protection at battle start',
    'Applique Miroir magique et une protection élémentaire aléatoire au début du combat',
  ],
  classSets: [
    'Can find pieces from all three class sets',
    'Permet de trouver les pièces des trois ensembles de classe',
  ],
  victoryScaling: [
    'Crit bonuses grow with victories while wearing the set',
    'Les critiques progressent avec les victoires obtenues avec l’ensemble',
  ],
}

export const roleEffects: LocalizedNames = {
  1: [
    'At mastery, a 1 in 3 chance of an extra melee attack.',
    'À la maîtrise, 1 chance sur 3 d’attaquer deux fois en mêlée.',
  ],
  2: [
    'At mastery, a 1 in 3 chance of an extra shot when making a ranged attack.',
    'À la maîtrise, 1 chance sur 3 de tirer deux fois lors d’une attaque à distance.',
  ],
  4: [
    'At mastery, +15 points to the hero’s spell crit chance.',
    'À la maîtrise, +15 points à la chance de critique magique du héros.',
  ],
  7: [
    'At mastery, one additional attack.',
    'À la maîtrise, une attaque supplémentaire.',
  ],
  11: [
    'More damage against tier 7 and higher, growing with kills. 25% chance of an extra attack.',
    'Dégâts accrus contre les créatures de niveau 7 et plus, en fonction des éliminations. 25 % de chance d’attaquer une seconde fois.',
  ],
  12: [
    'Adds damage based on the target stack’s HP. The percentage grows with kills.',
    'Ajoute des dégâts selon les PV de la troupe ciblée. Le pourcentage augmente avec les éliminations.',
  ],
  13: [
    'Retaliations deal more damage as the commander earns kills.',
    'Les dégâts de riposte augmentent avec les éliminations du commandant.',
  ],
  14: [
    'At mastery, +10 points to the hero’s spell crit chance.',
    'À la maîtrise, +10 points à la chance de critique magique du héros.',
  ],
  17: [
    'One additional attack, or two at mastery.',
    'Une attaque supplémentaire, ou deux à la maîtrise.',
  ],
  18: [
    'At mastery, adds 20 points to the stat modifiers.',
    'À la maîtrise, ajoute 20 points aux modificateurs de caractéristiques.',
  ],
  19: [
    'At mastery, adds 20 points to the stat modifiers.',
    'À la maîtrise, ajoute 20 points aux modificateurs de caractéristiques.',
  ],
  21: [
    'More damage against undead, growing with kills. 25% chance of an extra attack.',
    'Dégâts accrus contre les morts-vivants, en fonction des éliminations. 25 % de chance d’attaquer une seconde fois.',
  ],
  27: [
    'Deals more damage the farther the commander moves before striking. At mastery, one additional attack.',
    'Les dégâts augmentent avec la distance parcourue avant la frappe. À la maîtrise, une attaque supplémentaire.',
  ],
  28: [
    'At mastery, adds 20 points to the stat modifiers.',
    'À la maîtrise, ajoute 20 points aux modificateurs de caractéristiques.',
  ],
  29: [
    'Kills grant random stat improvements.',
    'Les éliminations donnent des améliorations de caractéristiques aléatoires.',
  ],
}
