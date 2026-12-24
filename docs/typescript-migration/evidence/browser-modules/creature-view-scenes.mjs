import {
  changeView,
  createCreature,
  createView,
} from './creature-view-inputs.mjs'
import { send } from './dom-inputs.mjs'

const ranks = Array.from({ length: 11 }, (_item, rank) => ({
  rank,
  threshold: rank * 1250,
  bonuses: rank % 2 ? ['Haste', '{Fly}'] : [],
  stats: {
    attack: 5 + rank,
    defense: 6,
    damageMin: 1,
    damageMax: 3 + rank,
    health: 10,
    speed: 4,
  },
}))

const createVeteran = (random) => ({
  ...createCreature(random),
  id: random.pick([1, 2]),
  inCombat: true,
  shooter: random.pick([true, true, false]),
  currentHealth: random.pick([3, undefined]),
  remainingShots: random.pick([0, 7]),
  remainingRetaliations: random.pick([1, 2]),
  experienceEnabled: true,
  experienceRank: random.pick([0, 1, 2, 9, 10]),
  experiencePerUnit: random.pick([0, 700, 1300, 26000]),
  experienceRanks: ranks,
})

const inMode = (random, mode, unit = createCreature(random)) => ({
  ...createView(random),
  mode,
  creatureUnit: unit,
  recruitUnit: unit,
})

const battle = {
  view: (random) => ({
    ...inMode(random, 'creature', createVeteran(random)),
    creatureUpgrades: [],
  }),
  change: (random, state) => ({
    ...state,
    mode: random.next(5) ? 'creature' : 'map',
    creatureUnit: random.next(3)
      ? { ...state.creatureUnit, remainingShots: random.next(9) }
      : createVeteran(random),
  }),
  steps: ({ press }) => [
    () => press('[data-creature-tab]'),
    () => press('[data-creature-tab]'),
    () => press('[data-presentation-close]'),
  ],
}

const purchase = {
  view: (random) => inMode(random, 'recruit'),
  change: (random, state) =>
    random.next(2)
      ? {
          ...state,
          mode: random.pick(['recruit', 'recruit', 'creature', 'map']),
        }
      : { ...changeView(random, state), mode: 'recruit' },
  steps: ({ press, all }) => [
    () => press('[data-variant]'),
    () => press('[data-presentation-close]'),
    () => {
      const [text] = all('.recruit-description')
      if (text) text.scrollTop = 30
    },
  ],
}

const createGallery = (random) => {
  const state = inMode(random, 'fort')
  const variants = (state.fortFamilies ?? []).flatMap((family) => [
    ...family.variants,
  ])
  return {
    ...state,
    previewUnits: variants.slice(random.next(2)).map((unit) => ({
      ...unit,
      preview: random.pick([
        { x: 1, y: 2, w: 30, h: 40 },
        { x: 1, w: 0 },
        null,
      ]),
      previewAtlas: random.pick([undefined, true]),
      previewKey: random.pick([undefined, 'one']),
    })),
  }
}

const sizes = [
  [20, 30, 40, 40],
  [20, 30, 60, 44],
  [20, 30, 0.5, 44],
  [20, 30, 40, 0.5],
  [20, 30, 1, 1],
]

const gallery = {
  isReady: true,
  view: createGallery,
  change: (random, state) =>
    random.next(4)
      ? { ...state, turn: !state.turn, mode: random.next(4) ? 'fort' : 'map' }
      : createGallery(random),
  steps({ random, all, paint, stage }) {
    const { next, pick } = random
    const paintAgain = () => {
      const canvas = pick(all('canvas'))
      if (canvas) canvas.dataset.box = JSON.stringify(pick(sizes))
      paint()
    }
    const signal = (name, target) => () => {
      paint()
      if (target()) send(target(), name)
      paintAgain()
    }
    const inside = () => stage.querySelector('.creature-presentation *')
    return [
      paintAgain,
      paintAgain,
      signal('scroll', inside),
      signal('pointerup', inside),
      signal('focusin', inside),
      signal('click', inside),
      signal('resize', () => window),
      () => {
        window.goonkPortraitVersion = 1 + next(2)
        paintAgain()
      },
      () => {
        window.goonkPortraitAtlas = { name: `portraits ${next(3)}` }
        paintAgain()
      },
      () => all('.hall-family,.hall-form').at(-1)?.click(),
    ]
  },
}

export const scenes = { battle, purchase, gallery }
