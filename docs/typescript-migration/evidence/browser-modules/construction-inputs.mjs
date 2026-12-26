import { send } from './dom-inputs.mjs'
import { createRandom, sample } from './inputs.mjs'

const resourceTypes = [
  { key: 'wood', name: 'Bois' },
  { key: 'mercury', name: 'Mercure' },
  { key: 'ore', name: 'Minerai' },
  { key: 'sulfur', name: 'Soufre' },
  { key: 'crystal', name: 'Cristal' },
  { key: 'gems', name: 'Gemmes' },
  { key: 'gold', name: 'Or' },
  { key: 'mithril', name: 'Mithril & <co>', scope: 'mod', icon: 'mithril.png' },
]
const keys = [
  'core:mageGuild1',
  'core:mageGuild2',
  'core:fort',
  'core:citadel',
  'core:castle',
  'core:townHall',
  'core:cityHall',
  'core:marketplace',
  'core:dwellingLvl1',
  'core:dwellingUpLvl1',
  'core:tavern',
  'core:blacksmith',
  'core:special1',
  'core:specialShrine',
  'core:grail',
  'unknown',
  '',
  undefined,
]
const improvements = [
  { growth: true, current: 5, amount: 2 },
  { growth: false, current: 500, amount: 250 },
]
const details = {
  description: [
    '{Titre} du bâtiment.',
    'Une description <longue> & utile.',
    'Une autre variante.',
    '',
    null,
    '{}',
  ],
  unlocksCreature: [
    null,
    { id: 3, key: 'core:pikeman', name: 'Piquier "royal"' },
  ],
  baseId: [1, 2, 99],
  cost: [
    [5, 0, 5, 0, 0, 0, 2000],
    [0, 0, 0, 0, 0, 0, 1234567, 4],
    [0, 0, 0, 0, 0, 0, 0],
    [],
  ],
}
const factions = ['castle', 'core:castle', 'goonk:goonk', 'rampart', undefined]
const names = ['Steadwick', 'Terraneus']

function nameOf({ next, pick }, key, order) {
  if (next(12) === 0) return pick(['', undefined, '{}'])
  if (next(6) === 0)
    return String(key ?? '')
      .split(':')
      .at(-1)
  return pick([`Bâtiment ${order}`, 'Mairie', 'Mairie', `{Tour} ${order}`])
}

function createBuilding(random, order, count) {
  const { next, pick } = random
  const key = pick(keys)
  const built = next(3) === 0
  const allowed = !built && next(2) === 0
  const improvement = {
    ...pick(improvements),
    availableToday: next(4) > 0,
    affordable: next(4) > 0,
    cost: pick([[0, 0, 0, 0, 0, 0, 750], []]),
  }
  return {
    id: order,
    key,
    name: nameOf(random, key, order),
    built,
    allowed,
    state: built ? 4 : allowed ? 7 : pick([0, 2, 5, 6, 8, 8, 8, 9, 9, 11]),
    needsGrail: next(8) === 0,
    missingPrerequisites: pick([
      undefined,
      [next(count)],
      [next(count), next(count), next(count)],
    ]),
    improvement: next(3) ? improvement : null,
    ...sample(details, random),
  }
}

const createVariants = ({ next }, first) =>
  Array.from({ length: next(3) }, (_item, order) => ({
    id: first + order,
    key: 'core:townHall',
    name: 'Mairie',
    built: true,
    state: 4,
    description: `Variante ${next(3)}`,
  }))

export function createTown(random) {
  const { next, pick } = random
  const count = 4 + next(10)
  const buildings = Array.from({ length: count }, (_item, order) =>
    createBuilding(random, order, count),
  )
  return {
    mode: 'town',
    turn: next(5) > 0,
    townName: pick(names),
    townFaction: pick(factions),
    armyTownId: pick([1, 1, 2, undefined]),
    resourceTypes: pick([resourceTypes, resourceTypes, undefined]),
    buildings:
      next(15) === 0
        ? undefined
        : [...buildings, ...createVariants(random, count)],
  }
}

export function developTown(town, { next }) {
  const chosen = next(town.buildings?.length ?? 1)
  return {
    ...town,
    buildings: town.buildings?.map((item, index) =>
      index === chosen
        ? { ...item, built: true, allowed: false, state: 4 }
        : next(8) === 0 && !item.built
          ? { ...item, allowed: !item.allowed, state: item.allowed ? 5 : 7 }
          : item,
    ),
  }
}

export function finishBuilding(town, built) {
  return {
    ...town,
    buildings: town.buildings?.map((item) =>
      item.id === built ? { ...item, built: true, allowed: false } : item,
    ),
  }
}

export function createImages(seed, journal) {
  const { next } = createRandom(seed + 5000)
  const outcomes = ['load', 'load', 'load', 'known', 'fail', 'never']
  const quick = next(3) > 0
  return class {
    complete = false
    naturalWidth = 0
    set src(address) {
      const outcome = quick ? outcomes[next(5)] : outcomes[next(6)]
      journal.push([
        'image',
        String(address).replace(/file:\S*?\/web\//, ''),
        outcome,
      ])
      if (outcome === 'known') {
        this.complete = true
        this.naturalWidth = 64
      } else if (outcome !== 'never')
        queueMicrotask(() => {
          this.complete = true
          this.naturalWidth = outcome === 'load' ? 64 : 0
          if (outcome === 'load') this.onload()
          else this.onerror()
        })
    }
  }
}

const click = (stage, selector) => stage.querySelector(selector)?.click()

export function createJourneys({ next, pick }, { stage, menu, town, clock }) {
  const show = async (state) => {
    town.state = { ...state, mode: 'town', turn: true }
    void menu.open()
    await clock.runUntil(clock.now + 1600)
  }
  const missing = (needed) =>
    town.state.buildings.some(
      ({ id: known, built }) => known === needed && !built,
    )
  const locked = () =>
    town.state.buildings?.find(
      ({ built, state, missingPrerequisites }) =>
        !built && state >= 8 && missingPrerequisites?.some(missing),
    )
  return [
    async () => {
      menu.cancel(true)
      await show(town.state)
      click(stage, `[data-building-id="${locked()?.id}"]`)
      const step = pick(['project-step', 'prerequisite'])
      click(stage, `[data-building-${step}]`)
      if (next(2)) return
      click(stage, '[data-building-action]')
      if (next(2)) await show(town.state)
    },
    async () => {
      const goal = locked()
      if (!goal) return
      await show(town.state)
      click(stage, `[data-building-id="${goal.id}"]`)
      click(stage, '[data-building-prerequisite]')
      click(stage, '[data-building-back]')
      town.state = {
        ...town.state,
        buildings: town.state.buildings.map((item) => ({
          ...item,
          built: item.built || item.id !== goal.id,
          allowed: item.id === goal.id,
          state: 7,
        })),
      }
      menu.update(town.state)
      click(stage, '[data-building-action]')
      const finished = finishBuilding(town.state, goal.id)
      if (next(2)) menu.update((town.state = finished))
      else await show(finished)
    },
    () => {
      const parts = '.building-menu,.building-menu p,.building-menu button'
      const [...nodes] = stage.querySelectorAll(parts)
      const node = pick(nodes)
      if (node) send(node, pick(['click', 'change']))
    },
    () => {
      town.state = { ...town.state, buildings: pick([[], undefined]) }
    },
  ]
}
