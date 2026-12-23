import {
  screenCases,
  stateFor,
  supplementalScreenSuites,
} from './material-screen-cases.mjs'

export const wording = {
  fr: {
    app: 'Heroes Goonk tactile',
    close: 'Fermer',
    back: 'Retour',
    sheet: 'Fiche du héros',
    section: 'Rubrique de la fiche du héros',
    tabs: ['Armée · 1', 'Équipement', 'Rééquilibrer', 'Sac · 0', 'Compétences'],
    classic: 'Classique',
    choices: ['Carte', 'Château', 'Difficulté'],
    players: /^Joueurs sur la nouvelle carte/,
    generator: 'Générateur de carte aléatoire',
    more: 'Autres actions',
    armies: 'Armées',
    castles: 'Recentrer sur le château',
    worn: 'Objets équipés',
    increase: 'Augmenter le nombre de joueurs',
    available: 'Ressources disponibles',
    kingdom: 'Ressources du royaume',
    recruits: 'Recrues',
  },
  en: {
    app: 'Heroes Goonk touch interface',
    close: 'Close',
    back: 'Back',
    sheet: 'Hero sheet',
    section: 'Hero sheet section',
    tabs: ['Army · 1', 'Equipment', 'Rebalance', 'Backpack · 0', 'Skills'],
    classic: 'Classic',
    choices: ['Map', 'Castle', 'Difficulty'],
    players: /^Players on the new map/,
    generator: 'Random map generator',
    more: 'More actions',
    armies: 'Armies',
    castles: 'Centre on castle',
    worn: 'Worn artefacts',
    increase: 'Increase Players on the new map',
    available: 'Available resources',
    kingdom: 'Kingdom resources',
    recruits: 'Recruits',
  },
}
export const landscape = { width: 844, height: 390 }
export const portrait = { width: 390, height: 844 }
export const towns = ['Steadwick', 'Brettonia'].map((name, index) => ({
  index,
  id: index + 1,
  name,
}))
export const square = { width: 600, height: 600 }
export const railScreen =
  /^(setup|load|message|reward|blacksmith|creature(-upgrades)?|commander(-tree)?|(hall|hero(?!-exchange)|tavern|market|mage-guild|thieves|campaign-score)(-.+)?|campaign-media-(bitmap|movie))$/
export const cases = [
  ...screenCases,
  ...Object.values(supplementalScreenSuites).flat(),
]
export const caseState = (screen, change = {}) => ({
  ...stateFor(cases.find(([title]) => title === screen)),
  ...change,
})
export const exits = {
  setup: 0,
  load: 0,
  'mage-guild': 0,
  blacksmith: 0,
  message: 0,
  'thieves-rankings': 1,
  tavern: 40,
  creature: 43,
  hall: 43,
  commander: 43,
  'hero-army': 63,
  market: 74,
}
