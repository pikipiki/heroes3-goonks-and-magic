import { escapeUI } from './ui/primitives.mjs'
import { artifactPieceName } from './advanced-classes-locales.mjs'

const setNames = {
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

const statNames = {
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

const flatStats = new Set([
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

const uniqueEffects = {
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

const roleEffects = {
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

function namedEffect({ key, amount }, language, commander = false) {
  const french = language === 1
  if (key === 'extraCast')
    return amount === 100
      ? french
        ? 'Un lancer supplémentaire par combat'
        : 'One extra cast per battle'
      : french
        ? '50 % de chance de gagner un lancer supplémentaire'
        : '50% chance of one extra cast'
  if (key === 'extraAttack')
    return french
      ? '25 % de chance d’attaquer une seconde fois'
      : '25% chance of an extra attack'
  const label = statNames[key]?.[language]
  if (!label) return uniqueEffects[key]?.[language]
  const signed = new Intl.NumberFormat(french ? 'fr-FR' : 'en-US', {
    signDisplay: 'always',
  }).format(amount)
  const suffix =
    flatStats.has(key) && (!commander || key === 'flatSpeed')
      ? ''
      : french
        ? ' %'
        : '%'
  return `${label} ${signed}${suffix}`
}

function effectList(effects, language) {
  return `<ul>${effects.map((effect) => `<li>${escapeUI(namedEffect(effect, language))}</li>`).join('')}</ul>`
}

function setCard(set, language) {
  const french = language === 1
  const heading = setNames[set.key][language]
  const pieces = set.pieces
    .map((piece) => {
      const status = piece.equipped
        ? french
          ? 'Équipé'
          : 'Equipped'
        : piece.owned
          ? french
            ? 'Dans le sac'
            : 'In backpack'
          : french
            ? 'À trouver'
            : 'Missing'
      return `<li>${escapeUI(artifactPieceName(piece.name, french))} <span class="artifact-set-card__status">${status}</span></li>`
    })
    .join('')
  const activeEffects = set.active ?? []
  const active = activeEffects.length
    ? effectList(activeEffects, language)
    : `<p>${french ? 'Aucun bonus d’ensemble actif.' : 'No active set bonus.'}</p>`
  const changedEffects = (set.next ?? []).filter(
    (effect) =>
      !activeEffects.some(
        (activeEffect) =>
          activeEffect.key === effect.key &&
          activeEffect.amount === effect.amount,
      ),
  )
  const next = changedEffects.length
    ? `<section><h4>${french ? `Nouveaux totaux à ${set.nextCount} pièces` : `Changed totals at ${set.nextCount} pieces`}</h4>${effectList(changedEffects, language)}</section>`
    : ''
  return `<article class="artifact-set-card" translate="no">
   <h3 class="ui-card-title">${heading}</h3>
   <details><summary>${french ? `${set.equipped}/${set.pieces.length} pièces équipées` : `${set.equipped}/${set.pieces.length} equipped`}</summary><ul>${pieces}</ul></details>
   <div class="artifact-set-card__tiers">
    <section><h4>${french ? 'Bonus actuels' : 'Current bonuses'}</h4>${active}</section>${next}
   </div>
  </article>`
}

export function artifactSetsMarkup(sets, french) {
  return `<div class="artifact-set-list">${sets.map((set) => setCard(set, Number(french))).join('')}</div>`
}

export function careerEffectsMarkup(career, french) {
  if (!career) return ''
  const language = Number(french)
  const modifiers = (career.stats ?? []).map((effect) =>
    namedEffect(effect, language, true),
  )
  const growing = career.growth
    ?.map((key) => statNames[key][language])
    .join(', ')
  const unique = roleEffects[career.role]?.[language]
  return `<span class="career-effects">
   <span>${french ? 'Profil de départ' : 'Starting profile'} · ${escapeUI(modifiers.join(' · '))}</span>
   ${growing ? `<span>${french ? 'Progresse avec les éliminations' : 'Improves with kills'} · ${escapeUI(growing)}</span>` : ''}
   ${unique ? `<span>${escapeUI(unique)}</span>` : ''}
  </span>`
}
