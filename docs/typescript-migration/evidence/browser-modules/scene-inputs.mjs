import { drawPhase } from './battle-inputs.mjs'
import { sample } from './inputs.mjs'
import native from '../../../../tests/fixtures/browser-declarations/native-battle.json' with { type: 'json' }

export const recordedBattles = native.states
export const recordedBounds = native.bounds

const places = [
  [100, 100],
  [144, 100],
  [300, 200],
  [122, 142],
  [718, 196],
  [-40, 40],
  [900, 700],
  [300, -14],
  [300, 541],
  [0, 100],
]
const flags = [true, true, false, undefined, null, 0, 1, '']
const cellFields = {
  reachable: [true, true, false, 1],
  spellTarget: [true, true, false, false, 1],
  actionLabel: ['Attack', 'Attack', 'Cast Bless', 'Heal', 'Move', '', null],
  siegeTarget: [true, true, false],
  siegeWall: [true, true, true, false],
  wallPart: [0, 1, 2, 3, 4, 5, 6, 7, 7, 7],
  wallState: [-1, 0, 1, 1, 2, 2, 2, null],
  kind: [0, 0, 1, 4],
}
const unitFields = {
  id: [0, 1, 2, 3],
  stackId: [0, 1, 2, 3],
  enemy: flags,
  occupied: [null, [0, 1], [2], [99], [3, 4]],
  canShootAt: [true, true, false, 1],
  canMeleeAt: [true, true, false, 1],
}
const activeFields = {
  id: [0, 1, 2],
  key: [
    'core:archangel',
    'core:masterGenie',
    'wog.FirstAidTent',
    'core:ogreMage',
    'core:catapult',
    'core:pikeman',
    '',
    null,
  ],
  controlled: [true, true, true, false, null, 0],
  canHealOrBuff: [true, false, false, 1],
  abilities: [
    null,
    [],
    ['Peut soigner'],
    ['Vol', 'GUÉRISON'],
    ['Beneficial aura'],
    ['Résurrection'],
    ['Resurrect allies'],
    ['Aura bénéfique'],
    ['Soin'],
    ['Vol'],
  ],
}

export function createCanvas(log) {
  const settings = {}
  return new Proxy(settings, {
    get: (target, name) =>
      name in target
        ? target[name]
        : (...values) => {
            log.push([name, ...values])
          },
    set(target, name, value) {
      log.push(['set', name, value])
      target[name] = value
      return true
    },
  })
}

export const drawn = (paint) => (module) => {
  const log = []
  return [paint(module, createCanvas(log)), log]
}

export function drawPlace(random) {
  const [placeX, placeY] = random.pick(places)
  return { x: placeX, y: placeY }
}

export function drawNear(random) {
  const { x, y } = drawPlace(random)
  const offsets = [0, 0, 0, 9, 14, 15, 15.9, 16, -16, 21, -26]
  return { x: x + random.pick(offsets), y: y + random.pick(offsets) }
}

export const drawList = (random, make, limit) =>
  Array.from({ length: random.next(limit) }, (_item, index) => make(index))

export const drawSceneCell = (random) => (hex) => ({
  ...drawPlace(random),
  hex,
  ...sample(cellFields, random),
})

export const drawSceneUnit = (random) => () => ({
  ...drawPlace(random),
  ...sample(unitFields, random),
})

export function drawLayout(random) {
  return {
    x: random.pick([0, 0, 20, -10]),
    y: random.pick([0, 0, 15, 60]),
    w: random.pick([800, 800, 300]),
    h: random.pick([555, 555, 200]),
    dx: random.pick([0, 0, 12, 90]),
    dy: random.pick([0, 0, 30]),
    scale: random.pick([1, 0.4, 0.2, 0.75, 1.7, 3]),
  }
}

export const drawBoxes = (random) =>
  drawList(
    random,
    () => {
      const { x, y } = drawPlace(random)
      return { left: x - 40, right: x + 40, top: y - 60, bottom: y + 20 }
    },
    4,
  )

export function drawScene(random) {
  const orNothing = (values) =>
    random.next(12) ? values : random.pick([undefined, null])
  return {
    ...drawPhase(random),
    ...(random.next(2)
      ? {
          mode: 'battle',
          round: 1,
          canAct: true,
          manualControl: true,
          autoCombat: false,
          tacticsMode: false,
        }
      : {}),
    ...(random.next(2) ? { spellTargeting: false } : {}),
    battleCells: orNothing(drawList(random, drawSceneCell(random), 14)),
    battleUnits: orNothing(drawList(random, drawSceneUnit(random), 7)),
    ...sample(
      {
        activeStack: [0, 1, 2, 3, 9],
        creatureCanCast: [true, false, false, 1],
        creatureSpellTargeting: [true, false, false],
        focus: [null, { x: 80, y: 406 }],
        battleCamera: [null, {}, { active: false }, { active: true }],
      },
      random,
    ),
    activeUnit: random.pick([
      undefined,
      null,
      ...Array(6).fill(sample(activeFields, random)),
    ]),
  }
}
