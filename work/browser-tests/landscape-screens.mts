const unit = {
  id: 1,
  name: 'Pixie',
  count: 12,
  attack: 2,
  defense: 2,
  health: 4,
  speed: 8,
  damageMin: 1,
  damageMax: 2,
  cost: [0, 0, 0, 0, 0, 0, 40],
}
const close = ['button', 'Fermer']
const buttons = (...names: (string | RegExp)[]) =>
  names.map((name) => ['button', name])
const hero = {
  id: 1,
  name: 'Hero',
  owned: true,
  primarySkills: [1, 2, 3, 4],
  commanderIcon: 0,
  slots: Array.from({ length: 19 }, (_entry, slot) => ({ slot })),
}

export const sharedState = {
  turn: true,
  day: 1,
  resources: [10, 10, 10, 10, 10, 10, 10000],
  heroId: 1,
  heroName: 'Hero',
  heroes: [{ id: 1, name: 'Hero' }],
  towns: [{ index: 0, name: 'Castle' }],
}

const adventureScreens = [
  {
    name: 'map',
    scene: [0, 0.5, 1],
    kingdom: true,
    state: {
      mode: 'map',
      mapOverview: { rect: { x: 635, y: 27, w: 144, h: 144 } },
    },
    right: buttons(/Marcher$/, /Fin tour$/),
    left: buttons('Recentrer sur le héros', 'Recentrer sur le château'),
  },
  {
    name: 'town',
    scene: [0.5],
    kingdom: true,
    state: { mode: 'town', townName: 'Castle', buildings: [] },
    right: buttons('Construire', 'Retour', 'Autres actions'),
  },
  {
    name: 'battle',
    scene: [0.5],
    state: {
      mode: 'battle',
      round: 1,
      canAct: true,
      canAutoCombat: true,
      canRetreat: true,
      activeStack: 1,
      activeUnit: unit,
      battleUnits: [{ ...unit, stackId: 1, x: 102, y: 196, enemy: false }],
      battleCells: [],
    },
    right: buttons(
      'Déplacer',
      '⛨ Défendre',
      'Changer la vue du combat',
      'Activer l’autocombat',
    ),
  },
  {
    name: 'menu',
    title: 'Le royaume des Goonks',
    state: { mode: 'menu' },
    right: buttons('Nouvelle aventure', 'Charger une partie', 'Mode campagne'),
  },
  {
    name: 'lobby',
    title: 'Ton aventure',
    state: { mode: 'lobby', maps: [], lobbyReady: true, selectedMap: 'Goonks' },
    right: [...buttons('Commencer l’aventure'), close],
  },
]

const managementScreens = [
  {
    name: 'hero',
    title: 'Hero',
    kingdom: true,
    state: { mode: 'hero', heroWindow: hero },
    right: [
      ...buttons('Ouvrir le commandant'),
      ['combobox', 'Rubrique de la fiche du héros'],
      close,
    ],
  },
  {
    name: 'fort',
    railStart: 0.54,
    title: 'Salle de recrutement',
    kingdom: true,
    state: {
      mode: 'fort',
      armies: [],
      buildings: [],
      fortFamilies: [
        {
          level: 0,
          count: 12,
          variants: [
            { ...unit, key: '', icon: '', level: 0, built: true, rank: 0 },
          ],
        },
      ],
      previewUnits: [],
    },
    right: [
      ...buttons(
        'Recruter 1',
        'Fiche',
        'Tout recruter',
        'Réduire la quantité',
        'Augmenter la quantité',
        'Max',
      ),
      close,
    ],
  },
  {
    name: 'creature',
    kingdom: true,
    state: { mode: 'creature', creatureUnit: unit, previewUnits: [unit] },
    right: [close],
  },
  {
    name: 'guild',
    title: 'Tour de magie',
    state: {
      mode: 'mage-guild',
      mageGuild: { town: 1, levels: 5, built: 1, spells: [] },
    },
    right: [
      ...buttons('Vue classique'),
      ['combobox', 'Niveau de magie'],
      close,
    ],
  },
]

const exchangeScreens = [
  {
    name: 'spellbook',
    kingdom: true,
    state: {
      mode: 'spellbook',
      spellbook: {
        readOnly: false,
        scrollable: false,
        mana: 10,
        manaLimit: 20,
        page: 0,
        pages: 1,
        school: -1,
        inCombat: false,
        combatSpells: false,
        spells: [
          {
            id: 15,
            name: 'Magic Arrow',
            description: 'Deals damage.',
            cost: 5,
            level: 1,
            enabled: true,
          },
        ],
      },
    },
    right: [
      ['tab', 'Sorts d’aventure'],
      ['tab', 'Sorts de combat'],
      ...buttons('Lancer le sort · 5 mana'),
      close,
    ],
  },
  {
    name: 'market',
    title: 'Marché',
    kingdom: true,
    state: {
      mode: 'market',
      resourceTypes: [],
      marketQuotes: [[0, 1, 1, 1]],
    },
    right: [
      ...buttons(
        'Classique',
        'Échanger',
        'Moins de lots',
        'Plus de lots',
        'Max',
      ),
      close,
    ],
  },
  {
    name: 'tavern',
    scrolling: ['Rumeur'],
    title: 'Taverne',
    kingdom: true,
    state: {
      mode: 'dialog',
      dialogKind: 'tavern',
      tavern: { cost: 2500, canRecruit: true, rumor: 'Rumor' },
      tavernHeroes: {
        0: { id: 31, name: 'Melodia', className: 'Druid', level: 1 },
        1: { id: 32, name: 'Ryland', className: 'Ranger', level: 1 },
      },
    },
    right: [...buttons('Rumeur'), close],
    left: buttons('Recruter Melodia', 'Recruter Ryland'),
  },
  {
    name: 'exchange',
    title: 'Échange entre héros',
    state: {
      mode: 'hero-exchange',
      heroExchange: {
        heroes: [0, 1].map((index) => ({
          id: index,
          name: 'Hero ' + index,
          owned: true,
          slots: [],
          army: { slots: [], needsLastStack: true },
        })),
      },
    },
    right: [close],
    left: [
      ['tab', 'Équipement'],
      ['tab', 'Troupes'],
    ],
  },
]

export const landscapeScreens = [
  ...adventureScreens,
  ...managementScreens,
  ...exchangeScreens,
]
