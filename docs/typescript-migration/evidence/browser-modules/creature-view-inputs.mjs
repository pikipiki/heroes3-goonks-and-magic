import { sample } from './inputs.mjs'
import { createState } from './recruitment-inputs.mjs'

const names = ['Imp & <b>', 'Pikeman', '"Archer"', '', null, undefined]
const amounts = [undefined, null, 0, 1, 2, 5, 12, -1]
const flags = [undefined, null, true, false]
const keys = [undefined, '', 'goonk:bubu', 'pikeman', 'core:unknown']
const costs = [undefined, [], [0, 0, 0, 0, 0, 0, 1500], [2, 0, 1, 0, 0, 0, 90]]
const texts = [undefined, null, [], ['{Fly} & <i>', 'Fast'], ['One']]
const rects = [
  { x: 0, y: 20, w: 30, h: 40 },
  { x: 100, y: 60, w: 50, h: 20 },
  { x: 1, y: 1, w: 0, h: 4 },
  null,
  undefined,
]
const statNames = ['attack', 'defense', 'damageMin', 'damageMax']
const allStats = [...statNames, 'health', 'speed']
const statsOf = (random, choices) =>
  sample(Object.fromEntries(allStats.map((name) => [name, choices])), random)

function createRanks({ next, pick }) {
  const ranks = Array.from({ length: pick([1, 2, 3, 11]) }, (_item, rank) => ({
    rank,
    threshold: pick([rank * 1250, rank * 1250, undefined]),
    bonuses: pick(texts),
    stats: Object.fromEntries(
      allStats.map((name) => [name, 10 + rank * next(3)]),
    ),
  }))
  return pick([ranks, ranks, ranks, ranks.slice(1), null, undefined])
}

const createExperience = (random) => ({
  experienceEnabled: random.pick([undefined, true, true, false]),
  experienceRank: random.pick([0, 1, 1, 2, 9, 10, null, undefined]),
  experiencePerUnit: random.pick([0, 700, 1300, 26000, null]),
  experienceToNextRank: random.pick([undefined, 10]),
  experienceBonuses: random.pick(texts),
  experienceRanks: createRanks(random),
})

export function createCreature(random) {
  const { next, pick } = random
  return {
    id: pick([1, 1, 2, 3, 4]),
    name: pick(names),
    ...statsOf(random, [undefined, null, 0, 7, 25]),
    ...sample(
      {
        key: keys,
        count: amounts,
        growth: amounts,
        cost: costs,
        description: [undefined, '', 'Lives <here> & there'],
        abilities: texts,
        shooter: flags,
        inCombat: flags,
        currentHealth: amounts,
        remainingShots: amounts,
        remainingRetaliations: amounts,
        nativeFlags: [
          undefined,
          null,
          {},
          { flying: true, undead: true },
          { flying: false, nonLiving: true },
        ],
        spellEffects: [
          undefined,
          [],
          [
            { name: 'Haste <1>', turns: 2 },
            { name: 'Curse', turns: 0 },
            { turns: -1 },
          ],
        ],
      },
      random,
    ),
    ...(next(3) ? createExperience(random) : {}),
  }
}

const createPreview = (random, unit) => ({
  ...(unit ?? createCreature(random)),
  id: random.pick([unit?.id, 1, 2, 3, 4]),
  ...sample(
    {
      upgradeRank: [undefined, 0, 1, 2, 3, 6, 7],
      preview: rects,
      previewAtlas: [undefined, false, true, true],
      previewKey: [undefined, null, 'one', 'missing'],
    },
    random,
  ),
})

const createUpgrade = ({ pick }, order) => ({
  id: 10 + order,
  name: pick(names),
  key: pick(keys),
  cost: pick(costs),
  affordable: pick(flags),
})

function createAdvisor(random) {
  const { next, pick } = random
  if (next(2)) return pick([undefined, null, {}])
  const slotOf = () =>
    pick([null, { ...createCreature(random), attack: 4, count: 3 }, {}])
  return { slots: pick([null, Array.from({ length: next(8) }, slotOf)]) }
}

export function createView(random) {
  const { next, pick } = random
  const unit = pick([...Array(9).fill(createCreature(random)), null, undefined])
  return {
    ...createState(random),
    mode: pick([
      ...['creature', 'creature', 'creature', 'recruit', 'recruit'],
      ...['recruit', 'fort', 'fort', 'map', undefined],
    ]),
    creatureUnit: unit,
    recruitUnit: unit,
    previewUnits: next(5)
      ? Array.from({ length: next(5) }, (_unit, order) =>
          createPreview(random, order ? undefined : unit),
        )
      : pick([null, undefined]),
    creatureUpgrades: next(3)
      ? pick([undefined, null, []])
      : Array.from({ length: 1 + next(3) }, (_item, order) =>
          createUpgrade(random, order),
        ),
    advisorArmy: createAdvisor(random),
    recruitAmount: pick(amounts),
    recruitMaximum: pick(amounts),
    advisorCandidateCount: pick(amounts),
  }
}

export function changeView(random, state) {
  const { pick } = random
  const next = structuredClone(state)
  const unit = next.mode === 'creature' ? next.creatureUnit : next.recruitUnit
  const changes = [
    () => (next.mode = pick(['creature', 'recruit', 'fort', 'map'])),
    () => (next.recruitUnit = pick(next.previewUnits ?? [null])),
    () => (next.advisorArmy = createAdvisor(random)),
    () => (next.previewUnits = createView(random).previewUnits),
    () => (next.creatureUpgrades = createView(random).creatureUpgrades),
    () => (next.turn = !next.turn),
    () => unit && Object.assign(unit, createExperience(random)),
    () => unit && (unit.count = pick(amounts)),
    () => unit && (unit.name = pick(names)),
    () => unit && (unit.abilities = pick(texts)),
    () => unit && (unit.id = pick([1, 2, 3])),
  ]
  pick(changes)()
  if (random.next(2)) pick(changes)()
  return next
}
