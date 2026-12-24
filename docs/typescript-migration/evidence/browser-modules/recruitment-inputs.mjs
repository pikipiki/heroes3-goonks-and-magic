import { createClock, stubGlobals } from './virtual-clock.mjs'

const names = ['Imp & <b>', 'Pikeman', '"Archer"', null, undefined]
const amounts = [undefined, 0, 1, 1, 2, 5, 5, 12, -1]

export const createUnit = ({ next, pick }, unitId, level, rank) => ({
  id: unitId,
  level,
  ...(next(9) ? { rank } : {}),
  name: pick(names),
  built: pick([true, true, false, undefined]),
  count: pick(amounts),
  cost: pick([[0, 100], [0, 100], [2, 0, 50], [0, 1], [], undefined]),
  requiredBuildingId: pick([30, 30, 31, undefined]),
})

function createFamilies(random) {
  const { next, pick } = random
  return Array.from({ length: pick([1, 2, 2, 3]) }, (_family, level) => ({
    level,
    label: pick([undefined, '', '{Fire} & <i>']),
    count: pick(amounts),
    variants: Array.from({ length: 1 + next(3) }, (_unit, rank) =>
      createUnit(
        random,
        10 * level + rank + 1,
        level,
        pick([rank, rank, 3 + next(5)]),
      ),
    ),
  }))
}

function createRows(random) {
  const { next, pick } = random
  const unitOf = (offset) => (_unit, index) =>
    createUnit(random, offset + index, pick([index, 0]), 0)
  return {
    fortRows: pick([undefined, null, Array.from({ length: 3 }, unitOf(1))]),
    recruits: next(3) ? Array.from({ length: next(4) }, unitOf(20)) : undefined,
  }
}

const createSlots = ({ next, pick }) =>
  pick([
    undefined,
    [],
    [null, { id: 1, count: next(3) }],
    [{ id: 1 }, { id: 99 }],
    [{ id: 99 }],
  ])

export function createState(random) {
  const { next, pick } = random
  return {
    turn: next(6) > 0,
    resources: pick([[9, 1000, 1000], [9, 1000, 1000], [0, 150, 0], undefined]),
    resourceTypes: pick([undefined, ['wood', 'gold']]),
    armies: pick([undefined, [], [{ slots: createSlots(random) }]]),
    buildings: pick([undefined, [{ id: 30 }], [{ id: 30 }, { id: 31 }]]),
    previewUnits: pick([undefined, [{ id: 1 }, { id: 2 }, { previewKey: 3 }]]),
    ...(next(5)
      ? { fortFamilies: createFamilies(random) }
      : createRows(random)),
  }
}

export function changeState(random, state) {
  const { next, pick } = random
  const following = structuredClone(state)
  const units = (following.fortFamilies ?? []).flatMap(
    (family) => family.variants,
  )
  const unit = pick(units)
  if (unit && next(2)) unit.count = pick(amounts)
  if (unit && !next(4)) unit.built = !unit.built
  if (next(2)) following.turn = !following.turn
  if (!next(3)) following.armies = [{ slots: createSlots(random) }]
  if (!next(3))
    following.resources = pick([
      [9, 1000, 1000],
      [0, 0, 0],
    ])
  return following
}

function measureScreen(screen) {
  const { prototype } = Element
  const saved = ['getBoundingClientRect', 'clientHeight'].map((name) => [
    name,
    Object.getOwnPropertyDescriptor(prototype, name),
  ])
  prototype.getBoundingClientRect = function getBoundingClientRect() {
    if (this.id === 'mobile-app') return { ...screen.size }
    const row = this.parentElement?.style.getPropertyValue('--hall-row-height')
    const height = this.matches('.hall-family')
      ? parseFloat(row) || screen.row
      : 40
    return { left: 0, top: 0, right: 100, bottom: height, width: 100, height }
  }
  Object.defineProperty(prototype, 'clientHeight', {
    configurable: true,
    get() {
      return this.matches('.hall-families') ? screen.height : 0
    },
  })
  return () => {
    for (const [name, descriptor] of saved)
      Object.defineProperty(prototype, name, descriptor)
  }
}

export function installPage(screen, journal) {
  const clock = createClock()
  const nativeStyle = globalThis.getComputedStyle
  const restoreClock = clock.install({
    requestAnimationFrame: (action) => clock.plan(16, action),
    cancelAnimationFrame: () => {},
  })
  const restoreGlobals = stubGlobals({
    getComputedStyle: (element, pseudo) =>
      element.classList?.contains('hall-families')
        ? screen.style
        : nativeStyle(element, pseudo),
    goonkCreaturePreviewRects: screen.uploaded,
    ResizeObserver: class {
      constructor(report) {
        screen.resize = report
      }
      observe(element) {
        journal.push(['observe', element.className])
      }
      disconnect() {
        journal.push('disconnect')
      }
    },
  })
  const restoreMeasures = measureScreen(screen)
  return {
    clock,
    restore() {
      restoreMeasures()
      restoreGlobals()
      restoreClock()
    },
  }
}

export const createScreen = ({ pick }) => ({
  size: pick([
    { width: 390, height: 844 },
    { width: 844, height: 390 },
  ]),
  height: pick([400, 700, 300, 120, 0]),
  row: pick([50, 0]),
  style: pick([
    { rowGap: '8px', paddingTop: '4px', paddingBottom: '6px' },
    { rowGap: 'normal', paddingTop: '0px', paddingBottom: '0px' },
  ]),
  uploaded: pick([undefined, new Map([[1, {}]])]),
})
