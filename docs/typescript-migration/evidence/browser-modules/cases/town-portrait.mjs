import { townBuildingArt } from '../../../../../web/town/building-art.mjs'
import { describe, series, speak } from '../dom-inputs.mjs'
import { createRandom, sample } from '../inputs.mjs'
import {
  playScreen,
  pressSomething,
  recordedContext,
  takeSteps,
} from '../screen-play.mjs'
import { settle } from '../virtual-clock.mjs'

const levels = [1, 2, 3, 4, 5, 6, 7, 8]
const goonkKeys = [
  'fort citadel castle mageGuild1 mageGuild2 mageGuild3 mageGuild4 mageGuild5',
  'grail villageHall townHall cityHall capitol marketplace blacksmith tavern',
  'special1 special2 special3 resourceSilo ship shipyard unknown',
  ...levels.map((level) =>
    ['Lvl', 'UpLvl', 'Up2Lvl', 'Up3Lvl']
      .map((name) => `dwelling${name}${level}`)
      .join(' '),
  ),
].flatMap((names) => names.split(' '))
const factions = ['goonk', ...Object.keys(townBuildingArt)]
const keysOf = (faction) =>
  faction === 'goonk'
    ? goonkKeys
    : [
        ...Object.keys(townBuildingArt[faction]),
        'dwellingLvl8',
        'dwellingUpLvl8',
        'unknown',
      ]
const sizes = [
  [390, 700],
  [320, 470],
  [768, 1000],
  [90, 60],
]

function drawBuildings(random, faction) {
  const { next, pick } = random
  const count = next(28)
  const keys = keysOf(faction)
  const regular = Array.from({ length: count }, (_building, index) => {
    const key = pick(keys)
    return {
      id: index,
      key: pick([`${faction}:${key}`, `core:${key}`, key]),
      ...sample(
        {
          name: ['{Hall} & <1>', 'Fort', 'Mage Guild'],
          built: [true, true, true, false],
          baseId: [next(count), index, -1],
          upgradeId: [next(count), -1, null],
        },
        random,
      ),
    }
  })
  if (next(3)) return regular
  const built = pick([true, false])
  return [
    ...regular,
    { id: 150, key: 'core:dwellingLvl8', built, baseId: 150 },
    {
      id: 151,
      key: 'core:dwellingUpLvl8',
      built: pick([true, false]),
      baseId: 150,
      upgradeId: 150,
      unlocksCreature: pick([undefined, null, { id: 9 }]),
    },
  ]
}

function drawState(random) {
  const { pick } = random
  const faction = pick(factions)
  return {
    mode: pick(['town', 'town', 'town', 'town', 'map']),
    townFaction: pick([
      faction === 'goonk' ? 'goonk:goonk' : `core:${faction}`,
      faction === 'goonk' ? 'goonk:goonk' : faction,
      undefined,
      'mod:other',
    ]),
    buildings: pick([
      undefined,
      ...Array(9).fill(drawBuildings(random, faction)),
    ]),
    recruits: pick([
      undefined,
      [],
      [
        { id: 5, level: 7 },
        { id: 6, level: 7, variant: 1 },
        { id: 7, level: 3, variant: 4 },
      ],
      [{ id: 'five', level: 7 }],
    ]),
  }
}

class TownPicture extends EventTarget {
  static all = []
  static answers = () => 'load'
  complete = false
  naturalWidth = 0
  naturalHeight = 0
  tagName = 'IMG'
  constructor() {
    super()
    TownPicture.all.push(this)
    this.answer = TownPicture.answers()
    if (this.answer === 'old') this.decode = undefined
  }
  decode() {
    return this.answer === 'broken'
      ? Promise.reject(new Error('decode'))
      : Promise.resolve()
  }
  get name() {
    return this.src.split('/town/').at(-1)
  }
  finish() {
    if (this.complete) return
    this.complete = true
    if (this.answer !== 'error') this.naturalWidth = this.naturalHeight = 200
    this.dispatchEvent(new Event(this.answer === 'error' ? 'error' : 'load'))
  }
}

function play(module, seed) {
  const random = createRandom(seed * 2654435)
  const { next, pick } = random
  speak(random)
  TownPicture.all = []
  TownPicture.answers = () =>
    pick(['load', 'load', 'load', 'load', 'old', 'broken', 'error'])
  return playScreen(
    '<div class="mobile-play"><canvas></canvas></div>',
    async ({ stage, journal }) => {
      const scene = stage.querySelector('canvas')
      let state = drawState(random)
      const portrait = module.createTownPortrait({
        root: stage,
        scene,
        asset: (path) =>
          path.includes('outline-fort') ? undefined : `assets/town/${path}`,
        command: (...request) => journal.push(request),
        getState: () => state,
      })
      const ctx = recordedContext(scene, journal)
      let size = pick(sizes)
      const paint = () => {
        journal.push(
          portrait.paint(ctx, ...size, state, next(12)),
          { ...stage.dataset },
          describe(stage),
        )
      }
      const finish = () => {
        for (const picture of [...TownPicture.all]) picture.finish()
      }
      paint()
      finish()
      await settle()
      paint()
      await takeSteps(12, random, [
        paint,
        paint,
        finish,
        finish,
        () => journal.push(portrait.prepare(state, ...pick([[], [false]]))),
        () => (state = drawState(random)),
        () => (state = { ...state, mode: 'town' }),
        () => (state = structuredClone(state)),
        () => (size = pick(sizes)),
        () => speak(random),
        () => portrait.highlight(pick([undefined, null, next(20), next(20)])),
        () => {
          pressSomething(stage, random)
          paint()
        },
        () => {
          const [...buttons] = stage.querySelectorAll('button')
          if (!buttons.length) return
          const type = pick(['pointerenter', 'pointerleave', 'focus', 'blur'])
          pick(buttons).dispatchEvent(new Event(type))
          paint()
        },
      ])
      journal.push(TownPicture.all.map(({ name }) => name))
    },
    {
      Image: TownPicture,
      AbortController: document.defaultView.AbortController,
    },
  )
}

export default function* townPortraitCases() {
  const random = createRandom(77)
  const { pick } = random
  for (let index = 0; index < 4000; index++) {
    const state = drawState(random)
    const faction = pick(factions)
    const buildings = drawBuildings(random, faction)
    const size = pick(sizes)
    const minimumRowHeight = pick([0, 44, 90])
    const asset = (path) => (path.includes('card') ? pick(['', 'card']) : path)
    yield [
      `layout ${index}`,
      (module) => [
        module.isGoonkTown(state),
        module.portraitTownFaction(state),
        module.supportsTownPortrait(state),
        module.eighthTownRecruitment(state),
        module.eighthTownViewport(...size),
        module.townPortraitBuildings(...size, buildings),
        module.factionPortraitBuildings(...size, buildings, faction),
        module.factionPortraitBuildings(...size, buildings, faction, {
          minimumRowHeight,
        }),
      ],
    ]
    const known = asset('card') || undefined
    yield [
      `card ${index}`,
      (module) =>
        [...buildings, {}].map((building) =>
          module
            .townBuildingCardImage(state, building, (path) =>
              path.includes('card') ? known : path,
            )
            ?.split('/web/')
            .at(-1),
        ),
    ]
  }
  yield ['no buildings', (module) => module.townPortraitBuildings(390, 700)]
  yield* series(500, play)
}
